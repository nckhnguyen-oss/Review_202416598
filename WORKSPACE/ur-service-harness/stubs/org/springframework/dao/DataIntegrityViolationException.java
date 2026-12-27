package org.springframework.dao;
public class DataIntegrityViolationException extends RuntimeException {
    public DataIntegrityViolationException(Throwable cause) { super(cause.getMessage(), cause); }
    public Throwable getMostSpecificCause() { Throwable t = this; while (t.getCause() != null) t = t.getCause(); return t; }
}
