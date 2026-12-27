package org.springframework.jdbc.core;

import java.math.BigDecimal;
import java.sql.*;
import java.util.*;
import org.springframework.dao.*;
import org.springframework.jdbc.support.GeneratedKeyHolder;

/** Bản thay thế tối giản: mọi câu SQL của nhóm chạy nguyên văn trên kết nối của giao dịch hiện tại. */
public class JdbcTemplate {
    public interface Creator { PreparedStatement create(Connection c) throws SQLException; }
    private interface Work<T> { T run(Connection c) throws SQLException; }
    public static final ThreadLocal<Connection> CURRENT = new ThreadLocal<>();

    private static <T> T run(Work<T> work) {
        try { return work.run(Objects.requireNonNull(CURRENT.get(), "cần giao dịch")); }
        catch (SQLException e) {
            if (e.getErrorCode() == 1062) throw new DuplicateKeyException(e);
            if (e.getErrorCode() == 1451 || e.getErrorCode() == 1452 || e.getErrorCode() == 1048) throw new DataIntegrityViolationException(e);
            throw new IllegalStateException(e.getErrorCode() + " " + e.getMessage(), e);
        }
    }
    private static PreparedStatement bind(PreparedStatement s, Object... a) throws SQLException {
        for (int i = 0; i < a.length; i++) s.setObject(i + 1, a[i]);
        return s;
    }
    public <T> List<T> query(String sql, RowMapper<T> mapper, Object... args) {
        return run(c -> { try (var s = bind(c.prepareStatement(sql), args); var rs = s.executeQuery()) {
            List<T> out = new ArrayList<>(); while (rs.next()) out.add(mapper.mapRow(rs, out.size())); return out; } });
    }
    public <T> T query(String sql, ResultSetExtractor<T> extractor, Object... args) {
        return run(c -> { try (var s = bind(c.prepareStatement(sql), args); var rs = s.executeQuery()) { return extractor.extractData(rs); } });
    }
    public void query(String sql, RowCallbackHandler handler, Object... args) {
        run(c -> { try (var s = bind(c.prepareStatement(sql), args); var rs = s.executeQuery()) { while (rs.next()) handler.processRow(rs); return null; } });
    }
    public int[] batchUpdate(String sql, List<Object[]> rows) {
        return run(c -> { try (var s = c.prepareStatement(sql)) { int[] n = new int[rows.size()]; for (int i = 0; i < n.length; i++) n[i] = bind(s, rows.get(i)).executeUpdate(); return n; } });
    }
    private static Object read(ResultSet rs, Class<?> type) throws SQLException {
        Object v = type == BigDecimal.class ? rs.getBigDecimal(1) : type == Long.class ? (Object) rs.getLong(1) : type == String.class ? rs.getString(1) : rs.getObject(1, type);
        return rs.wasNull() ? null : v;
    }
    @SuppressWarnings("unchecked") public <T> List<T> queryForList(String sql, Class<T> type, Object... args) {
        return query(sql, (rs, n) -> (T) read(rs, type), args);
    }
    public <T> T queryForObject(String sql, Class<T> type, Object... args) { return queryForList(sql, type, args).getFirst(); }
    public int update(String sql, Object... args) { return run(c -> { try (var s = bind(c.prepareStatement(sql), args)) { return s.executeUpdate(); } }); }
    public int update(Creator creator, GeneratedKeyHolder holder) {
        return run(c -> { try (var s = creator.create(c)) { int n = s.executeUpdate(); try (var k = s.getGeneratedKeys()) { if (k.next()) holder.key = k.getLong(1); } return n; } });
    }
}
