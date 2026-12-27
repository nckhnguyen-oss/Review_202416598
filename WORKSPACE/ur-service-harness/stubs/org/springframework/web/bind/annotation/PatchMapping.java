package org.springframework.web.bind.annotation;
import java.lang.annotation.*;
@Retention(RetentionPolicy.RUNTIME) public @interface PatchMapping { String[] value() default {}; String[] path() default {}; String[] consumes() default {}; String[] produces() default {}; }
