package harness;

import com.example.backend.apartment.*;
import com.example.backend.auth.UserDto;
import com.example.backend.common.ApiException;
import com.sun.net.httpserver.*;
import java.lang.annotation.Annotation;
import java.lang.reflect.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.sql.*;
import java.time.Clock;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.regex.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.*;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;

/**
 * Bộ chạy của người review: nạp NGUYÊN VĂN controller, service và SQL của V2 SE_02, thay phần khung Spring
 * (định tuyến, giao dịch, JDBC, JSON) bằng bản tối giản. KHÔNG phải ứng dụng Spring Boot thật:
 * không có Spring Security (đăng nhập giả theo tên), Hibernate, connection pool. Chỉ dùng trên 127.0.0.1.
 */
public final class Server {
    record Route(String verb, Pattern path, Method method, Object controller, boolean readCommitted) { }
    static final class Query extends LinkedHashMap<String, List<String>> implements MultiValueMap<String, String> { }
    static final List<Route> ROUTES = new ArrayList<>();
    static final Map<String, UserDto> USERS = Map.of("demo_bql", new UserDto(1, "demo_bql", "BQL"), "demo_ketoan", new UserDto(2, "demo_ketoan", "ACCOUNTANT"));
    static String url;

    public static void main(String[] args) throws Exception {
        url = args[0]; Path web = Path.of(args[2]);
        var db = new JdbcTemplate(); var clock = Clock.systemUTC();
        Map<Class<?>, Object> beans = new HashMap<>();
        beans.put(JdbcTemplate.class, db); beans.put(Clock.class, clock);
        beans.put(ApartmentRepository.class, new Repos.Apartments(db)); beans.put(ResidentRepository.class, new Repos.Residents(db));
        String p = "com.example.backend.";
        for (String c : List.of("apartment.ApartmentController", "apartment.ResidentController", "apartment.ResidentRecordController", "apartment.VehicleController",
                "billing.BillingConfigController", "billing.PaymentReadController", "billing.PaymentWriteController", "billing.ReceivableController",
                "billing.UtilityReadingController", "billing.ReportReadShim", "donation.DonationController", "statistics.StatisticsController")) register(bean(Class.forName(p + c), beans));
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", Integer.parseInt(args[1])), 50);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.createContext("/", x -> { try { handle(x, web); } catch (Exception e) { e.printStackTrace(); send(x, 500, "{\"code\":\"INTERNAL_ERROR\",\"message\":\"Không thể xử lý yêu cầu. Vui lòng thử lại.\"}"); } });
        server.start(); System.out.println("READY " + ROUTES.size() + " route");
    }

    /** Tiêm phụ thuộc qua constructor duy nhất, như Spring. */
    static Object bean(Class<?> type, Map<Class<?>, Object> beans) throws ReflectiveOperationException {
        if (beans.containsKey(type)) return beans.get(type);
        var k = type.getDeclaredConstructors()[0]; k.setAccessible(true); Object[] a = new Object[k.getParameterCount()];
        for (int i = 0; i < a.length; i++) a[i] = bean(k.getParameterTypes()[i], beans);
        Object b = k.newInstance(a); beans.put(type, b); return b;
    }

    static String first(String[] a, String[] b) { return a.length > 0 ? a[0] : b.length > 0 ? b[0] : ""; }

    static void register(Object c) {
        var root = c.getClass().getAnnotation(RequestMapping.class); String base = root == null ? "" : first(root.value(), root.path());
        for (Method m : c.getClass().getDeclaredMethods()) for (Annotation a : m.getAnnotations()) {
            String verb, path;
            switch (a) {
                case GetMapping g -> { verb = "GET"; path = first(g.value(), g.path()); }
                case PostMapping g -> { verb = "POST"; path = first(g.value(), g.path()); }
                case PatchMapping g -> { verb = "PATCH"; path = first(g.value(), g.path()); }
                default -> { continue; }
            }
            // Mức cô lập lấy từ @Transactional của service cùng tên phương thức; mặc định REPEATABLE READ như MySQL.
            boolean rc = Arrays.stream(c.getClass().getDeclaredFields()).flatMap(f -> Arrays.stream(f.getType().getDeclaredMethods()))
                    .anyMatch(s -> s.getName().equals(m.getName()) && s.getAnnotation(Transactional.class) != null && s.getAnnotation(Transactional.class).isolation() == Isolation.READ_COMMITTED);
            m.setAccessible(true);
            ROUTES.add(new Route(verb, Pattern.compile((base + path).replaceAll("\\{(\\w+)}", "(?<$1>[^/]+)")), m, c, rc));
        }
        ROUTES.sort(Comparator.comparing(r -> r.path.pattern().contains("(?<")));
    }

    static void handle(HttpExchange x, Path web) throws Exception {
        String path = x.getRequestURI().getPath(), body = new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        if (!path.startsWith("/api/")) { file(x, web, path); return; }
        if (path.equals("/api/v1/auth/login")) {
            UserDto u = USERS.get(String.valueOf(((Map<?, ?>) Json.parse(body)).get("username")));
            if (u == null) send(x, 401, "{\"code\":\"INVALID_CREDENTIALS\",\"message\":\"Tài khoản hoặc mật khẩu không đúng.\"}");
            else send(x, 200, Json.write(Map.of("accessToken", ("review-" + u.username() + "-").concat("x".repeat(43)).substring(0, 43), "tokenType", "Bearer", "expiresIn", 1800L, "user", u)));
            return;
        }
        String token = String.valueOf(x.getRequestHeaders().getFirst("Authorization"));
        UserDto actor = USERS.values().stream().filter(u -> token.contains("review-" + u.username() + "-")).findFirst().orElse(null);
        if (actor == null) { send(x, 401, "{\"code\":\"UNAUTHENTICATED\",\"message\":\"Vui lòng đăng nhập.\"}"); return; }
        for (Route r : ROUTES) {
            Matcher m = r.path.matcher(path);
            if (!r.verb.equals(x.getRequestMethod()) || !m.matches()) continue;
            Query query = new Query();
            if (x.getRequestURI().getQuery() != null) for (String q : x.getRequestURI().getQuery().split("&")) { String[] kv = q.split("=", 2); query.computeIfAbsent(kv[0], k -> new ArrayList<>()).add(kv.length > 1 ? kv[1] : ""); }
            try {
                Object result = transaction(r, arguments(r.method, m, query, body, actor));
                if (result instanceof ResponseEntity<?> e) { send(x, 201, Json.write(e.body)); return; }
                var status = r.method.getAnnotation(ResponseStatus.class);
                send(x, status == null ? 200 : status.value().value(), Json.write(result));
            } catch (ApiException e) {
                Map<String, Object> err = new LinkedHashMap<>(Map.of("code", e.getCode(), "message", e.getMessage())); if (e.getField() != null) err.put("field", e.getField());
                send(x, e.getStatus().value(), Json.write(err));
            }
            return;
        }
        send(x, 404, "{\"code\":\"NOT_FOUND\",\"message\":\"Không tìm thấy tài nguyên.\"}");
    }

    static Object[] arguments(Method method, Matcher m, Query query, String body, UserDto actor) throws ReflectiveOperationException {
        var ps = method.getParameters(); Object[] a = new Object[ps.length];
        for (int i = 0; i < a.length; i++) { var p = ps[i]; Class<?> t = p.getType();
            if (p.isAnnotationPresent(AuthenticationPrincipal.class)) a[i] = actor;
            else if (p.isAnnotationPresent(RequestBody.class)) a[i] = body.isBlank() ? null : Json.bind(Json.parse(body), p.getParameterizedType());
            else if (t == MultiValueMap.class) a[i] = query;
            else { String v = p.isAnnotationPresent(PathVariable.class) ? m.group(p.getName()) : query.containsKey(p.getName()) ? query.get(p.getName()).getFirst() : null;
                a[i] = v == null || t == String.class ? v : (Object) Long.valueOf(v); } }
        return a;
    }

    /** Một request = một giao dịch trên một kết nối, lỗi thì rollback; tương đương @Transactional ở service. */
    static Object transaction(Route r, Object[] args) throws Exception {
        try (Connection c = DriverManager.getConnection(url)) {
            c.setTransactionIsolation(r.readCommitted ? Connection.TRANSACTION_READ_COMMITTED : Connection.TRANSACTION_REPEATABLE_READ);
            c.setAutoCommit(false); JdbcTemplate.CURRENT.set(c);
            try { Object v = r.method.invoke(r.controller, args); c.commit(); return v; }
            catch (InvocationTargetException e) { c.rollback(); throw e.getCause() instanceof Exception ex ? ex : e; }
            finally { JdbcTemplate.CURRENT.remove(); }
        }
    }

    static void file(HttpExchange x, Path web, String path) throws Exception {
        Path f = web.resolve(path.substring(1)).normalize(); if (!f.startsWith(web) || !Files.isRegularFile(f)) f = web.resolve("index.html");
        String n = f.toString(); x.getResponseHeaders().set("Content-Type", n.endsWith(".js") ? "text/javascript" : n.endsWith(".css") ? "text/css" : n.endsWith(".svg") ? "image/svg+xml" : "text/html; charset=utf-8");
        byte[] b = Files.readAllBytes(f); x.sendResponseHeaders(200, b.length); x.getResponseBody().write(b); x.close();
    }

    static void send(HttpExchange x, int status, String json) throws java.io.IOException {
        byte[] b = json.getBytes(StandardCharsets.UTF_8); x.getResponseHeaders().set("Content-Type", "application/json"); x.sendResponseHeaders(status, b.length); x.getResponseBody().write(b); x.close();
    }
}
