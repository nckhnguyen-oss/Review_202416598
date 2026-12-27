package jakarta.persistence;
import java.lang.annotation.*;
@Retention(RetentionPolicy.RUNTIME) public @interface Column { String name() default ""; boolean nullable() default true; int length() default 255; boolean unique() default false; boolean updatable() default true; int precision() default 0; int scale() default 0; }
