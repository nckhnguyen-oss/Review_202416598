# Tổng kết thẩm định SE_02 và SE_14 · 27/12/2026

SE_02 V2 `e0a5145963ce8bc26a521d2d77ab28cf4edae268` · SE_14 V2 `f7e18da00e584b84fbe18edd2d4c4b067abf1ccc`

## 1. Thẩm định 10 lỗi cũ

| Lỗi | Kiểm tra lần này | Đánh giá |
|---|---|---|
| UR01-A04-01 | Đối chiếu lại tài liệu | Đúng nhưng yếu. Nhóm có thể nói Sprint 2 là hồ sơ lịch sử. Đổi thành không chọn bảo vệ. |
| UR01-A03-02 | Đối chiếu lại tài liệu và code | Đúng nhưng yếu, chỉ là cách diễn đạt. |
| UR01-A04-03 | Đối chiếu lại tài liệu | Đúng, ảnh hưởng nhỏ. |
| UR04-B03-04 | Chạy lại, tái hiện | Chắc. Dễ làm tay. Giữ chọn bảo vệ. |
| UR03-B03-05 | Chạy lại API, đọc form | Chắc, mức nhẹ. |
| DR03-01-01 | Không chạy lại DR-T01, đọc lại đặc tả | **Rủi ro cao.** UC-24 bước 2 và TC-057 cho phép tạo lô bù khi lô khác đang giao. Bỏ chọn bảo vệ. |
| DR03-01-02 | Chạy lại, tái hiện | Chắc, trái AC-21.1 và AC-21.2. |
| DR03-01-03 | Chạy lại, tái hiện | Chắc, trái AC-07.4. |
| DR03-01-04 | Chạy lại, tái hiện | Đúng, chỉ là giao diện; máy chủ vẫn chặn. |
| DR03-01-05 | Chạy lại, tái hiện | Đúng, thiếu chức năng ở giao diện. |

## 2. Mười lỗi mới

| Lỗi | Nội dung | Mức chắc |
|---|---|---|
| UR04-B03-06 | Bấm nhầm Đặt chủ hộ rồi bỏ, không ghi được ngày chuyển đi thật | Cao, làm tay được |
| UR04-B02-07 | Sửa ngày đến và khai báo tạm vắng cùng lúc lưu dữ liệu trái quy tắc, 16/40 cặp chạy tự nhiên | Cao, cần script |
| UR05-B01-08 | Mất phản hồi, hủy lần thu, ghi lại bị báo đã thu | Cao, trái câu chữ payment-api.md, cần script |
| UR04-B02-09 | Hai người sửa chỉ số, bản cũ đè bản đúng, hóa đơn sai 216.000 đ | Trung bình, nhóm đã nhắc trong CHANGELOG |
| UR04-B02-10 | Biển 29H1-2345 và 29H-123.45 bị coi là trùng | Trung bình, khớp câu chữ SRS |
| DR03-01-06 | L3, đã sửa. Đơn quá hạn không lập được vận đơn, giao bù muộn cũng kẹt | Cao, làm tay được |
| DR03-01-07 | L3, đã sửa. Bàn giao hoặc nhận hoàn cùng lúc sửa tồn trả lỗi 500 | Cao, cần script |
| DR03-01-08 | L2. Lô bù đã sẵn sàng vẫn báo ngoại lệ, trái BR-039 | Cao |
| DR03-01-09 | L2. Xác nhận đơn từ màn hình cũ, chốt 200 cái thay vì 2 | Trung bình, AC-14.2 không nói rõ phiên bản |
| DR03-01-10 | L2. Tiến độ cộng lặp: đặt 6, bàn giao 10 | Trung bình, có thể cãi là số cộng dồn |

## 3. Giới hạn

- **SE_02:** Maven Central bị chặn ở môi trường kiểm tra. Lỗi 06–10 chạy ở mức service, chi tiết trong `WORKSPACE/ur-service-harness/README.md`. Nên chạy `WORKSPACE/run-ur-deep.ps1` trên máy có Docker trước buổi bảo vệ; tệp này chưa từng được chạy.
- **SE_14:** chạy ứng dụng thật. Migration áp bằng psql từ tệp SQL của nhóm.
- **Minh chứng mới** nằm trên GitHub, chưa tải lên Drive.
- Mã nguồn trong `WORKSPACE/SE_02` và `WORKSPACE/SE_14` không bị sửa.
- Phản hồi ngày 27/12/2026: SE_02 đồng ý 10/10, lỗi 09 được xem là giới hạn đã ghi nhận. SE_14 đồng ý 9/10, không đồng ý DR03-01-01.

## 4. Chuẩn bị bảo vệ

Lỗi được chọn bảo vệ: UR04-B03-04, UR04-B03-06, UR05-B01-08 và DR03-01-06. Mẫu Review Record ghi dùng AI khi giảng viên kiểm tra thì được 0 điểm quá trình, nên cần tự làm lại từng bước trước buổi bảo vệ.

- **UR04-B03-06 (dưới 1 phút):** BQL → căn hộ → cư dân đến từ tháng trước → Đặt chủ hộ → Bỏ chủ hộ → Chuyển đi với ngày hôm qua → bị từ chối.
- **UR05-B01-08:** mở `UR-08-01` đến `UR-08-03` theo thứ tự, chỉ vào câu “Ghi lại dùng clientRequestId mới” trong payment-api.md.
- **DR03-01-06 (dưới 3 phút):** tạo đơn có hạn giao sau vài phút, xác nhận, soạn xong, đợi quá hạn, lập vận đơn với hạn ngày mai → 409. Mở bản vá, chỉ điều kiện `orderDeadline > new Date()`.

## 5. Chạy lại

```bash
SE02_SRC=<clone V2 có frontend/dist> WORKSPACE/run-ur-service.sh 14101 node WORKSPACE/ur-deep-checks.mjs
DEEP_SRC=<bản build V2> WORKSPACE/run-dr-deep.sh <bản build V2> 13101 15101 node WORKSPACE/dr-deep-checks.cjs
```
