package org.springframework.dao; public class DuplicateKeyException extends DataIntegrityViolationException { public DuplicateKeyException(Throwable c) { super(c); } }
