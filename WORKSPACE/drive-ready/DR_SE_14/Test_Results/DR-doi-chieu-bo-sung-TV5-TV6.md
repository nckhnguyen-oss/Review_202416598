# SE_14 — Đối chiếu bổ sung đóng góp TV5 và TV6

Mốc bàn giao V2 là `f7e18da00e584b84fbe18edd2d4c4b067abf1ccc`. Đối chiếu bảng khai báo Sprint 3 với `git show`, `git diff-tree`, `git merge-base --is-ancestor <commit> f7e18da` và metadata PR công khai.

| Vai trò trong checklist | Minh chứng | Kết quả |
|---|---|---|
| TV5 · Kiểm thử và hồ sơ đối soát | PR #2, merge `9e4aa97`, và commit `f14e790` đổi `backend/src/app.module.ts`. Commit `1fcf8f7` có tài liệu kiểm CSV/RBAC và ca biên, `32e772f` có log kiểm cơ sở dữ liệu. | PR #2 và `f14e790` thuộc lịch sử V2. Hai commit QA nêu trên có trong kho nhưng nằm ngoài tổ tiên V2. Bằng chứng xác nhận công việc QA trên nhánh riêng. Commit AppModule chỉ chứng minh tích hợp module; chưa đủ căn cứ xác nhận TV5 là tác giả tính năng UC-22 trong V2. |
| TV6 · Phân bổ và giữ hàng | PR #10, merge `550fe91`. `1706645` sửa kiểm tra biên giữ hàng một kho, `a1b51fd` bổ sung ca UC-16/24/25, `59c5393` cập nhật đặc tả. | Cả bốn commit là tổ tiên V2. Ba hiện vật kiểm chứng phù hợp phạm vi khai báo Sprint 3. Phiên bản Sprint 2 từng có chia hàng nhiều kho, nên không dùng commit Sprint 2 làm bằng chứng cho quy tắc một kho. |

GitHub ghi PR #2 do `ltasa123` mở và merge. PR #10 do `phantrungkienpe-png` mở, `naclnacloh2o-blip` merge. Endpoint review của hai PR đều trả danh sách rỗng. Ghi nhận tác giả PR, người merge và người tạo commit theo từng nguồn.

[Khai báo Sprint 3](https://github.com/naclnacloh2o-blip/fulfillops/blob/f7e18da/docs/sprint-3/phan-cong-va-doi-chieu-commit.md) · [PR #2](https://github.com/naclnacloh2o-blip/fulfillops/pull/2) · [PR #10](https://github.com/naclnacloh2o-blip/fulfillops/pull/10) · [Commit QA của TV5](https://github.com/naclnacloh2o-blip/fulfillops/commit/1fcf8f7bba4da31e5f6d02e397bfcfd287222de1)
