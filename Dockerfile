# Giai đoạn 1: Build ứng dụng React bằng Node.js
FROM node:18-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# Giai đoạn 2: Phục vụ file tĩnh và chuyển tiếp API bằng Nginx
FROM nginx:alpine

# Sao chép file cấu hình Nginx tự chọn
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Xóa các file mặc định trong Nginx html
RUN rm -rf /usr/share/nginx/html/*

# Sao chép các file đã build từ giai đoạn 1 sang Nginx
COPY --from=builder /usr/src/app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
