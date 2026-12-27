package org.springframework.jdbc.core; public interface ResultSetExtractor<T> { T extractData(java.sql.ResultSet rs) throws java.sql.SQLException; }
