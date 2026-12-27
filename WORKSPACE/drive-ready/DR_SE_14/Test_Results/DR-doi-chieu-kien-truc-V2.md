# SE_14 — Đối chiếu kiến trúc và mã nguồn V2

Đối tượng kiểm tra là commit `f7e18da00e584b84fbe18edd2d4c4b067abf1ccc`, tài liệu thiết kế Sprint 3 DOC-06 và kết quả chạy suite V2 trên PostgreSQL riêng.

| Thiết kế Sprint 3 | Hiện thực tại V2 | Kết quả |
|---|---|---|
| DOC-06 §1.1.1–1.1.2 · React/Vite gọi NestJS qua `/api`, các module dùng PostgreSQL qua Prisma | `frontend/vite.config.ts:7–8` chuyển tiếp `/api`, `backend/src/main.ts:12` đặt prefix tương ứng. `backend/src/app.module.ts:17–28` lắp Database, Orders, Fulfillment, Transport, Reconciliation và Alert Inbox. `database.service.ts:6–20` dùng PrismaClient với PrismaPg. | Khớp cấu hình và cấu trúc lắp ghép. |
| DOC-06 §2.3(a) và §6 · Xác nhận đơn và giữ hàng tại một kho là một giao dịch | `orders.controller.ts:262–271` gọi `confirmOrder`. `orders.service.ts:821–855` mở giao dịch và truyền cùng đối tượng giao dịch sang `reserveOrderAllocation`. Hàm này kiểm tồn tại kho được chọn, cập nhật lượng giữ và ghi biến động. | Khớp thiết kế. TC-031 đạt khi kho thứ hai đủ hàng. TC-034 đạt khi lỗi ghi audit khiến xác nhận, lô, tác vụ và sổ tồn cùng hoàn tác. |
| DOC-06 §2.3(b), §3 và §6 · Soạn hàng đến READY chưa trừ tồn, bàn giao thành công mới ghi DEDUCT | `carrier-shipment.service.ts:732–856` dùng cùng giao dịch để giảm tồn thực và tồn giữ, ghi DEDUCT, cập nhật lô và tác vụ thành ISSUED, đổi vận đơn thành HANDED_OVER và ghi audit. Lô ISSUED lịch sử đi qua nhánh kiểm chứng biến động cũ. | Khớp thiết kế. TC-044/045/047/049/050 xác nhận READY giữ nguyên tồn và bàn giao chỉ trừ một lần. Ca lỗi audit TC-050 hoàn tác DEDUCT và trạng thái. |

Phạm vi kết luận là cấu hình và luồng nghiệp vụ đã kiểm. Nguồn hướng dẫn riêng để xác định tiêu chí đánh giá mã do AI sinh được ghi **NOT PROVIDED**.

[DOC-06](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/docs/sprint-3/06-system-design.md) · [Xác nhận đơn](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/backend/src/modules/orders/orders.service.ts#L821-L892) · [Bàn giao](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/backend/src/modules/transport/carrier-shipment.service.ts#L732-L856) · [Kết quả suite đã chạy](https://drive.google.com/file/d/1LSnhvhQkA64B8aS-LTdOUacG9JigRLlW/view)
