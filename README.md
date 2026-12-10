# Rao Vặt 24H — Web Frontend

Ứng dụng web rao vặt trực tuyến xây dựng bằng **React + Vite**, kết hợp **Firebase** (Authentication, Firestore) và **Cloudinary** (lưu trữ, nén ảnh), kết nối với backend API qua Axios.

## Tính năng chính

- **Tài khoản & Xác thực:** Đăng ký, đăng nhập (Email/Mật khẩu, Google), xác minh email, quên mật khẩu, thiết lập hồ sơ cá nhân, đổi mật khẩu và lịch sử đăng nhập.
- **Tin đăng:** Tạo tin, lưu nháp, chỉnh sửa tin (có quy trình chờ duyệt sửa đổi), đẩy tin, xem chi tiết sản phẩm, bình luận và lưu tin đã thích.
- **Tìm kiếm & Bộ lọc:** Lọc theo danh mục, địa điểm (Tỉnh/Thành phố) và từ khóa.
- **Nhắn tin & Hỗ trợ:** Chat realtime giữa người mua và người bán, kèm bong bóng Chatbot hỗ trợ.
- **Thanh toán & Gói VIP:** Nâng cấp tài khoản VIP, đẩy tin qua phiên thanh toán QR.
- **Trang Quản trị (Admin):** Dashboard thống kê, quản lý người dùng (cấm/mở khóa), kiểm duyệt tin đăng & bản chỉnh sửa, quản lý danh mục, doanh thu, thống kê tìm kiếm và nhật ký kiểm duyệt.

## Công nghệ sử dụng

- **Frontend:** React 19, Vite, React Router DOM
- **UI & Biểu đồ:** Material UI, Tailwind CSS, HeroUI, Framer Motion, Chart.js (`react-chartjs-2`), Lottie
- **Dịch vụ & Tiện ích:** Firebase (`firebase`), Cloudinary, Axios, `browser-image-compression`, `yet-another-react-lightbox`, `qrcode.react`

## Hướng dẫn cài đặt

### 1. Yêu cầu hệ thống
- **Node.js** phiên bản 18 trở lên (khuyên dùng LTS)
- **npm** đi kèm Node.js
- Tài khoản **Firebase** và **Cloudinary**

### 2. Cài đặt dependencies
```bash
git clone https://github.com/duy139/raovat24h-frontend.git
cd raovat24h-frontend
npm install
```

### 3. Cấu hình biến môi trường
Sao chép file mẫu `.env.example` thành `.env.local`:
```bash
cp .env.example .env.local
```
Mở `.env.local` và điền đầy đủ các khóa từ Firebase Console và Cloudinary Dashboard:
- `VITE_API_KEY`, `VITE_AUTH_DOMAIN`, `VITE_PROJECT_ID`, `VITE_STORAGE_BUCKET`, `VITE_MESSAGING_SENDER_ID`, `VITE_APP_ID`
- `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`

*(Tùy chọn)* Nếu sử dụng script/dịch vụ cần Firebase Admin SDK, sao chép `serviceAccountKey.example.json` thành `serviceAccountKey.json` và điền thông tin từ **Firebase Console > Project Settings > Service accounts**:
```bash
cp serviceAccountKey.example.json serviceAccountKey.json
```
> **Lưu ý:** Không commit `.env.local` và `serviceAccountKey.json` lên GitHub (cả hai đã được cấu hình trong `.gitignore`).

### 4. Cấu hình Firestore Rules & Indexes (Tùy chọn)
Nếu bạn tự tạo Firebase project mới để chạy thử, hãy copy nội dung từ `firestore.rules` và tạo các composite index theo `firestore.indexes.json` (hoặc deploy bằng Firebase CLI):
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 5. Chạy ứng dụng (Development)
```bash
npm run dev
```
Mặc định ở chế độ dev, các request `/api` sẽ được proxy tới backend tại `http://localhost:5001` (cấu hình trong `vite.config.js`).

### 6. Các lệnh khác
- **Build production:**
  ```bash
  npm run build
  ```
- **Xem trước bản build:**
  ```bash
  npm run preview
  ```
- **Kiểm tra lint:**
  ```bash
  npm run lint
  ```

## Chạy bằng Docker (Tùy chọn)
Dự án có sẵn `Dockerfile` và `nginx.conf` để build static files và phục vụ qua Nginx:
```bash
docker build -t raovat-web .
docker run -p 80:80 raovat-web
```
