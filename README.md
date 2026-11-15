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

Bản build chạy khác origin thì đặt `VITE_API_URL=http://<backend>/api/v2` và thêm origin của FE vào `CORS_ORIGINS` của backend.

Đưa FE lên Vercel (backend vẫn chạy ở máy khác): `vercel.json` đã khai báo build Vite và trả `index.html` cho mọi đường dẫn của SPA. Trong project Vercel đặt biến môi trường `VITE_API_URL=https://<tên miền backend>/api/v2` (biến này ghi đè `.env`), rồi thêm `https://<project>.vercel.app` vào `CORS_ORIGINS` của backend và khởi động lại API. Trình duyệt gọi thẳng backend, nên upload, SSE và video không đi qua Vercel.

```bash
npx vercel link
npx vercel env add VITE_API_URL production
npx vercel deploy --prod
```

Sau lần đầu, GitHub Actions tự deploy: job `Deploy to Vercel` trong `.github/workflows/ci.yml` chạy khi nhánh `main` có commit mới và các bước kiểm tra đã đạt. Job cần secret `VERCEL_TOKEN` của repo (token tạo ở Vercel, Account Settings → Tokens); chưa có secret thì job bỏ qua việc deploy. Đổi project Vercel thì sửa `VERCEL_ORG_ID` và `VERCEL_PROJECT_ID` trong workflow theo `.vercel/project.json`.

Mở dev server ra Internet qua tunnel (Tailscale Funnel, Cloudflare Tunnel): Vite chặn tên miền lạ, nên khai báo tên miền đó trong `.env.local`, cách nhau bằng dấu phẩy, dấu chấm đầu cho cả tên miền con. Backend nên đặt `PLATE_TRUST_PROXY=loopback` để thấy IP thật của người dùng.

```env
VITE_ALLOWED_HOSTS=.ts.net
```

## Màn hình

| Menu | Đường dẫn | Nội dung |
|---|---|---|
| Tra cứu video | `/search` | Tải video lên hoặc chọn video đã có, tìm biển số, phát lại từng lượt xe, duyệt |
| Camera live | `/live?camera=<id>` | Danh sách camera, trình phát, biển số mới, lịch sử, bản ghi, quá trình xử lý, cài đặt camera, danh sách theo dõi |
| Kết quả | `/results` | Mọi kết quả, lọc theo biển / trạng thái duyệt / nguồn (lưu trên URL), xem "Từng lượt đọc" hoặc "Gộp theo lượt xe", duyệt |
| Hành trình | `/journey?plate=…` | Các lượt của một biển theo thời gian và trên bản đồ |
| Quản lý | `/manage/…` | Gán nhãn, Video & tác vụ, Tài khoản\*, Nhật ký\*, Cài đặt (\* chỉ quản trị viên) |

Đường dẫn cũ `/vehicles`, `/evaluation`, `/settings` tự chuyển sang trang mới. Phím tắt: `/` tới ô tìm biển số; ở Tra cứu video `Space` phát/dừng, `←`/`→` tua 5 giây, `N` sang lượt xe kế tiếp.

Giao diện dùng một bộ component chung trong `src/ui/` (nút, ô nhập, bảng, modal, drawer, menu…) và một thang màu: xám (slate) + một màu nhấn xanh; đỏ / vàng / xanh lá chỉ để báo trạng thái. Ngày giờ, số, dung lượng đều định dạng qua `src/lib/format.js`.

Luồng tra cứu video (`src/features/video-search/useVideoSearch.js`):

1. `POST /api/v2/auth/login`: đăng nhập, token lưu trong `sessionStorage`.
2. `GET /api/v2/pipelines`: chọn pipeline nhận diện video đang `ready`.
3. `POST /api/v2/media`: upload video (field `file`, MP4/MOV/AVI).
4. `POST /api/v2/recognition-jobs`, rồi poll `GET /api/v2/recognition-jobs/{id}` mỗi 2 giây.
5. `GET /api/v2/recognition-jobs/{id}/results`: lọc track có biển số trùng hoặc lệch 1 ký tự.
6. `GET /api/v2/recognition-results/{id}` và `GET /api/v2/detections/{id}/artifacts/frame`: tải keyframe kèm token, vẽ khung biển số từ `bbox`.

Tìm lại không cần xử lý lại: ô biển số ở Tra cứu video tìm trong mọi video đã phân tích trước. Kết quả mọi job đã xong nằm trong PostgreSQL:

- Một video: `GET /api/v2/recognition-jobs?status=succeeded` + `GET /api/v2/media` để liệt kê, rồi `GET /api/v2/recognition-jobs/{id}/results`; khớp chính xác hoặc lệch 1 ký tự.
- Tất cả video: `GET /api/v2/recognition-results?plate=...`, khớp chính xác trên lượt xử lý mới nhất của mỗi video.

Tài khoản do quản trị viên tạo ở backend (`npm run admin:create`, `POST /api/v2/users`).

## Camera live (YouTube Live)

Tab **Camera live** dùng các API live của backend (giai đoạn 3–5a, cần backend có migration `0004`–`0006` và worker đang chạy):

- Thêm camera bằng tên và URL YouTube Live; danh sách camera hiện trạng thái phiên và chế độ 24/7.
- **Camera demo** (chỉ admin): chọn một video trong `data/demo-videos/` của backend ở ô nguồn camera. Video được phát lại theo vòng lặp như một luồng thật, nên demo không cần mạng. Vì không có trình phát YouTube, khung hình mới nhất có biển số được hiện và làm mới mỗi 3 giây. Kịch bản demo nằm trong `docs/DEMO.md` của backend.
- Trình phát YouTube nhúng (`embed_url`) đặt cạnh số liệu real-time: track, frame đọc/bỏ, độ trễ xử lý, độ trễ nguồn, track đang mở.
- **Bật phiên / Dừng phiên**, công tắc **Chạy 24/7** (worker tự bật lại phiên; dừng thủ công sẽ tắt 24/7).
- **Biển số real-time:** mỗi track vừa đọc hiện ngay qua SSE, kèm crop, giờ chụp và mức tin cậy; bấm vào để xem các keyframe còn lưu với khung biển số. Biển nhập ở ô **Tìm biển số** (khớp hoặc lệch 1 ký tự) và biển có cảnh báo được tô nổi.
- **Lịch sử:** kết quả đã lưu của camera, gộp theo lượt xuất hiện (`group_by=sighting`), lọc theo biển đang tìm.
- **Vùng loại trừ:** kéo chuột trên khung hình mới nhất của camera để khoanh biển tên đường hoặc bảng cố định; áp dụng từ phiên kế tiếp.
- **Watchlist:** thêm hoặc bỏ biển theo dõi; khi camera đọc được biển đó sẽ hiện cảnh báo (có tùy chọn âm báo).
- **Phát video upload như livestream:** ở thư viện media (trang Tra cứu video) hoặc mục "Video upload" của trang Truy vết hành trình, bấm **Phát như livestream**: hệ thống tạo camera nguồn "Video đã upload", bật phiên và mở trang Camera live; video phát theo tốc độ thật qua đúng pipeline live (biển số real-time, Quá trình xử lý, watchlist). Mặc định phát một lần, công tắc **Lặp lại** để phát vòng. Form thêm camera cũng có nhóm nguồn "Video đã upload". Xử lý video theo lô vẫn như cũ.
- **Vị trí:** bấm lên bản đồ (hoặc nhập tọa độ) để đặt vị trí, tên địa điểm và hướng quay của camera. Form thêm camera cũng có nút **Chọn vị trí**.

## Truy vết hành trình

Trang **Truy vết hành trình** (`/journey?plate=…&fuzzy=1&range=7d`, cần backend có migration `0013`) gọi `GET /api/v2/plates/{plate}/journey`:

- Bên trái là dòng thời gian các lượt xe đi qua từng camera: giờ, địa điểm, số lần đọc, ảnh crop. Giữa hai lượt có thời gian, khoảng cách, tốc độ, kèm nhãn đỏ khi chặng vô lý (quá nhanh hoặc hai camera thấy cùng lúc). Bấm một lượt để mở bằng chứng.
- Bên phải là bản đồ: camera xe đã đi qua được đánh số theo thứ tự, nối bằng đường đi; các camera khác hiện màu xám.
- Nguồn gồm camera live và **video upload đã khai thời điểm quay** (mục "Video upload" ở cuối trang: nhập giờ của khung hình đầu tiên theo giờ Brasília hoặc múi khác, và vị trí quay; có thể lấy vị trí của một camera). Giờ hiển thị mặc định theo giờ Brasília vì camera và mô hình đều dùng cho biển số Brazil (bản đồ mở ở Balneário Camboriú).
- Bật **Gần đúng** để theo được cả biển bị đọc sai 1–2 ký tự dễ nhầm, và biển cũ ↔ Mercosul của cùng xe (`ABC1234` ~ `ABC1C34`). Trang **Kết quả** cũng có lựa chọn Chứa / Chính xác / Gần đúng và nút **Xem hành trình** trong chi tiết mỗi kết quả.
- Bản đồ dùng Leaflet, được tải lười thành chunk riêng. Tile mặc định lấy từ `tile.openstreetmap.de` (không cần khóa; một số mạng chặn `tile.openstreetmap.org`). Đổi bằng `VITE_MAP_TILE_URL` và `VITE_MAP_ATTRIBUTION`.

**Nhật ký truy cập** (Cài đặt, chỉ admin): xem ai đăng nhập, tra cứu biển nào, xem hành trình nào, duyệt, xuất hay xóa dữ liệu; lọc theo hành động và ngày (`GET /api/v2/audit-logs`).

Stream sự kiện được đọc bằng `fetch` (vì `EventSource` không gửi được header Bearer) và tự nối lại bằng `Last-Event-ID`. Vite dev proxy chuyển SSE bình thường; khi triển khai sau reverse proxy cần tắt buffer cho `/api/v2/live-events/stream`.

## Gán nhãn độc lập

Mục **Quản lý → Gán nhãn** dùng để hiệu chỉnh ngưỡng tin cậy của camera live (cần backend có migration `0008_evaluation`):

- **Admin** tạo bộ mẫu từ một camera, chọn số mẫu mỗi khoảng confidence; backend lấy mẫu phân tầng.
- **Người gán nhãn** xem 5 crop và một keyframe của từng track, gõ biển đọc được (Enter để lưu), hoặc chọn *Không đọc được*, *Bỏ qua*, *Quay lại*. Biển máy đọc, confidence và review đều được ẩn để nhãn thật sự độc lập.
- **Báo cáo ngưỡng** (admin): precision và coverage theo từng ngưỡng (biểu đồ và bảng), ngưỡng đề xuất theo precision mục tiêu, độ đồng thuận giữa người gán và độ chính xác theo khoảng confidence. Chỉ mẫu được mọi người gán đồng ý mới được tính.

## FinalV1 integration

The FinalV1 interface includes the existing Camera live and labeling workspaces. Desktop navigation and the mobile navigation selector expose both workspaces. All API clients, live events and media previews use the same authenticated session. Remembered sessions use local storage; other sessions use session storage. Expired sessions are cleared consistently.

`VITE_API_URL` defaults to `/api/v2`. During development, `VITE_BACKEND_URL` configures the Vite proxy (default `http://127.0.0.1:3000`). For a separate production API origin, set `VITE_API_URL` to the full API v2 URL and configure backend CORS.

Run `npm test` for session/authentication regression tests, `npm run lint` for static checks, and `npm run build` for the production bundle. `npm run e2e` runs the Playwright end-to-end tests in a real browser against a running backend (account in `E2E_EMAIL` / `E2E_PASSWORD`; see `e2e/README.md`). Live inference requires the backend worker and its model/source dependencies.
