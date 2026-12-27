package tools.jackson.databind;

import java.util.*;

/** Nút JSON tối giản trên Map/List/String/Boolean/BigDecimal/null. */
public final class JsonNode {
    private final Object value;
    public static JsonNode of(Object value) { return new JsonNode(value); }
    private JsonNode(Object value) { this.value = value; }
    private Map<?, ?> map() { return value instanceof Map<?, ?> m ? m : Map.of(); }
    public boolean isObject() { return value instanceof Map; }
    @SuppressWarnings("unchecked") public Collection<String> propertyNames() { return (Collection<String>) map().keySet(); }
    public boolean has(String f) { return map().containsKey(f); }
    public JsonNode get(String f) { return has(f) ? new JsonNode(map().get(f)) : null; }
    public int size() { return map().size(); }
    public boolean isNull() { return value == null; }
    public boolean isString() { return value instanceof String; }
    public String asString() { return String.valueOf(value); }
    public boolean isBoolean() { return value instanceof Boolean; }
    public boolean asBoolean() { return (Boolean) value; }
    public boolean isIntegralNumber() { return value instanceof java.math.BigDecimal d && d.scale() == 0; }
    public boolean canConvertToInt() { return isIntegralNumber() && ((java.math.BigDecimal) value).abs().compareTo(new java.math.BigDecimal(Integer.MAX_VALUE)) <= 0; }
    public int intValue() { return ((java.math.BigDecimal) value).intValue(); }
}
