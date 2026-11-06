# Kiểm thử end-to-end (Playwright)

Các test này chạy trình duyệt Chromium trên giao diện thật, nối tới backend thật. Chúng chỉ đọc dữ liệu: ngoài đăng nhập và đăng xuất, test không tạo, sửa hay duyệt gì.

## Chuẩn bị

1. Backend chạy ở `http://127.0.0.1:3000` (repo `Vehicle_Tracking_BE`, `scripts/start-all.ps1`). Muốn dùng địa chỉ khác thì đặt `VITE_BACKEND_URL`.
2. Cài trình duyệt cho Playwright (một lần): `npx playwright install chromium`.
3. Một tài khoản để test. Nên dùng tài khoản riêng, vai trò admin để chạy được cả phần Nhật ký và Dung lượng. Truyền tài khoản qua biến môi trường, không ghi vào file:

```powershell
$env:E2E_EMAIL = 'e2e@example.test'
$env:E2E_PASSWORD = '...'
npm run e2e
```

Không đặt hai biến này thì mọi test đều được bỏ qua (skip), nên `npm run e2e` vẫn chạy được trên máy không có backend.

## Chạy

- `npm run e2e`: tự bật dev server của thư mục này ở cổng 5175 (dùng lại nếu đang chạy), rồi chạy test.
- `E2E_BASE_URL=http://localhost:5173`: dùng một server có sẵn thay vì tự bật.
- `npm run e2e:report`: mở báo cáo HTML. Test lỗi có kèm ảnh chụp và trace.

## Nội dung

| File | Kiểm tra |
|---|---|
| `auth.setup.js` | Đăng nhập một lần, lưu phiên cho các test khác. |
| `navigation.spec.js` | 5 mục menu mở đúng trang và không có lỗi; màn hình điện thoại 390 px không bị cuộn ngang; link cũ vẫn chuyển đúng trang. |
| `auth.spec.js` | Sai mật khẩu thì báo lỗi. Link ảnh dùng `asset_token` ký ngắn hạn, không chứa bearer token; đăng xuất thì link đó trả 401. |
| `features.spec.js` | Kết quả hiện ảnh crop; Duyệt nhanh; Hành trình của một biển có thật; danh sách camera; Nhật ký và Dung lượng (admin). |

Mỗi test thất bại nếu trang có lỗi JavaScript, lỗi console, lỗi HTTP từ API (trừ 404 của keyframe đã hết hạn lưu), hoặc có URL nào chứa `?token=`.

Test được chạy lần lượt với một worker, vì tất cả dùng chung một backend và một tài khoản.
