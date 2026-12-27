# Developer Review SE_14 — FulfillOps

**Nguyễn Thanh Sang · 202416598 · SE_12**  
**Phạm vi** Sprint 3, tập trung kiểm tra đủ hàng, giữ tồn, bàn giao và đối soát. Checklist áp dụng là `172880-CheckListv2-Nhóm 14.xlsx`, cả ba tab v2.

Đã xác nhận V1 `9b00c5fb0cb1263b56ffe81653439dc99273a179` và V2 `f7e18da00e584b84fbe18edd2d4c4b067abf1ccc` từ checklist, hồ sơ Sprint 3 và đối tượng Git. DOC-07 dùng `d155780` cho phần delta lịch sử. V2 bàn giao được chốt ở dòng 64 của checklist. [V1](https://github.com/naclnacloh2o-blip/fulfillops/tree/9b00c5fb0cb1263b56ffe81653439dc99273a179) · [V2](https://github.com/naclnacloh2o-blip/fulfillops/tree/f7e18da00e584b84fbe18edd2d4c4b067abf1ccc)

## DR01–DR08

| Mã | Kết quả kiểm tra |
|---|---|
| DR01 | **PASS.** Node 24, `npm ci`, `npm run setup`, `npm run build` thành công. Dùng container PostgreSQL 16 riêng, chạy Prisma migrate và seed. NestJS và proxy Vite đều trả 200 qua `/api/health/database`. Ca HTTP kiểm kho đủ, xác nhận đơn, bàn giao và nhận hoàn sử dụng dữ liệu thử riêng. |
| DR02 | **PARTIAL.** Kiểm chứng ba điểm của DOC-06 trên V2 gồm đường đi React/Vite → NestJS → Prisma/PostgreSQL, giữ hàng một kho khi xác nhận và trừ tồn tại bàn giao. TC-031/034/047/050 xác nhận các hành vi tương ứng. Hướng dẫn riêng về mã do AI sinh là **NOT PROVIDED**. [Bảng đối chiếu kiến trúc](https://drive.google.com/file/d/15zd76F66z9sDdRlMDpgz_ElZtMPrj6qb/view?usp=drivesdk) |
| DR03 | **FAIL 10 nhánh trên V2 gốc.** Ba lỗi L3 (`DR03-01-01`, `-06`, `-07`) đã sửa trên bản sao. Bảy lỗi L2 (`-02` đến `-05`, `-08` đến `-10`) xác minh trên V2 gốc `f7e18da`. |
| DR04 | **PASS đối chiếu mẫu.** Sơ đồ trình tự DOC-06 §2.3(a) khớp `confirmOrder` → `reserveOrderAllocation` → RESERVE. Sơ đồ §2.3(b) khớp `CarrierShipmentService` kiểm READY rồi ghi DEDUCT. ERD §4 có Order–OrderItem và Order–Allocation. Schema xác nhận FK `order_id`, xóa Restrict, khóa duy nhất `(orderId, productId)` và `(orderId, generation, warehouseId)`. Migration và test dữ liệu nâng cấp trên fixture đạt. |
| DR05 | **PASS 214/214.** Admin HTTP 6, backend unit 81, frontend API 4, UI TypeScript/React 65, Sprint 3 HTTP/PostgreSQL 58. Lần đầu dùng origin khác fixture đã thất bại. Chạy lại trên DB mới với origin localhost theo hướng dẫn, toàn bộ 214 ca đạt. Bản sao có bản vá DR-T06 cũng đạt 214/214. |
| DR06 | **PASS đối chiếu hai pattern.** `DatabaseModule` cung cấp `DatabaseService` theo phạm vi singleton mặc định của NestJS, được service nghiệp vụ dùng trong request. `client.ts` phát sự kiện hết phiên, `App.tsx` đăng ký lắng nghe và thu dọn listener. Checklist công bố Repository và Strategy chưa tách thành pattern riêng. |
| DR07 | **PARTIAL.** Truy vết hai story Sprint 3 ở bảng dưới đến AC, thiết kế, mã nguồn, schema và kết quả test. Đánh giá trong phạm vi mẫu. |
| DR08 | **PARTIAL.** Đọc diff PR #11 và #19 theo merge commit, đối chiếu khai báo tám thành viên với mốc local. Kết luận đóng góp dựa trên hiện vật và vai trò, không dùng số commit làm điểm. |

[README](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/README.md) · [Thiết kế](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/docs/sprint-3/06-system-design.md) · [Schema](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/backend/prisma/schema.prisma) · [Báo cáo nhóm](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/docs/sprint-3/ket-qua-kiem-thu-tich-hop.md)

## HD-DR01–HD-DR11

| Mã | Đối chiếu và kết quả |
|---|---|
| HD-DR01 | **PASS.** Build source V2 và chạy nghiệp vụ chọn kho, giữ hàng và nhận hoàn qua API cục bộ với CSDL thật. |
| HD-DR02 | **PASS mẫu Sprint 3.** PBI-05 xác nhận/giữ hàng → TC-031/034, PBI-07 bàn giao → TC-048, PBI-08 ghi kết quả/nhận hoàn → TC-054. Ba hiện vật đều có code và ca tích hợp đã chạy. |
| HD-DR03 | **PASS truy vết mẫu.** Hai tuyến ở bảng kế tiếp. |
| HD-DR04 | **PASS đối chiếu mẫu.** Hai sơ đồ trình tự xác nhận/giữ tồn và bàn giao/trừ tồn được đối chiếu với hai giao dịch tương ứng. Kiểm quan hệ Order–OrderItem và Order–Allocation theo ERD, schema và migration. |
| HD-DR05 | **PARTIAL.** Đã đối chiếu thành phần, đường đi dữ liệu và quy tắc giữ hàng một kho. Hướng dẫn riêng của giảng viên về so khớp kiến trúc với code AI là **NOT PROVIDED**. |
| HD-DR06 | **PASS.** Singleton và Observer theo DR06. |
| HD-DR07 | **PASS mẫu.** TC-031 kho thứ hai đủ hàng, TC-034 rollback khi lỗi audit, TC-035 sửa liên hệ và khóa sau bàn giao, TC-048 phân biệt từ chối với kiểm thiếu, TC-054 phân loại hàng hoàn. |
| HD-DR08 | **PASS.** PR #11 thêm lọc lịch sử kho và giữ bộ lọc khi phân trang. PR #19 thêm lọc tiến độ/hạn giao ngày Việt Nam và bảo toàn bộ lọc sau khi cập nhật đơn. Đã đọc diff mục Files của cả hai PR. |
| HD-DR09 | **PARTIAL.** Đối chiếu hiện vật của tám người với khai báo, commit và lịch sử merge. Kiểm thêm PR #2 và #10 cho TV5 và TV6. API GitHub xác nhận tác giả và người merge của bốn PR #2, #10, #11, #19. Các endpoint review đều trả danh sách rỗng. Hướng dẫn riêng về đánh giá đóng góp là **NOT PROVIDED**. |
| HD-DR10 | **PASS tái hiện.** DR-T01 cho thấy HTTP 201 và tồn giữ tăng từ 0 lên 1 trong tình huống AC-24.2 yêu cầu chờ đối soát. D06 và D07 tái hiện đơn quá hạn không lập được vận đơn và deadlock trả 500. |
| HD-DR11 | **PASS.** Một lỗi L3 được sửa trên bản sao riêng. Cùng DR-T01 trả HTTP 409, tồn giữ giữ ở 0. Bộ đối soát hồi quy đạt 12/12. Hai lỗi L3 thêm sửa bằng DR-T06, hồi quy 214/214. |

| Story | AC và thiết kế | Code và CSDL | Mẫu chạy |
|---|---|---|---|
| PBI-05 — xác nhận và giữ đủ hàng | UC-14–16, AC-15.1–.3 và AC-16.1–.4. Luồng kiểm tra đủ hàng rồi khóa và giữ tại một kho trong giao dịch. | `OrdersService.confirmOrder` → `reserveOrderAllocation` → Order, Allocation, AllocationItem, Inventory, InventoryMovement. | TC-031, TC-034 và TC-037 kiểm chọn kho, rollback và giữ nguyên phân bổ nếu đổi kho lỗi. |
| PBI-08 — kết quả và đối soát | UC-22–25, AC-23.1–.3, AC-24.2–.3, AC-25.1. Sơ đồ/đặc tả phân biệt giao thiếu, hàng hoàn và đóng thiếu. | `ReconciliationService.recordReturn`, `supplement`, `closeShort` → DeliveryAttempt, ReturnReceipt, Allocation và InventoryMovement. | TC-054/055 cho hàng tốt và hàng hỏng. TC-058/059 cho đóng thiếu sau đối soát. |

[Traceability](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/docs/sprint-3/05-traceability-matrix.md) · [PR #11](https://github.com/naclnacloh2o-blip/fulfillops/pull/11/files) · [PR #19](https://github.com/naclnacloh2o-blip/fulfillops/pull/19/files)

## Mười phát hiện độc lập trên V2 gốc (`f7e18da`)

### Kiểm tra bổ sung các ca ưu tiên trên V2 gốc (PASS)

Trước khi chốt 4 lỗi bổ sung, đã chạy kiểm chứng trực tiếp trên V2 gốc `f7e18da` với PostgreSQL 16, NestJS, Vite và Chromium:
- **AC-11.1 (Mã đơn tự nhập khi `suggest-code` trễ 1,5 giây):** Giữ nguyên mã tự nhập `dh-custom-*` trên biểu mẫu và trong đơn nháp đã lưu.
- **Lọc đơn theo ngày Việt Nam và kết quả giao:** Hạn giao `2026-12-27 23:59 ICT` và `2026-12-28 00:01 ICT` tách đúng khi lọc `expected_delivery_at` kèm `fulfillment_status=UNALLOCATED` và phân trang.
- **AC-21.2 (trên hai lô đã `READY`):** Đối tác từ chối khi hàng đủ giữ nguyên `READY` và tồn kho; sai lệch kiểm đếm chuyển `BLOCKED` và giữ nguyên tồn.
- **AC-25.1–25.2 (Đóng đơn giao thiếu):** Không có chứng cứ mất bị chặn 409 `CLOSE_SHORT_BLOCKED`; bổ sung đủ lô, dòng, số lượng, lý do và chứng cứ ghi `CLOSED_SHORT` và giữ nguyên tồn kho.
- **AC-25.3 (Nhận hàng hoàn sau khi đơn đã `DELIVERED`):** Lô cũ còn hàng ngoài kho vẫn xác nhận thực nhận hàng hoàn hợp lệ (HTTP 201) sau khi đơn đạt `DELIVERED` qua lô khác.

### Finding 1 — `202416598-DR03-01-01` · Mở lô giao bù khi còn chờ kết quả giao (đã sửa trên bản sao)

**V2_CURRENT · L3.** AC-24.2 và UC-24 yêu cầu có kết quả và đối soát phần chưa giao của lần trước trước khi lập lô tiếp. Tạo đơn 6 sản phẩm, giao 2 và nhận hoàn 4. Tạo lô giao bù 1 sản phẩm, soạn xong và bàn giao. Trước khi ghi kết quả giao lô này, yêu cầu lô giao bù 1 sản phẩm nữa.

- **Bản V2 gốc:** API trả HTTP 201. Tồn giữ tăng 0 → 1 dù lô trước vẫn đang giao. Điều phối viên có thể chuẩn bị lô mới trước khi biết kết quả và lượng phải nhận hoàn.
- **Nguyên nhân:** `ReconciliationService.supplement` chỉ xét kết quả các lô gốc qua `roots.some`. Kiểm hàng chưa hoàn chỉ có số liệu sau khi đã có kết quả. Một lô giao bù ở `HANDED_OVER` nằm ngoài cả hai điều kiện.
- **Bản sao đã sửa:** Mở rộng điều kiện chờ kết quả đến các lô giao bổ sung đã bàn giao. Ca DR-T01 trả HTTP 409 `SUPPLEMENT_ORIGIN_RECONCILIATION_PENDING`, tồn giữ 0 → 0. Giao diện hiển thị giới hạn giao bù bằng 0 và thông báo chờ kết quả. Chromium xác nhận biểu mẫu giao bù chưa xuất hiện. Ghi kết quả giao đủ cho lô trước rồi thử lại, hệ thống tạo lô tiếp thành công.
- **Hồi quy:** `npm run build` thành công sau bản sửa. Tệp đối soát gồm DR-T01, các ca giao bù/hủy, nhận hoàn, giao thiếu và nhật ký đạt 12/12. Bộ kiểm thử giao diện đối soát đạt 6/6. Nhóm SE_14 **không đồng ý** lỗi này (27/12/2026), lý do ở phần lưu ý về `DR03-01-01`.

[AC và luồng UC-24](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/docs/sprint-3/02-functional-specification.md#uc-24--đối-soát-và-giao-bổ-sung) · [Mã V2 gốc](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/backend/src/modules/reconciliation/reconciliation.service.ts#L531-L603)

### Bốn phát hiện bổ sung đã xác minh trên V2 gốc (`f7e18da`, chưa sửa)

| Finding ID | Mức & Vị trí | Căn cứ, tái hiện trên V2 gốc và ảnh hưởng |
|---|---|---|
| `202416598-DR03-01-02` | **V2_CURRENT · L2**<br>[`CarrierShipmentService.rejectHandover`](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/backend/src/modules/transport/carrier-shipment.service.ts#L859-L936) | **Căn cứ:** UC-21, AC-21.1–21.2 yêu cầu nhiệm vụ kho đạt `READY` trước khi bàn giao. **Thực tế V2 gốc:** Trên lô có task `PENDING`, `POST /api/carrier-demo/shipments/:id/handover` chặn đúng bằng 409 `WAREHOUSE_TASK_NOT_READY`, nhưng `POST .../handover-rejections` với đủ số lượng lại trả **HTTP 200** và ghi `CARRIER_HANDOVER_REJECTED` vào `AuditLog` (`version` giữ nguyên `1`). Trên lô đang `IN_PROGRESS` (chưa `READY`), gửi số lượng lệch trả **HTTP 200** và chuyển task sang `BLOCKED`. **Ảnh hưởng:** Cho phép ghi nhận từ chối/sai lệch bàn giao cho lô hàng chưa soạn xong và khóa nhầm nhiệm vụ đang soạn. |
| `202416598-DR03-01-03` | **V2_CURRENT · L2**<br>[`ProductsService.update`](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/backend/src/modules/products/products.service.ts#L59-L72) | **Căn cứ:** UC-07, AC-07.4 yêu cầu cảnh báo khi ngừng hoạt động sản phẩm hoặc kho còn tồn kho **hay nghiệp vụ đang xử lý**. **Thực tế V2 gốc:** Tạo sản phẩm tồn 3, xác nhận đơn 3, bàn giao `HANDED_OVER` (tồn kho trừ về `quantity=0, reserved_quantity=0`). `PATCH /api/warehouses/:id {active:false}` trả 409 `CATALOG_CONFIRMATION_REQUIRED` vì có kiểm tra `openAllocations`, nhưng `PATCH /api/products/:id {active:false}` (không `acknowledge_warnings`) chỉ kiểm tra bảng `inventories` nên trả **HTTP 200** và tắt sản phẩm im lặng dù đơn vẫn đang vận chuyển chờ kết quả/hoàn hàng. **Ảnh hưởng:** Điều phối viên ngừng kinh doanh sản phẩm đang có hàng ngoài kho mà không nhận được cảnh báo bắt buộc. |
| `202416598-DR03-01-04` | **V2_CURRENT · L2**<br>[`CarrierHandoverPanel.tsx`](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/frontend/src/features/transport/CarrierHandoverPanel.tsx#L764-L780) | **Căn cứ:** UC-04 (AC-04.2–04.3), UC-20 (AC-20.2–20.3) chỉ cho chọn đối tác đang `active` cho vận đơn chưa bàn giao. **Thực tế V2 gốc (Chromium `/transport`):** Ô chọn đối tác ở form tạo mới đã `disabled` đối tác tắt kèm nhãn `— Đối tác đã tắt`, nhưng form sửa vận đơn nháp (đặt tiêu đề khó hiểu `"Chỉnh sửa / Đổi chỗ vận đơn nháp"`) render toàn bộ đối tác ở ô `"Đổi đối tác"` với `disabled=false` và không có nhãn cảnh báo. Chọn đối tác `CAR_OFF` đã tắt, nhập lý do và bấm `"Lưu thay đổi nháp"` mới bị backend chặn 409 `"Carrier đã ngừng hoạt động."`. **Ảnh hưởng:** Điều phối viên chọn nhầm đối tác đã tắt và mất thao tác nhập lý do rồi mới gặp lỗi server. |
| `202416598-DR03-01-05` | **V2_CURRENT · L2**<br>[`PartnerAdminPage.tsx`](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/frontend/src/features/admin/PartnerAdminPage.tsx#L50-L65) | **Căn cứ:** UC-04, AC-04.1 yêu cầu `ADMIN` cập nhật được thông tin đối tác vận chuyển (giữ nguyên mã đối tác) bên cạnh bật/tắt trạng thái. **Thực tế V2 gốc (Chromium `/admin/carriers` + API):** Cột Thao tác chỉ có duy nhất nút `"Ngừng hoạt động"` / `"Kích hoạt"`, không có nút hay biểu mẫu sửa tên đối tác; trong khi gọi trực tiếp `PATCH /api/admin/carriers/:id` với `{name, expected_version}` trả **HTTP 200** và đổi tên thành công. **Ảnh hưởng:** `ADMIN` không thể sửa tên đối tác trên giao diện web dù đặc tả AC-04.1 và API backend đều hỗ trợ. |

### Năm phát hiện sâu hơn trên V2 gốc (dòng 12–16 của Review Record)

Chạy trên NestJS thật, Node 24, PostgreSQL 16.16 và Chromium. Hai lỗi L3 (06, 07) đã sửa trên bản sao bằng một bản vá, thêm 10 dòng và bỏ 2 dòng ở hai service. Bộ kiểm thử của nhóm đạt **214/214** cả trước và sau sửa; `npm run check` và `lint` sạch. Migration được áp trực tiếp từ tệp SQL của nhóm vì công cụ Prisma không tải được bộ máy migrate.

#### `202416598-DR03-01-06` · L3

- **Vị trí:** `CarrierShipmentService.ensureBeforeOrderDeadline, backend/src/modules/transport/carrier-shipment.service.ts#L190-L211` · [mã V2 gốc](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da00e584b84fbe18edd2d4c4b067abf1ccc/backend/src/modules/transport/carrier-shipment.service.ts#L190-L211)
- **Căn cứ:** V2_CURRENT. AC-20.1: lô hợp lệ, chưa hủy, chưa bàn giao phải lập được vận đơn. AC-24.2: giao bù dùng lại quy trình lập vận đơn và bàn giao. Khi đơn đã quá hạn giao thì không còn hạn bàn giao nào hợp lệ: quá khứ bị chặn, tương lai cũng bị chặn; hạn đơn không sửa được sau xác nhận (AC-14.3).
- **Tái hiện:** Đơn 6, xác nhận, soạn READY, để qua hạn giao. Lập vận đơn hạn +1 giờ hoặc +3 ngày: 409 INVALID_HANDOVER_DEADLINE. Hạn quá khứ: 409. Sửa hạn đơn: 409. Lô bù sau hạn tạo được 201, soạn được, nhưng lập vận đơn 409.
- **Ảnh hưởng:** Đơn trễ hạn hoặc giao bù muộn kẹt hẳn, tồn đang giữ không xuất được.
- **Nguyên nhân gốc:** ensureBeforeOrderDeadline so hạn bàn giao với hạn đơn mà không xét hạn đơn đã qua, trong khi ensureFuture buộc hạn bàn giao ở tương lai.
- **Trước → sau:** FAIL: 409 mọi hạn. PASS: 201, giao bù 201. Đối chứng đơn chưa quá hạn vẫn 409 đúng quy tắc.
- **Hồi quy:** 214/214 trên bản sao sau sửa, bằng V2 gốc.
- [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Screenshots/DR-06-don-qua-han-khong-lap-duoc-van-don.png)

#### `202416598-DR03-01-07` · L3

- **Vị trí:** `CarrierShipmentService.handover backend/src/modules/transport/carrier-shipment.service.ts#L732-L780; ReconciliationService.recordReturn; InventoryService.setInventory#L155-L185` · [mã V2 gốc](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da00e584b84fbe18edd2d4c4b067abf1ccc/backend/src/modules/transport/carrier-shipment.service.ts#L732-L780)
- **Căn cứ:** V2_CURRENT. BR-013 yêu cầu thứ tự khóa thống nhất để tránh deadlock, NFR-05 yêu cầu an toàn khi thao tác đồng thời trên cùng tồn kho. setInventory khóa kho, sản phẩm rồi tồn; bàn giao và nhận hoàn khóa tồn trước, sau đó khóa ngoại khi ghi InventoryMovement mới khóa sản phẩm. Hai thứ tự ngược nhau gây deadlock.
- **Tái hiện:** Bàn giao lô 5 cùng lúc quản lý kho sửa tồn cùng sản phẩm: bàn giao trả 500 INTERNAL_ERROR, tồn 90/5. Nhận hoàn cùng lúc sửa tồn: 500. Cố định thứ tự bằng một phiên giữ khóa ngoài; 30 cặp chạy tự nhiên cũng có 1 lần 500. PostgreSQL ghi 3 deadlock trong cả lượt.
- **Ảnh hưởng:** Xe đã lấy hàng nhưng hệ thống báo lỗi chung và không ghi bàn giao, tồn còn giữ. Người dùng không biết phải thử lại.
- **Nguyên nhân gốc:** Ba service khóa cùng bộ dòng theo hai thứ tự khác nhau, lỗi P2034 không được thử lại.
- **Trước → sau:** FAIL: 500, tồn 90/5. PASS: 200, tồn 85/0; nhận hoàn 201, tồn 93/0; 30/30 cặp đạt, 0 deadlock.
- **Hồi quy:** 214/214 trên bản sao sau sửa, bằng V2 gốc.
- [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Screenshots/DR-07-ban-giao-loi-500-do-deadlock.png)

#### `202416598-DR03-01-08` · L2

- **Vị trí:** `fulfillmentStatus, backend/src/modules/orders/fulfillment-status.ts#L34-L64` · [mã V2 gốc](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da00e584b84fbe18edd2d4c4b067abf1ccc/backend/src/modules/orders/fulfillment-status.ts#L34-L64)
- **Căn cứ:** V2_CURRENT. BR-039 (SPEC-005): EXCEPTION chỉ dùng khi chưa có xử lý tiếp theo. Hàm giữ EXCEPTION mãi nếu từng có dòng FAILED, kể cả khi hàng đã hoàn đủ và lô bù đã soạn xong.
- **Tái hiện:** Đơn 4, giao hỏng 0/4, hoàn đủ 4, tạo lô bù 4, soạn READY. Trạng thái vẫn EXCEPTION. Lọc Có ngoại lệ thấy đơn, lọc Sẵn sàng vận chuyển không thấy.
- **Ảnh hưởng:** Điều phối viên lọc đơn chờ bàn giao sẽ bỏ sót lô bù đã sẵn sàng.
- **Nguyên nhân gốc:** hasFailed xét mọi lô từng giao, không loại lô đã có lô bù nối tiếp.
- **Trước → sau:** FAIL trên V2 gốc: lô bù HELD và READY đều EXCEPTION; lọc READY_FOR_TRANSPORT = 0.
- **Hồi quy:** Không áp dụng, chỉ xác minh trên V2 gốc
- [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Screenshots/DR-08-lo-bu-san-sang-van-bao-ngoai-le.png)

#### `202416598-DR03-01-09` · L2

- **Vị trí:** `OrdersService.confirmOrder, backend/src/modules/orders/orders.service.ts#L821` · [mã V2 gốc](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da00e584b84fbe18edd2d4c4b067abf1ccc/backend/src/modules/orders/orders.service.ts#L821)
- **Căn cứ:** V2_CURRENT. NFR-05 yêu cầu xử lý thao tác đồng thời trên cùng đơn; sửa đơn có kiểm phiên bản, xác nhận thì không. API từ chối cả trường expected_version (422). AC-14.2 không nói rõ phiên bản khi xác nhận.
- **Tái hiện:** Phiên A mở đơn 2 cái, 200.000 đ, Hà Nội. Phiên B lưu thành 200 cái, 20.000.000 đ, Đà Nẵng. A bấm Xác nhận và giữ hàng: 200, giữ 200 cái. A sửa đơn từ cùng màn hình cũ: 409 CONCURRENT_UPDATE.
- **Ảnh hưởng:** Người xác nhận chốt đơn khác với đơn đang xem. Sau xác nhận số lượng và sản phẩm bị khóa, chỉ còn cách hủy.
- **Nguyên nhân gốc:** Endpoint confirm không nhận và không so expected_version.
- **Trước → sau:** FAIL trên V2 gốc: xác nhận từ bản cũ 200, giữ 200 cái; sửa từ bản cũ 409.
- **Hồi quy:** Không áp dụng, chỉ xác minh trên V2 gốc
- [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Screenshots/DR-09-02-phien-A-xac-nhan-thanh-200-cai.png)

#### `202416598-DR03-01-10` · L2

- **Vị trí:** `TransportService.orderProgress, backend/src/modules/transport/transport.service.ts#L818-L858` · [mã V2 gốc](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da00e584b84fbe18edd2d4c4b067abf1ccc/backend/src/modules/transport/transport.service.ts#L818-L858)
- **Căn cứ:** V2_CURRENT. AC-13.1 yêu cầu tiến độ không cộng lặp số lượng. Hàm cộng số phân bổ và bàn giao của mọi lô, kể cả phần đã hoàn rồi giao bù.
- **Tái hiện:** Đơn 6, giao 2, hoàn 4, giao bù 4 đủ. Tiến độ xử lý hiện: Đặt 6, Phân bổ 10, Đã bàn giao 10, Đã giao 6.
- **Ảnh hưởng:** Số bàn giao vượt số đặt, người đọc hiểu là giao thừa. Nhóm có thể nói đây là số cộng dồn, nhưng màn hình không ghi vậy.
- **Nguyên nhân gốc:** Vòng lặp cộng allocated_quantity của mọi lô mà không trừ returned_total_quantity.
- **Trước → sau:** FAIL trên V2 gốc: đặt 6, phân bổ 10, bàn giao 10, giao 6, hoàn 4.
- **Hồi quy:** Không áp dụng, chỉ xác minh trên V2 gốc
- [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Screenshots/DR-10-tien-do-cong-lap.png)

[Bản vá](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Code_Patches/DR-T06-han-ban-giao-va-thu-tu-khoa.patch) · [Log V2 gốc](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Test_Results/DR-loi-06-10-V2-goc.txt) · [Log sau sửa](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Test_Results/DR-loi-06-07-sau-sua.txt) · [Hồi quy](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Test_Results/DR-hoi-quy-214.txt) · [Chạy lại lỗi 02–05](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/DR_SE_14/Test_Results/DR-chay-lai-5-loi-cu.txt)

**Lưu ý về `DR03-01-01`.** UC-24 bước 2 tính cả lô bù đang giao vào “đang được xử lý bổ sung”, và TC-057 của nhóm cho phép tạo lô thứ hai trong phần còn lại. Ngày 27/12/2026, nhóm SE_14 không đồng ý lỗi này vì UC-24 bước 2 cho lập thêm lô bù, và đề xuất làm rõ cụm “lần trước” trong AC-24.2. Nhóm đồng ý 9 lỗi còn lại, kiểm tra trên bản gốc và chưa chạy lại các bản vá. Vì vậy lỗi bảo vệ chính chuyển sang `DR03-01-06`. DR-T01 không chạy lại trong lần cập nhật này; kết quả cũ giữ nguyên.

*(Ghi nhận nhỏ bổ sung ngoài các lỗi chính: tại màn hình `/orders` mục kiểm tra khả năng đáp ứng, tiêu đề cột ghi `"Tồn hiện tại"` nhưng hiển thị `available_quantity` — ví dụ kho có tồn thực tế 21, đang giữ 8, khả dụng 13 thì cột `"Tồn hiện tại"` hiện `13`; đã lưu ảnh đối chiếu `DR-F06-ton-hien-tai-vs-kha-dung.png`.)*

## Minh chứng và giới hạn

Review Record giữ bốn cột tên thành viên đầu theo mẫu. Bảng đối chiếu giữ tám người của nhóm, gồm cả các ô chưa khai báo. Checklist V2 ghi các cột đóng góp ở phần tổng hợp kỹ thuật theo phân công V1, trong khi C–D ghi khối lượng V2. Các mục thiếu hàng trong RR như Sprint 3 và mục 16 được ghi trong bảng đầy đủ. Báo cáo của nhóm ghi TC-060 chỉ hoàn tất một phần về ngắt mạng cấp hệ điều hành và nâng cấp snapshot vận hành. Ca migration trên fixture kiểm thử có phạm vi hẹp hơn.

[Thư mục minh chứng DR](https://drive.google.com/drive/folders/1ifNSsTor7uXMvTkYvRT5Pg2kRz6z5cM0)

Đối chiếu bổ sung: các ca và log QA của TV5 tại `1fcf8f7` và `32e772f` nằm ngoài lịch sử V2. PR #2 và commit tích hợp `f14e790` thuộc lịch sử V2. Đối với TV6, PR #10 và các commit gia cố, kiểm thử, đặc tả giữ hàng một kho đều thuộc lịch sử V2. [Minh chứng TV5 và TV6](https://drive.google.com/file/d/1Nhvf8NNKG3kFEDfp6Y0ttC23SjsU-DPy/view?usp=drivesdk)

<!-- Drive evidence -->

- [Kết quả test gốc, trước/sau và hồi quy](https://drive.google.com/file/d/1LSnhvhQkA64B8aS-LTdOUacG9JigRLlW/view?usp=drivesdk)
- [Đối chiếu checklist đủ dòng](https://drive.google.com/file/d/1_87xU0xTxaUcH_efrkvm3kY2OJotBDQi/view?usp=drivesdk)
- [Đối chiếu tám thành viên](https://drive.google.com/file/d/1Vo4gyp3zocyzrK6U7u_7c2WTNvi2ru4_/view?usp=drivesdk)
- [Đối chiếu PR](https://drive.google.com/file/d/1muSOJKRZGt3Ju9yPgMHsBUzV_8VJpI1z/view?usp=drivesdk)
- [Bản vá DR-T01](https://drive.google.com/file/d/18nnLmY74Wq_K4tdW_IrZ2x0yp5JHK5f-/view?usp=drivesdk)
- [Ca hồi quy bổ sung](https://drive.google.com/file/d/1eJ26Ahov12PYSFI5XkHQSfLM4FsvJZrW/view?usp=drivesdk)
- [Ảnh trạng thái chờ kết quả giao](https://drive.google.com/file/d/1i7yCbGALFv0Oi8q434s4HtwCRsDU_BC0/view?usp=drivesdk)
- [Biên bản kiểm tra bổ sung V2 và log tái hiện lỗi 02–05](https://drive.google.com/file/d/1ePbmI6iehgcWxhVHb7uqS_AGNtgL3zHs/view?usp=drivesdk)
- [DR03-01-04 · Dropdown Đổi đối tác cho chọn đối tác đã tắt và báo 409](https://drive.google.com/file/d/1-Re-M4yrkpKrfAUPPjIJIPrgDyHORlTl/view?usp=drivesdk)
- [DR03-01-05 · Trang Quản lý đối tác thiếu thao tác sửa tên](https://drive.google.com/file/d/1ZlxOS3op7T5yS1Ll619MLcBBm_zJklrm/view?usp=drivesdk)
- [Ghi nhận bổ sung · Cột Tồn hiện tại hiển thị tồn khả dụng](https://drive.google.com/file/d/133xMQH-l5B57lFwvVN1ZK4SZ28diFdg8/view?usp=drivesdk)

Minh chứng của lỗi 06–10 đặt trên GitHub vì chưa tải lên thư mục Drive.
