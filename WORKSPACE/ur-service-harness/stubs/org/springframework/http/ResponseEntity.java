package org.springframework.http;
public class ResponseEntity<T> {
    public T body; public static final class Builder { public <T> ResponseEntity<T> body(T b) { var r = new ResponseEntity<T>(); r.body = b; return r; } }
    public static Builder created(java.net.URI uri) { return new Builder(); }
}
