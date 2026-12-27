# User Review SE_02 — An Cư

**Nguyễn Thanh Sang · 202416598 · SE_12**  
**Phạm vi** Hồ sơ căn hộ, phát hành phí, ghi thu và biên nhận. Checklist áp dụng là tab `Checklist v2` và hai tab theo dõi đi kèm.

V1 là `cf37e2810666a8c10d0773119fc65ee735593380` trên `main`. V2 là `e0a5145963ce8bc26a521d2d77ab28cf4edae268` trên `release/v2.0`, sau PR #189. Hai mốc khớp Git và dòng 52/57 của checklist. README V2 xác định website công khai là bản 1.0. [V1](https://github.com/chantrangcong0-boop/SE_Project/tree/cf37e2810666a8c10d0773119fc65ee735593380) · [V2](https://github.com/chantrangcong0-boop/SE_Project/tree/e0a5145963ce8bc26a521d2d77ab28cf4edae268)

## UR01 — Yêu cầu và tiêu chí nghiệm thu

Product Vision xác định đối tượng là BQL và Kế toán của một tòa nhà. BQL chuẩn bị dữ liệu và kỳ thu, cả hai vai trò phát hành và tra cứu, Kế toán ghi tiền. Ba story dưới đây đi từ phát hành đến nhận tiền và đối soát. Backlog gốc đánh dấu cả ba tuyến là **Xong**. [Vision](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/VISION.md) · [Backlog](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/BACKLOG.md)

| Nhóm nghiệp vụ | Story và truy vết | Tiêu chí dùng để nghiệm thu |
|---|---|---|
| Phát hành | EP03 / US07 → US-S2-04 | AC-S2-04.1–.6. Tiền theo giá cố định/diện tích, xem trước không ghi, phát hành đúng snapshot, chống trùng, đúng vai trò và chặn bản tính cũ. Tiêu chí số lẻ phải đối chiếu thêm US-S3-11. |
| Thu tiền | EP04 / US08–09 → US-S3-01 | AC-S3-01.1–.8. Quyền Kế toán, thu hai lần, từ chối đầu vào sai và vượt nợ, chống lặp mã, khoản không tồn tại, cạnh tranh, phương thức bắt buộc. |
| Đối soát | EP05 / US11 → US-S3-04 | AC-S3-04.1–.3. Hai biên nhận riêng giữ số dư tại thời điểm ghi và gắn đúng giao dịch. Hai vai trò được đọc. |

[AC Sprint 2](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/sprint-2/acceptance.md#us-s2-04) · [AC Sprint 3](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/sprint-3/user-stories.md)

## UR02–UR05 — Kiểm thử và đối chiếu demo

- **PASS kiểm thử thành phần.** `npm ci`, `npm test` đạt **191/191**, build frontend ở chế độ API thành công. `bash ./mvnw -B verify` với Java 25 đạt **364/364**. Sử dụng Chromium và MySQL 8.4 riêng với dữ liệu giả lập cho các ca nghiệp vụ.
- **PASS luồng chính.** Trên cùng một CSDL V2 mới, BQL cấu hình phí/phạm vi, Kế toán xem trước và phát hành A101 490.000 đ. Kế toán ghi 300.000 đ tiền mặt, từ chối 200.000 đ khi chỉ còn nợ 190.000 đ, sau đó ghi đủ 190.000 đ bằng chuyển khoản. Hai biên nhận giữ số dư tại thời điểm thu, lần lượt 190.000 và 0 đ. BQL xem được lịch sử.
- **Đối chiếu ba màn hình.** Kỳ thu cho BQL sửa phạm vi trước phát hành. Khoản phải thu cho cả hai vai trò xem trước và phát hành, chỉ Kế toán thấy thao tác ghi thu. Chi tiết biên nhận hiển thị đúng lần thu và số dư snapshot. Trình tự chức năng khớp Use Case/Activity và các màn hình video ở khoảng 01:10, 02:10 và 02:30. Các nhánh về in, báo cáo và hủy lần thu dùng kịch bản bổ sung. [Use Case thu phí](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/uml/use-case-thu-phi.svg) · [Activity](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/uml/activity.drawio) · [Video](https://drive.google.com/file/d/1ObkF5-LoUY2ujoELH1oKy2UmXm-7HSSs/view)
- **Wireframe Sprint 3.** So trực tiếp form Ghi nhận thanh toán, khung Lịch sử thanh toán và hộp Chi tiết biên nhận. Form V2 hiện phải thu, đã thu, còn nợ và báo số vượt. Lịch sử có hai mã riêng. Hộp biên nhận lần đầu giữ nợ 190.000 đ dù khoản đã tất toán. V2 thêm phương thức và hiển thị giờ Việt Nam theo yêu cầu cập nhật. [Wireframe](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/sprint-3/wireframe/wireframe.drawio)
- **Slide bàn giao.** Slide 10–11 tách xem trước và xác nhận phát hành, slide 16 mô tả ví dụ hai lần thu A101, slide 29 minh họa demo theo vai trò. Các điểm này khớp luồng Chromium đã chạy theo V2. Slide 27 ghi số ca tại mốc trình bày trước, số ca trong báo cáo này lấy từ lần chạy tại V2. [Slide SE_02](https://docs.google.com/presentation/d/1oV_ynEb6HwkA7TMEYAaGqXHSSi6YJS6iHUxjPaUUpkA/edit)
- **Rà test của nhóm.** Ca ghi thu của nhóm sử dụng A101, phí 490.000 đ và hai lần thu 300.000 / 190.000 đ. Bộ ca độc lập giữ fixture đã phát hành nhưng dùng số tiền tự chọn 123.456 / 366.544 đ, thử số lẻ, vượt đúng 1 đ, thu đúng số còn nợ, đọc lại biên nhận cũ và thử ghi sau khi tất toán. [Danh mục và báo cáo kiểm thử](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/KIEM_THU.md)

| Ca độc lập | Kỳ vọng | Quan sát V2 | Kết quả |
|---|---|---|---|
| UR-T01 · Thu một phần 123.456 đ | HTTP 201, còn 366.544 đ | Một giao dịch, đã thu 123.456 đ, còn 366.544 đ | PASS |
| UR-T02 · Nhập 1,01 đ | HTTP 400, lịch sử và số dư giữ nguyên | 400, một giao dịch, còn 366.544 đ | PASS |
| UR-T03 · Thu 366.545 đ | HTTP 409, số dư giữ nguyên | 409, một giao dịch, còn 366.544 đ | PASS |
| UR-T04 · Thu 366.544 đ | HTTP 201, hết nợ | 201, hai giao dịch, tổng thu 490.000 đ, còn 0 đ | PASS |
| UR-T05 · Mở biên nhận đầu sau tất toán | Biên nhận đầu vẫn ghi 123.456 đ, còn 366.544 đ | Hai mã biên nhận riêng. Biên nhận đầu giữ đúng số tiền và số dư ban đầu | PASS |
| UR-T06 · Ghi thêm 1 đ sau tất toán | HTTP 409, không thêm lần thu | 409, hai giao dịch, số dư 0 | PASS |

| AC | Kết quả nghiệm thu |
|---|---|
| AC-S2-04.1–.3 | **PASS.** Phí cố định 120.000 đ. Xem trước A101 490.000 đ và A102 437.500 đ khi chưa có dòng thu. Phát hành đồng thời trả 201/409, thử lại 409. |
| AC-S2-04.4 | **PASS.** Hai vai trò hợp lệ phát hành được và thiếu phiên trả 401 trên MySQL. `tc206RolesAllowedAndMissingOrUnauthorizedRoleDenied` kiểm thêm nhánh vai trò không được phép. |
| AC-S2-04.5 | **PASS theo quy tắc hiện hành, FAIL ở tài liệu AC cũ.** MySQL kiểm ID kỳ không hợp lệ không tạo khoản. `tc207` và `tc208` của `ReceivableApiTest` kiểm kỳ đóng, loại phí và giá không hợp lệ hoặc mơ hồ. `previewAndIssueUseTheSameRoundedAmount` kiểm xem trước và phát hành đồng nhất theo AC-S3-11.1. |
| AC-S2-04.6 | **PASS.** Sau khi đổi đơn giá, xác nhận bản tính cũ bị từ chối. Xem trước lại rồi phát hành thành công. |
| AC-S3-01.1–.6 | **PASS.** Ca API/MySQL xác minh phiên thiếu/hết hạn 401, BQL ghi thu 403, hai lần thu đạt, đầu vào sai 400, vượt số còn nợ hoặc trùng mã 409, khoản không tồn tại 404. Các yêu cầu bị từ chối giữ nguyên sổ thu. |
| AC-S3-01.7 | **PASS.** Hai phiên khác nhau cùng gửi 300.000 đ vào khoản 490.000 đ. MySQL chỉ lưu một giao dịch, còn 190.000 đ. |
| AC-S3-01.8 | **PASS.** Chromium chặn xác nhận khi chưa chọn phương thức. Ghi thu tiền mặt và chuyển khoản trả 201 và giữ đúng phương thức. |
| AC-S3-04.1–.3 | **PASS.** API và Chromium ghi 2 biên nhận khác nhau, số dư đúng tại từng thời điểm, cả hai vai trò đọc được. Ca API xác minh 401/404 và giữ nguyên sổ. |

## UR06 — Phát hiện và lỗi V1

Mười lỗi được ghi nhận trên An Cư V2 gốc `e0a5145`. Năm lỗi đầu gồm ba sai lệch tài liệu và hai lỗi nghiệp vụ/giao diện đã tái hiện trên ứng dụng thật bằng Chromium + MySQL 8.4. Năm lỗi sau đi sâu vào dữ liệu, trạng thái và thao tác đồng thời.

### Kiểm tra bổ sung các luồng V2

- **Báo cáo và xuất CSV (US-S3-07) — PASS.** Chạy trên kỳ `2026-10` với khoản `A101 / DEMO-AREA` trạng thái `PARTIALLY_PAID` (490.000 / 150.000 / 340.000 đ). Lọc trạng thái `PARTIALLY_PAID` và bấm **Xuất CSV** trả đúng 2 dòng (tiêu đề UTF-8 BOM + 1 dòng `2026-10,A101,DEMO-AREA,490000,150000,340000,Thu một phần`). Lọc căn không tồn tại (`ZZZ999`) hiển thị thông báo rỗng và xuất CSV chỉ có 1 dòng tiêu đề.
- **Thu tiền và hủy lần thu sau khi đóng kỳ (US-S3-06) — PASS.** BQL đóng kỳ `2026-10` (HTTP 200 `CLOSED`). Kế toán ghi thu bổ sung 40.000 đ tiền mặt (HTTP 201), sau đó hủy lần thu đó kèm lý do (HTTP 200). Tải lại báo cáo kỳ xác nhận số đã thu và còn nợ khớp nhất quán 150.000 đ / 340.000 đ.
- **Ngày kết thúc đợt đóng góp theo giờ Việt Nam (QĐ-V2-12) — PASS.** Kiểm tra ngày 27/12/2026 (ICT): đợt có `endsOn = 2026-12-27` nhận đóng góp HTTP 201; đợt có `endsOn = 2026-12-26` bị chặn HTTP 409 `CAMPAIGN_ENDED`.

### Năm phát hiện đầu trên V2 gốc (`e0a5145`, dòng 7–11)

| Finding ID | Vị trí và cách kiểm chứng | Kết quả và ảnh hưởng |
|---|---|---|
| 202416598-UR01-A04-01 | So AC-S2-04.5 của Sprint 2 với AC-S3-11.1, Q-S2-03 và SRS §3.4. Dùng A102 62,50 m² × 7.001 đ. | **V2_CURRENT, lỗi tài liệu.** AC cũ dự đoán phát hành thất bại và không tạo khoản. Quyết định đang áp dụng yêu cầu HALF_UP thành 437.563 đ. Người nghiệm thu theo AC cũ có thể đánh rớt nghiệp vụ đúng hoặc đòi loại một khoản phải thu hợp lệ. |
| 202416598-UR01-A03-02 | Đọc QĐ-V2-11 trong SRS §3.3 và hướng dẫn Tạo kỳ thu. So với hợp đồng POST /periods và `BillingConfigService.createPeriod`. | **V2_CURRENT, lỗi diễn đạt yêu cầu.** Cụm “trong vòng 12 tháng tới” không nói rõ cận dưới và dễ được hiểu là cấm kỳ quá khứ. Hợp đồng và code chỉ chặn tháng sau tháng hiện tại +12. Người dùng không có căn cứ rõ để quyết định có thể nhập kỳ truy thu cũ. |
| 202416598-UR01-A04-03 | So điều kiện sửa ngày chuyển đến ở hướng dẫn sử dụng và SRS §3.2 với QĐ-V2-10 trong CHANGELOG. Giả sử khai báo sớm nhất đã hủy và khai báo kế tiếp còn hiệu lực. | **V2_CURRENT, lỗi tài liệu.** Hướng dẫn và SRS không nói bỏ qua khai báo đã hủy. Quyết định gốc chỉ đối chiếu khai báo sớm nhất **chưa hủy**. BQL có thể hiểu sai và bỏ việc sửa ngày hợp lệ. |
| 202416598-UR04-B03-04 | Trên V2 cục bộ (Chromium + MySQL 8.4), BQL mở căn A101 → **Tạm trú, tạm vắng** → **Khai báo mới** (ô **Từ ngày** mặc định hôm nay `27/12/2026`, **Đến ngày** trống) → **Lưu khai báo** (hiện **Đang hiệu lực** và nút **Kết thúc hôm nay**) → bấm **Kết thúc hôm nay**. Đối chiếu QĐ-V2-08, QĐ-V2-09 và hướng dẫn §2.2. | **V2_CURRENT, lỗi nghiệp vụ và giao diện.** `ResidentRegistrationService.end()` chỉ chặn `endedOn < startsOn` nên nhận `endedOn = 2026-12-27` (HTTP 200), lưu `endsOn = startsOn` và ghi lịch sử `"Kết thúc tạm vắng"`. Giao diện hiện thông báo `"Đã kết thúc khai báo."`, nhưng ngay bảng dưới lại đổi dòng đó thành **"Đã hủy, chưa có hiệu lực"** / **"Dự kiến từ 27/12/2026"** do `registrationStatus.js` coi mọi `endsOn <= startsOn` là hủy trước hiệu lực. Trạng thái hiển thị mâu thuẫn trực tiếp với hành động, thông báo và lịch sử; `earliestStart()` cũng bỏ qua khai báo này khi kiểm tra sửa ngày chuyển đến. |
| 202416598-UR03-B03-05 | Trên V2 cục bộ (Chromium + MySQL 8.4), Kế toán mở **Khoản phải thu** → kỳ `2026-10` → bấm **Ghi thu** A101. Đối chiếu `huong-dan-su-dung.md` §3.3, `payment-api.md`, `PaymentFormDialog.jsx` và `ReceiptModal.jsx`. | **V2_CURRENT, lỗi giao diện thiếu trường so với hướng dẫn và API.** Hướng dẫn §3.3 nêu Kế toán *"thêm ghi chú nếu cần"*, API `POST /api/v1/receivables/{id}/payments` hỗ trợ `note` (tối đa 1.000 ký tự) và hộp **Chi tiết biên nhận** có dòng **Ghi chú**. Tuy nhiên hộp thoại **Ghi nhận thu tiền** chỉ có 2 trường (**Số tiền thu**, **Phương thức thanh toán**), hoàn toàn không có ô nhập ghi chú và payload gửi đi không kèm `note`, khiến mọi biên nhận tạo qua giao diện đều hiện **Ghi chú: Không có** (trong khi gọi trực tiếp API kèm `note` lưu và hiển thị bình thường). |

[AC cũ](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/sprint-2/acceptance.md#ac-s2-04-5) · [AC số lẻ](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/sprint-3/user-stories.md#ac-s3-11-1) · [SRS và các quyết định](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/SRS.md) · [CHANGELOG](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) · [ResidentRegistrationService.end](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/backend/src/main/java/com/example/backend/apartment/ResidentRegistrationService.java#L142-L155) · [registrationStatus.js](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/frontend/src/components/registrationStatus.js#L10-L35) · [PaymentFormDialog.jsx](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/frontend/src/components/payment/PaymentFormDialog.jsx#L101-L155) · [Hướng dẫn ghi thu](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/final/huong-dan-su-dung.md#L79-L85)

### Năm phát hiện sâu hơn trên V2 gốc (dòng 12–16 của Review Record)

**Cách chạy và giới hạn.** Năm lỗi được tái hiện bằng controller, service, SQL và giao diện nguyên văn của V2 `e0a5145` trên MySQL 8.4.2, với đúng migration, seed và quyền tài khoản ứng dụng. Môi trường kiểm tra không tải được Spring Boot từ Maven Central nên phần khung (định tuyến, giao dịch, JDBC, JSON, repository) là bản thay thế tối giản; không có Spring Security và Hibernate. Kết luận chỉ áp dụng cho logic nghiệp vụ và SQL. Lệnh chạy: `WORKSPACE/run-ur-service.sh`. Kịch bản cho ứng dụng Spring Boot thật là `WORKSPACE/run-ur-deep.ps1`, chưa chạy trong lần cập nhật này.

| Finding ID | Vị trí | Căn cứ | Tái hiện | Ảnh hưởng |
|---|---|---|---|---|
| 202416598-UR04-B03-06 | `ResidentService.moveOut, ResidentService.java#L232-L240; ResidentEventLog.latestOccurredOn#L34-L39; errorPresentation.js#L14` | V2_CURRENT, nghiệp vụ và trạng thái. QĐ-V2-10 cho sửa ngày nhập sai, ngày chuyển đi chỉ bị chặn trước ngày chuyển đến, sau hôm nay và trước ngày đặt chủ hộ (E-21). Code lấy sự kiện HEAD_ASSIGNED mới nhất trong lịch sử chỉ thêm, không xét cư dân đã bị bỏ chủ hộ hay ngày đến đã sửa. | Cư dân A102 đến 27/11. Bấm Đặt chủ hộ rồi Bỏ chủ hộ hôm nay. Bấm Chuyển đi, chọn 24/12: 400. Cư dân đối chứng không bấm nhầm: 200. Giao diện lại báo 'không được trước ngày chuyển đến'. | Bấm nhầm một lần là không ghi được ngày chuyển đi thật. BQL chỉ còn cách ghi hôm nay, làm sai lịch sử nhân khẩu; lịch sử không sửa được. [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-06-01-da-bo-chu-ho-van-bi-chan-chuyen-di.png) |
| 202416598-UR04-B02-07 | `ResidentService.update, ResidentService.java#L101-L150; ResidentRegistrationService.earliestStart#L212-L217` | V2_CURRENT, đồng thời. QĐ-V2-10: ngày chuyển đến không được sau khai báo sớm nhất chưa hủy. update đọc apartmentId trước khi khóa căn nên MySQL (REPEATABLE READ) chốt ảnh dữ liệu cũ; earliestStart sau khi có khóa vẫn đọc ảnh cũ. | Cùng lúc gửi khai báo tạm vắng từ 07/12 và sửa ngày đến thành 22/12: trả 201 và 200, CSDL lưu ngày đến sau ngày tạm vắng. Làm tuần tự: 400. 40 cặp chạy tự nhiên để lại 16 cặp sai. | Hồ sơ có người tạm vắng trước khi chuyển đến. Quy tắc nhóm đã chốt bị vượt qua mà hai người dùng đều thấy thành công. [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Test_Results/UR-loi-06-10-API.txt) |
| 202416598-UR05-B01-08 | `createPaymentAttempts, paymentAmount.js#L56-L87; PaymentFormDialog.jsx#L133-L134` | V2_CURRENT, chống ghi lặp. payment-api.md mục Hủy lần thu: 'Ghi lại dùng clientRequestId mới'. Giao diện giữ mã của lần gửi mất phản hồi và dùng lại cả khi lần thu đó đã bị hủy. | Ghi thu A101 100.000 đ tiền mặt, máy chủ ghi 201 nhưng phản hồi bị mất. Xem lịch sử, hủy lần thu, ghi lại 100.000 đ chuyển khoản: gửi cùng mã, 409, báo 'đã được ghi trước đó. Đừng thu lại'. Đóng hộp rồi ghi lần thứ ba thì được. | Kế toán được bảo đừng thu trong khi khoản vẫn nợ đủ 490.000 đ và không có lần thu hiệu lực. Dễ bỏ sót tiền đã nhận. [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-08-02-huy-roi-ghi-lai-bi-bao-da-thu.png) |
| 202416598-UR04-B02-09 | `UtilityReadingService.save, UtilityReadingService.java#L37-L72; UtilityReadingsPanel.jsx` | V2_CURRENT, mất cập nhật. QĐ-V2-07 chặn ghi đè bằng phiên bản cho căn, cư dân, phí, kỳ thu nhưng bỏ sót chỉ số. CHANGELOG C-02 ghi 'Chưa chặn hai người cùng sửa một căn, xem mục 6', mục 6 không có nội dung này và SRS không nêu giới hạn. | Kế toán và BQL cùng mở bảng, A101 = 100. BQL lưu 180. Kế toán, màn hình vẫn 100, lưu 108: 200, không cảnh báo. Phát hành 108 × 3.000 = 324.000 đ thay vì 540.000 đ. Sửa lại: 409 ALREADY_ISSUED. | Hóa đơn điện sai 216.000 đ và bị khóa sau phát hành. [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-09-02-KeToan-de-108-khong-canh-bao.png) |
| 202416598-UR04-B02-10 | `VehicleService.readPlate, VehicleService.java#L122-L141; database/16_v2_vehicle_plate_key.sql` | V2_CURRENT, khóa duy nhất sai. QĐ-06: biển số duy nhất trong xe đang gửi. Khóa bỏ hết dấu gạch và chấm nên 29H1-2345 (seri H1, 4 số) và 29H-123.45 (seri H, 5 số) cùng thành 29H12345. | Đăng ký xe máy 29H1-2345 ở A101: 201. Đăng ký ô tô 29H-123.45 ở A102: 409 PLATE_EXISTS. Đối chứng ô tô 29H-123.46: 201. | Xe hợp lệ không đăng ký được nên không tính phí gửi xe. Chỉ xảy ra khi có biển 4 số trùng chuỗi. [Minh chứng](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-10-01-bien-so-khac-bi-bao-trung.png) |

**Điểm nhóm có thể phản biện.** Lỗi 09 đã được nhắc trong CHANGELOG C-02 nhưng không có trong SRS và mục được dẫn tới không có nội dung. Lỗi 10 khớp câu chữ SRS “so theo phần chữ và số”; lỗi nằm ở hệ quả là hai xe khác nhau bị chặn. Lỗi 08 chỉ chặn lần ghi lại đầu tiên, đóng hộp rồi ghi thêm lần nữa thì được.

Đã chạy lại hai lỗi chức năng cũ bằng cùng bộ này: UR04-B03-04 vẫn lưu `endsOn = startsOn`; UR03-B03-05 API nhận và trả ghi chú, form không có ô nhập. Ba lỗi tài liệu được đối chiếu lại với tệp V2.

[ResidentService](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/backend/src/main/java/com/example/backend/apartment/ResidentService.java#L191-L255) · [ResidentRegistrationService](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/backend/src/main/java/com/example/backend/apartment/ResidentRegistrationService.java#L212-L217) · [paymentAmount.js](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/frontend/src/components/payment/paymentAmount.js#L56-L87) · [payment-api.md](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/docs/sprint-3/payment-api.md#hủy-lần-thu) · [UtilityReadingService](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/backend/src/main/java/com/example/backend/billing/UtilityReadingService.java#L37-L72) · [VehicleService](https://github.com/chantrangcong0-boop/SE_Project/blob/e0a5145/backend/src/main/java/com/example/backend/apartment/VehicleService.java#L122-L141) · [Log API](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Test_Results/UR-loi-06-10-API.txt) · [Log giao diện](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Test_Results/UR-loi-06-10-giao-dien.txt)

| Lỗi nhóm đã ghi | Tái kiểm trên V2 |
|---|---|
| E-01 / CX-5-02 | **V1_RESOLVED_IN_V2 trong ca kiểm Enter.** Sửa phạm vi, gõ mã căn rồi nhấn Enter. Chromium xác nhận form chưa submit. Bấm Lưu mới cập nhật phạm vi. Ca này kiểm hành vi gây lỗi được nhóm mô tả. |
| E-07 / F-02 / CX-8-01 | **V1_RESOLVED_IN_V2 trong ca kiểm in.** Chạy frontend V2 đã build với phản hồi API giả lập biên nhận hủy. Menu in không đưa ra phiếu cũ. Ctrl+P, Cmd+P và nút In đều đọc lại trước khi in. |

Nguồn trạng thái cũ là báo cáo nhóm. Hai ca trên được tái kiểm trên V2. Ngày 27/12/2026, nhóm SE_02 phản hồi: đồng ý cả 10 lỗi. Với lỗi 09, nhóm đồng ý về hành vi nhưng xem là giới hạn đã ghi nhận ở CHANGELOG C-02. Nhóm dự định sửa ở bản cập nhật sau review.

## Checklist và minh chứng

Review Record dùng cột F–I cho bốn thành viên đầu theo thứ tự gốc. Bốn thành viên còn lại có số liệu riêng trong bảng đối chiếu, với hai cột của nhóm được phân biệt rõ với kết quả reviewer. Các dòng Sprint 3 và mục 16 nằm trong bảng đối chiếu vì mẫu RR không có hàng tương ứng.

[Thư mục minh chứng UR](https://drive.google.com/drive/folders/1Nwd8_iQmL2XB-7M5219F-Yoa0xtrg3lL)

<!-- Drive evidence -->

- [Kết quả chạy và tái kiểm](https://drive.google.com/file/d/19plkCAbkJtW7ZK6YcRvPAuCmfJ0HqkC4/view?usp=drivesdk)
- [Đối chiếu checklist đủ dòng](https://drive.google.com/file/d/15DhsNb_e0zPUhwB3uXH6DFMRAWcpSuzq/view?usp=drivesdk)
- [Căn cứ ba phát hiện](https://drive.google.com/file/d/15lIuc_Lh4D5GgAExWnInbpzlDfnosHAY/view?usp=drivesdk)
- [Xem trước](https://drive.google.com/file/d/1mewTH3d8oVo0O1291lTuR5UfZXOGVTfN/view?usp=drivesdk)
- [Phát hành](https://drive.google.com/file/d/1rcvl8Q_g2foZpoqD3rTTTcvuX85S9YU6/view?usp=drivesdk)
- [Từ chối thu vượt](https://drive.google.com/file/d/1_Th3ltSBpR9sMXf7_mM4V31JeqcgjMAZ/view?usp=drivesdk)
- [Biên nhận lần đầu](https://drive.google.com/file/d/182zyUIKGyCTXixMZfDZN3yrMIzxzUjz3/view?usp=drivesdk)
- [Biên bản kiểm tra bổ sung V2 và log tái hiện lỗi 04–05](https://drive.google.com/file/d/1OWSSUszIVcvGooLouIw0Y5W8O6I7s9nh/view?usp=drivesdk)
- [UR04-B03-04 · Trước khi bấm Kết thúc hôm nay (Đang hiệu lực)](https://drive.google.com/file/d/1ZuOw01l4Rgu11QSpnuemt-E7vb4BA8li/view?usp=drivesdk)
- [UR04-B03-04 · Sau khi bấm Kết thúc hôm nay (bị hiện Đã hủy, chưa có hiệu lực)](https://drive.google.com/file/d/1mXhHODQZBedKzn0pgYm5568P8LCP4vWf/view?usp=drivesdk)
- [UR03-B03-05 · Form Ghi nhận thu tiền thiếu ô Ghi chú](https://drive.google.com/file/d/1BSdq4iKNnAqMYtD91kquWLtM7T1zi85m/view?usp=drivesdk)
- [UR03-B03-05 · Chi tiết biên nhận hiển thị Ghi chú: Không có](https://drive.google.com/file/d/1XTfKu3OoqOUzCt4EXd_DSkeCq2eisU2c/view?usp=drivesdk)
- [Lỗi 06 · ảnh hoặc log](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-06-01-da-bo-chu-ho-van-bi-chan-chuyen-di.png)
- [Lỗi 07 · ảnh hoặc log](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Test_Results/UR-loi-06-10-API.txt)
- [Lỗi 08 · ảnh hoặc log](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-08-02-huy-roi-ghi-lai-bi-bao-da-thu.png)
- [Lỗi 09 · ảnh hoặc log](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-09-02-KeToan-de-108-khong-canh-bao.png)
- [Lỗi 10 · ảnh hoặc log](https://github.com/nckhnguyen-oss/Review_202416598/blob/main/WORKSPACE/drive-ready/UR_SE_02/Screenshots/UR-10-01-bien-so-khac-bi-bao-trung.png)

Minh chứng của lỗi 06–10 đặt trên GitHub vì chưa tải lên thư mục Drive.
