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

## API trích xuất frame

Đặt URL API trong `.env.local` tại thư mục gốc. Mặc định frontend gọi `/api/extract-frames`.

```env
VITE_EXTRACT_FRAMES_URL=http://localhost:8000/api/extract-frames
```

Frontend gửi `POST multipart/form-data` với field `video` (tệp video) và `licensePlate` (biển số). API trả về mảng frame hoặc object chứa `frames`, `data.frames`, hay `results`. Mỗi frame có thể dùng URL trong `imageUrl`, `frameUrl`, `image`, `url`, hoặc `src`; `timestamp` và `confidence` là tùy chọn.

```json
{
	"frames": [
		{ "id": "frame-001", "imageUrl": "https://example.com/frame-001.jpg", "timestamp": "00:00:02.400", "confidence": 0.98 }
	]
}
```

Khởi động lại Vite sau khi đổi biến môi trường. Backend khác origin cần cho phép CORS từ origin của frontend.

## 🔌 API trích xuất frame

Frontend gửi `POST` dạng `multipart/form-data` tới endpoint cấu hình bởi `VITE_EXTRACT_FRAMES_URL` (mặc định `/api/extract-frames`), với hai field:

- `video`: tệp video được tải lên.
- `licensePlate`: biển số xe cần tìm.

Tạo `.env.local` ở thư mục gốc để trỏ tới backend:

```env
VITE_EXTRACT_FRAMES_URL=http://localhost:8000/api/extract-frames
```

API cần trả JSON là mảng frame hoặc object chứa `frames` (cũng hỗ trợ `data.frames` và `results`). Mỗi frame có thể dùng `imageUrl`, `frameUrl`, `url`, `src`, hoặc chuỗi URL trực tiếp; `timestamp` và `confidence` là tùy chọn.

```json
{
	"frames": [
		{ "id": "frame-001", "imageUrl": "https://example.com/frame-001.jpg", "timestamp": "00:00:02.400", "confidence": 0.98 }
	]
}
```

Khởi động lại Vite sau khi đổi biến môi trường. Nếu backend khác origin, backend cần cho phép CORS từ origin của frontend.
