package org.springframework.web.bind.annotation;
import java.lang.annotation.*;
@Retention(RetentionPolicy.RUNTIME) public @interface ExceptionHandler { Class<?>[] value() default {}; }
