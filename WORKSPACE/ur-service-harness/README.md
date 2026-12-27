# Bộ chạy mức service cho SE_02 V2

`run-ur-service.sh` biên dịch **nguyên văn** controller, service và SQL của V2 `e0a5145` rồi chạy trên MySQL 8.4 thật, với đúng migration, seed và quyền của tài khoản `ancu_ci`. Giao diện là bản build nguyên gốc của nhóm.

Lý do có bộ này: môi trường kiểm tra ngày 27/12/2026 không tải được Spring Boot từ Maven Central.

Phần thay thế (thư mục `stubs`, `src`): định tuyến HTTP, giao dịch, JdbcTemplate, JSON, hai repository JPA. Mỗi request là một giao dịch, mức cô lập lấy từ `@Transactional` của nhóm, mặc định REPEATABLE READ.

**Không có:** Spring Security (đăng nhập giả theo tên, không kiểm quyền), Hibernate, connection pool. Không dùng bộ này để kết luận về phân quyền, phiên đăng nhập hay hiệu năng.

Để chạy cùng kịch bản trên ứng dụng Spring Boot thật: `run-ur-deep.ps1` (Docker). Tệp này chưa được chạy trong lần cập nhật hiện tại.
