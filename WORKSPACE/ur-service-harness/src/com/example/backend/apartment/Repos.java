package com.example.backend.apartment;

import java.lang.reflect.Field;
import java.time.LocalDate;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;

/** Cài đặt hai repository bằng đúng câu SELECT/FOR UPDATE mà Hibernate sinh cho các @Query, @Lock của nhóm. */
public final class Repos {
    private Repos() { }
    private static final String[] COLS = {"apartment_id", "full_name", "phone", "is_head", "status", "moved_out_on", "gender", "date_of_birth", "id_number", "relationship", "moved_in_on", "version"};
    private static final String[] FIELDS = {"apartmentId", "fullName", "phone", "isHead", "status", "movedOutOn", "gender", "dateOfBirth", "idNumber", "relationship", "movedInOn", "version"};
    private static Field field(Class<?> type, String name) { try { Field f = type.getDeclaredField(name); f.setAccessible(true); return f; } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); } }
    private static void set(Object o, String name, Object v) { try { field(o.getClass(), name).set(o, v); } catch (IllegalAccessException e) { throw new IllegalStateException(e); } }
    private static Object get(Object o, String name) { try { return field(o.getClass(), name).get(o); } catch (IllegalAccessException e) { throw new IllegalStateException(e); } }

    public static final class Apartments implements ApartmentRepository {
        private final JdbcTemplate db;
        public Apartments(JdbcTemplate db) { this.db = db; }
        private List<Apartment> find(String tail, Object... args) {
            return db.query("SELECT id, code, area_m2, version FROM apartments " + tail, (rs, n) -> {
                Apartment a = new Apartment(rs.getString("code"), rs.getBigDecimal("area_m2")); set(a, "id", rs.getLong("id")); set(a, "version", rs.getInt("version")); return a; }, args);
        }
        public List<Apartment> findAllByOrderByCodeAscIdAsc() { return find("ORDER BY code, id"); }
        public Optional<Apartment> findByCodeIgnoreCase(String code) { return find("WHERE UPPER(code)=UPPER(?)", code).stream().findFirst(); }
        public Optional<Apartment> findById(Long id) { return find("WHERE id=?", id).stream().findFirst(); }
        public void delete(Apartment a) { throw new UnsupportedOperationException(); }
        public void flush() { }
        public Apartment saveAndFlush(Apartment a) { throw new UnsupportedOperationException(); }
        public boolean existsById(Long id) { return !db.queryForList("SELECT id FROM apartments WHERE id=?", Long.class, id).isEmpty(); }
        public Optional<Apartment> findOneById(long id) {
            return find("WHERE id=? FOR UPDATE", id).stream().findFirst();
        }
    }

    public static final class Residents implements ResidentRepository {
        private final JdbcTemplate db;
        public Residents(JdbcTemplate db) { this.db = db; }
        public List<Resident> findAllByApartmentIdOrderByIdAsc(long id) { return find("WHERE apartment_id=? ORDER BY id", id); }
        public Optional<Resident> findById(Long id) { return find("WHERE id=?", id).stream().findFirst(); }
        public void delete(Resident r) { throw new UnsupportedOperationException(); }
        public void flush() { }
        public boolean existsByApartmentId(long id) { return !db.queryForList("SELECT id FROM residents WHERE apartment_id=? LIMIT 1", Long.class, id).isEmpty(); }
        public boolean existsById(Long id) { return !db.queryForList("SELECT id FROM residents WHERE id=?", Long.class, id).isEmpty(); }
        public long countActiveHeads(long id) { return db.queryForObject("SELECT COUNT(id) FROM residents WHERE apartment_id=? AND is_head=1 AND status='ACTIVE'", Long.class, id); }
        public long countActiveByIdNumber(String no, long except) { return db.queryForObject("SELECT COUNT(id) FROM residents WHERE id_number=? AND status='ACTIVE' AND id<>?", Long.class, no, except); }
        public Optional<Long> findApartmentIdById(long id) { return db.queryForList("SELECT apartment_id FROM residents WHERE id=?", Long.class, id).stream().findFirst(); }
        public Optional<Resident> findLockedById(long id) { return find("WHERE id=? FOR UPDATE", id).stream().findFirst(); }
        private List<Resident> find(String tail, Object... args) {
            return db.query("SELECT * FROM residents " + tail, (rs, n) -> {
                Resident r = new Resident(); set(r, "id", rs.getLong("id"));
                for (int i = 0; i < COLS.length; i++) {
                    Class<?> t = field(Resident.class, FIELDS[i]).getType();
                    set(r, FIELDS[i], t == Long.class ? (Object) rs.getLong(COLS[i]) : t == boolean.class ? (Object) rs.getBoolean(COLS[i]) : t == int.class ? (Object) rs.getInt(COLS[i]) : t == LocalDate.class ? rs.getObject(COLS[i], LocalDate.class) : rs.getString(COLS[i]));
                }
                return r; }, args);
        }
        public Resident saveAndFlush(Resident r) {
            Object[] v = Arrays.stream(FIELDS).map(f -> get(r, f)).toArray();
            if (r.getId() == null) {
                var key = new GeneratedKeyHolder();
                db.update(c -> { var s = c.prepareStatement("INSERT INTO residents(" + String.join(",", COLS) + ") VALUES (" + "?,".repeat(COLS.length - 1) + "?)", 1); for (int i = 0; i < v.length; i++) s.setObject(i + 1, v[i]); return s; }, key);
                set(r, "id", key.getKey().longValue());
            } else {
                Object[] a = Arrays.copyOf(v, v.length + 1); a[v.length] = r.getId();
                db.update("UPDATE residents SET " + String.join("=?,", COLS) + "=? WHERE id=?", a);
            }
            return r;
        }
    }
}
