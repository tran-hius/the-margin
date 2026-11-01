# Hướng Dẫn Triển Khai (Deployment) Lên VPS - Vibe Blog

Tài liệu này hướng dẫn chi tiết từng bước triển khai hệ thống **Vibe Blog Full-Stack** (Frontend React/Vite + Backend Node.js/Express/TypeScript + MySQL 8 + Redis 7 + Nginx Reverse Proxy) lên máy chủ VPS (Ubuntu/Debian) bằng Docker Compose.

---

## 1. Kiến Trúc Triển Khai Trên VPS (Production)

Khi chạy với cấu hình Production (`docker-compose.yml` + `docker-compose.prod.yml`):

```text
Internet (Port 80 / 443)
        │
        ▼
┌───────────────────────────────────────────┐
│  vibe_blog_reverse_proxy (Nginx 1.27)     │
├─────────────────────┬─────────────────────┤
│  / (Static UI)      │  /api/v1/* & /health│
│        │            │          │          │
│        ▼            │          ▼          │
│  frontend:8080      │    backend:3000     │
└─────────────────────┴──────────┬──────────┘
                                 │
                   ┌─────────────┴─────────────┐
                   ▼                           ▼
             mysql:3306                  redis:6379
        (Volume: mysql_data)        (Volume: redis_data)
```

- **Bảo mật mạng (Network Isolation)**: Các cổng `3306` (MySQL), `6379` (Redis), `3000` (Backend), `8080` (Frontend) được ẩn hoàn toàn khỏi Internet (`ports: !override []`), chỉ giao tiếp trong mạng nội bộ `vibe_blog_net`.
- **Cổng mở duy nhất**: Chỉ `nginx-proxy` lắng nghe cổng `80` (HTTP) và `443` (HTTPS).

---

## 2. Yêu Cầu Hệ Thống VPS

- **Hệ điều hành**: Ubuntu 22.04 LTS / 24.04 LTS hoặc Debian 12.
- **Cấu hình tối thiểu**: 1 vCPU, 2 GB RAM, 20 GB SSD.
- **Tên miền (Domain)**: Đã trỏ `A Record` về địa chỉ IP Public của VPS.

---

## 3. Các Bước Cài Đặt Trên VPS

### Bước 1: Kết nối SSH và cài đặt Docker + Firewall

```bash
# 1. Cập nhật gói hệ thống
sudo apt update && sudo apt upgrade -y

# 2. Cài đặt Docker Engine & Docker Compose Plugin chính thức
curl -fsSL https://get.docker.com | sudo sh

# 3. Cấp quyền chạy Docker cho user hiện tại
sudo usermod -aG docker $USER
newgrp docker

# 4. Kiểm tra phiên bản Docker
docker --version
docker compose version

# 5. Thiết lập tường lửa UFW (chỉ mở SSH, HTTP, HTTPS)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
sudo ufw status
```

---

### Bước 2: Đưa mã nguồn lên VPS

Tạo thư mục lưu trữ dự án tại `/opt/vibe-blog`:

```bash
sudo mkdir -p /opt/vibe-blog
sudo chown -R $USER:$USER /opt/vibe-blog
cd /opt/vibe-blog

# Clone từ GitHub Repository của bạn:
git clone <URL_GITHUB_REPO_CỦA_BẠN> .
```

> **Mẹo**: Nếu bạn đẩy code từ máy tính cá nhân lên VPS mà chưa qua GitHub, có thể dùng `scp` hoặc `rsync`:
> ```bash
> scp -r C:\Users\Admin\orca\workspaces\vibe-blog\* root@<IP_VPS>:/opt/vibe-blog/
> ```

---

### Bước 3: Cấu hình biến môi trường (`.env`) tại thư mục gốc

```bash
cd /opt/vibe-blog
cp .env.example .env
nano .env
```

Cập nhật nội dung `.env` với thông tin thực tế của bạn:

```dotenv
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://yourdomain.com

# MySQL
DB_USER=vibe_blog
DB_PASSWORD=Thay_Bang_Mat_Khau_DB_Manh_2026!
DB_NAME=vibe_blog
DB_ROOT_PASSWORD=Thay_Bang_Mat_Khau_Root_DB_Manh_2026!

# Redis (Bắt buộc có mật khẩu khi chạy docker-compose.prod.yml)
REDIS_PASSWORD=Thay_Bang_Mat_Khau_Redis_Manh_2026!

# JWT Secrets (tối thiểu 32 ký tự ngẫu nhiên)
JWT_ACCESS_SECRET=Chuoi_Bi_Mat_Access_Token_Dai_Hon_32_Ky_Tu_Ngau_Nhien_999
JWT_REFRESH_SECRET=Chuoi_Bi_Mat_Refresh_Token_Dai_Hon_32_Ky_Tu_Ngau_Nhien_888

# Tài khoản Admin duy nhất (tự động tạo khi khởi chạy lần đầu)
ADMIN_EMAIL=tranhieudz2024@gmail.com
ADMIN_PASSWORD=Mat_Khau_Admin_Manh_2026!

# Cloudinary (Lưu trữ hình ảnh bên thứ 3)
CLOUDINARY_CLOUD_NAME=digfoub3d
CLOUDINARY_API_KEY=478413142476699
CLOUDINARY_API_SECRET=1esxZSsoE4pHUCbeibssWT1Mkyk
```

> **Lưu ý quan trọng về `NODE_ENV` và Cookie**:
> Khi `NODE_ENV=production`, cookie phiên đăng nhập (`vibe_refresh_token`) sẽ bật cờ `Secure=true` (yêu cầu truy cập qua `https://`). Nếu bạn chỉ chạy thử nghiệm qua địa chỉ IP (`http://<IP_VPS>`) chưa có HTTPS, hãy đặt `NODE_ENV=development` trong `.env`.

---

### Bước 4: Thiết lập chứng chỉ SSL / HTTPS

Tạo thư mục chứa chứng chỉ SSL:

```bash
mkdir -p /opt/vibe-blog/nginx/certs
```

#### Cách A: Sử dụng Cloudflare SSL (Khuyên dùng - Nhanh & Bảo mật)
1. Trỏ DNS tên miền về IP VPS trên Cloudflare và bật **Proxy (Đám mây cam)**.
2. Vào **SSL/TLS** -> **Origin Server** -> **Create Certificate**.
3. Lưu chứng chỉ vào `/opt/vibe-blog/nginx/certs/fullchain.pem` và khóa riêng vào `/opt/vibe-blog/nginx/certs/privkey.pem`.
4. Mở file `nginx/nginx.prod.conf`, bỏ comment khối `server { listen 443 ssl http2; ... }` ở cuối file và thay `example.com` bằng tên miền của bạn.

#### Cách B: Sử dụng Let's Encrypt (Certbot) trực tiếp trên VPS
```bash
sudo apt install -y certbot
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem /opt/vibe-blog/nginx/certs/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem /opt/vibe-blog/nginx/certs/
sudo chown -R $USER:$USER /opt/vibe-blog/nginx/certs
```
Sau đó mở comment khối `listen 443 ssl` trong `nginx/nginx.prod.conf`.

---

### Bước 5: Build và Khởi chạy Hệ thống Production

Chạy lệnh sau tại `/opt/vibe-blog`:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Hệ thống sẽ tự động:
1. Khởi tạo `mysql` và `redis` kèm kiểm tra `healthcheck`.
2. Build `backend`, tự động chạy **Database Migrations** (`001_initial_schema.sql`, `002_add_cover_image_public_id.sql`) và **Seed** tài khoản Admin cùng dữ liệu ban đầu.
3. Build `frontend` thành gói tĩnh tối ưu hóa với Nginx non-root.
4. Khởi chạy `nginx-proxy` ở cổng `80` / `443`.

---

## 4. Kiểm Tra & Vận Hành Sau Khi Deploy

### Kiểm tra trạng thái các container
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
```

### Kiểm tra Health Check của Backend qua Reverse Proxy
```bash
curl -i http://localhost/health
```
Kết quả trả về `200 OK`:
```json
{
  "success": true,
  "message": "System is healthy",
  "data": {
    "status": "healthy",
    "services": {
      "mysql": "connected",
      "redis": "connected"
    }
  }
}
```

### Xem nhật ký (Logs) thời gian thực
```bash
# Xem log của Backend
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f backend

# Xem log của Nginx Reverse Proxy
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f nginx-proxy
```

### Quy trình cập nhật phiên bản mới (Zero-Config Redeploy)
Mỗi khi có thay đổi mã nguồn:
```bash
cd /opt/vibe-blog
git pull origin main
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker image prune -f
```

### Sao lưu (Backup) Cơ sở dữ liệu MySQL
```bash
docker exec vibe_blog_mysql sh -c 'exec mysqldump -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' > backup_$(date +%F).sql
```
