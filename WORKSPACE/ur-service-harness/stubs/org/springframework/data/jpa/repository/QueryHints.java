package org.springframework.data.jpa.repository;
import java.lang.annotation.*;
@Retention(RetentionPolicy.RUNTIME) public @interface QueryHints { jakarta.persistence.QueryHint[] value(); }
