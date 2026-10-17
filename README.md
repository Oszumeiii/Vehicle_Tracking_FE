# Vehicle Tracking System - Frontend

Dự án Frontend cho Hệ thống Giám sát & Theo dõi Phương tiện (Vehicle Tracking System).

## 🚀 Công nghệ sử dụng
- **React 19**
- **Vite**
- **JavaScript (ES Modules)**

## 📦 Cài đặt & Chạy ứng dụng

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Khởi chạy môi trường phát triển (Development)
```bash
npm run dev
```

### 3. Build cho môi trường Production
```bash
npm run build
```

### 4. Xem trước bản build (Preview)
```bash
npm run preview
```

## Kết nối backend (Vehicle_Tracking_BE)

FE gọi API v2 của backend NestJS ở thư mục `../Vehicle_Tracking_BE`. Khi chạy `npm run dev`, Vite proxy mọi request `/api` sang `http://127.0.0.1:3000` nên không cần cấu hình CORS. Đổi địa chỉ backend bằng `.env.local`:

```env
VITE_BACKEND_URL=http://127.0.0.1:3000
```

Bản build chạy khác origin thì đặt `VITE_API_BASE_URL=http://<backend>` và thêm origin của FE vào `CORS_ORIGINS` của backend.

Luồng "Trích xuất frame" (`src/api/extractFrames.js`):

1. `POST /api/v2/auth/login`: đăng nhập, token lưu trong `sessionStorage`.
2. `GET /api/v2/pipelines`: chọn pipeline nhận diện video đang `ready`.
3. `POST /api/v2/media`: upload video (field `file`, MP4/MOV/AVI).
4. `POST /api/v2/recognition-jobs`, rồi poll `GET /api/v2/recognition-jobs/{id}` mỗi 2 giây.
5. `GET /api/v2/recognition-jobs/{id}/results`: lọc track có biển số trùng hoặc lệch 1 ký tự.
6. `GET /api/v2/recognition-results/{id}` và `GET /api/v2/detections/{id}/artifacts/frame`: tải keyframe kèm token, vẽ khung biển số từ `bbox`.

Tìm lại không cần xử lý lại (tab **Video đã xử lý**). Kết quả mọi job đã xong nằm trong PostgreSQL:

- Một video: `GET /api/v2/recognition-jobs?status=succeeded` + `GET /api/v2/media` để liệt kê, rồi `GET /api/v2/recognition-jobs/{id}/results`; khớp chính xác hoặc lệch 1 ký tự.
- Tất cả video: `GET /api/v2/recognition-results?plate=...`, khớp chính xác trên lượt xử lý mới nhất của mỗi video.
- Chọn lại một file đã xử lý (trùng tên và dung lượng) ở tab **Video mới** sẽ hiện gợi ý dùng kết quả đã lưu.

Tài khoản do quản trị viên tạo ở backend (`npm run admin:create`, `POST /api/v2/users`).
