package harness;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.lang.reflect.*;
import java.math.BigDecimal;
import java.util.*;
import tools.jackson.databind.JsonNode;

/** Đọc, ghi JSON đủ dùng cho DTO dạng record của nhóm. */
final class Json {
    private final String s; private int i;
    private Json(String s) { this.s = s; }
    static Object parse(String text) { Json j = new Json(text); Object v = j.value(); j.ws(); if (j.i != text.length()) throw new IllegalArgumentException(); return v; }
    private void ws() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
    private boolean eat(char c) { ws(); if (i < s.length() && s.charAt(i) == c) { i++; return true; } return false; }
    private void need(char c) { if (!eat(c)) throw new IllegalArgumentException(); }
    private Object value() {
        ws(); char c = s.charAt(i);
        if (c == '{') { i++; Map<String, Object> m = new LinkedHashMap<>(); if (eat('}')) return m; do { ws(); String k = string(); need(':'); m.put(k, value()); } while (eat(',')); need('}'); return m; }
        if (c == '[') { i++; List<Object> l = new ArrayList<>(); if (eat(']')) return l; do l.add(value()); while (eat(',')); need(']'); return l; }
        if (c == '"') return string();
        int from = i; while (i < s.length() && ",]} \n\r\t".indexOf(s.charAt(i)) < 0) i++;
        String t = s.substring(from, i);
        return switch (t) { case "null" -> null; case "true" -> true; case "false" -> false; default -> new BigDecimal(t); };
    }
    private String string() {
        need('"'); StringBuilder b = new StringBuilder();
        while (s.charAt(i) != '"') { char c = s.charAt(i++); if (c != '\\') { b.append(c); continue; } c = s.charAt(i++);
            switch (c) { case 'n' -> b.append('\n'); case 't' -> b.append('\t'); case 'r' -> b.append('\r'); case 'b' -> b.append('\b'); case 'f' -> b.append('\f'); case 'u' -> { b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; } default -> b.append(c); } }
        i++; return b.toString();
    }
    static Object bind(Object v, Type type) throws ReflectiveOperationException {
        if (type == JsonNode.class) return JsonNode.of(v);
        if (v == null) return null;
        if (type instanceof ParameterizedType p) { List<Object> out = new ArrayList<>(); for (Object o : (List<?>) v) out.add(bind(o, p.getActualTypeArguments()[0])); return out; }
        Class<?> c = (Class<?>) type;
        if (c.isRecord()) { Map<?, ?> m = (Map<?, ?>) v; var parts = c.getRecordComponents();
            for (Object k : m.keySet()) if (Arrays.stream(parts).noneMatch(x -> x.getName().equals(k))) throw new IllegalArgumentException("trường lạ " + k);
            Object[] a = new Object[parts.length]; Class<?>[] t = new Class<?>[parts.length];
            for (int n = 0; n < a.length; n++) { t[n] = parts[n].getType(); a[n] = t[n] == JsonNode.class && !m.containsKey(parts[n].getName()) ? null : bind(m.get(parts[n].getName()), parts[n].getGenericType()); }
            var k = c.getDeclaredConstructor(t); k.setAccessible(true); return k.newInstance(a); }
        if (c == Long.class || c == long.class) return ((BigDecimal) v).longValueExact();
        if (c == Integer.class || c == int.class) return ((BigDecimal) v).intValueExact();
        return c.cast(v);
    }
    static String write(Object v) {
        try { StringBuilder b = new StringBuilder(); write(b, v); return b.toString(); } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
    }
    private static void write(StringBuilder b, Object v) throws ReflectiveOperationException {
        switch (v) {
            case null -> b.append("null");
            case BigDecimal d -> b.append(d.toPlainString());
            case Number n -> b.append(n);
            case Boolean x -> b.append(x);
            case Map<?, ?> m -> { b.append('{'); String sep = ""; for (var e : m.entrySet()) { b.append(sep).append('"').append(e.getKey()).append("\":"); write(b, e.getValue()); sep = ","; } b.append('}'); }
            case Collection<?> l -> { b.append('['); String sep = ""; for (Object o : l) { b.append(sep); write(b, o); sep = ","; } b.append(']'); }
            case Record r -> { Map<String, Object> m = new LinkedHashMap<>();
                for (var x : r.getClass().getRecordComponents()) { x.getAccessor().setAccessible(true); m.put(x.getName(), x.getAccessor().invoke(r)); }
                for (Method x : r.getClass().getDeclaredMethods()) { var p = x.getAnnotation(JsonProperty.class); if (p != null) { x.setAccessible(true); m.put(p.value(), x.invoke(r)); } }
                write(b, m); }
            default -> { b.append('"'); for (char c : v.toString().toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32) b.append("\\u%04x".formatted((int) c)); else b.append(c); } b.append('"'); }
        }
    }
}
