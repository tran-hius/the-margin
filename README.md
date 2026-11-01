# THE MARGIN — Full-Stack Personal Blog Platform

Hệ thống Full-stack Personal Blog kết hợp giữa **Frontend (React 19 + TypeScript + Vite + Tailwind CSS v4)** và **Backend RESTful API (Node.js + TypeScript + Express + MySQL 8 + Redis 7 + Cloudinary)** theo kiến trúc phân tầng (Clean Architecture, OOP, SOLID), vận hành đồng nhất qua **Docker Compose**.

---

## 1. Tổng quan kiến trúc hệ thống

```mermaid
flowchart LR
    Browser["Trình duyệt người dùng"]
    subgraph DockerNetwork["Docker Network (vibe_blog_net)"]
        NginxProxy["Nginx Reverse Proxy (Prod :80/:443)"]
        Frontend["Frontend Container (Nginx :8080)"]
        Backend["Backend API Container (Node.js :3000)"]
        MySQL[("MySQL 8.0 (:3306)")]
        Redis[("Redis 7 (:6379)")]
    end
    Cloudinary["Cloudinary Cloud Storage"]

    Browser -->|"HTTP/HTTPS"| NginxProxy
    Browser -->|"Dev :5173"| Frontend
    NginxProxy -->|"/"| Frontend
    NginxProxy -->|"/api/*"| Backend
    Frontend -->|"/api/* proxy"| Backend
    Backend -->|"TCP :3306 (mysql)"| MySQL
    Backend -->|"TCP :6379 (redis)"| Redis
    Backend -->|"HTTPS Upload Stream"| Cloudinary
```

---

## 2. Cấu trúc thư mục

```text
vibe-blog/
├── backend-development/       # Backend RESTful API (Clean Architecture, OOP, SOLID)
│   ├── src/
│   │   ├── config/            # Cấu hình biến môi trường (Zod) & App Config
│   │   ├── controllers/       # Auth, Post, Category, Tag, Upload Controllers
│   │   ├── database/          # Singleton MySQL Pool, Migrations, Seed Script
│   │   ├── entities/          # Admin, Post, Category, Tag Entities
│   │   ├── interfaces/        # Interfaces cho DTO & Services
│   │   ├── middlewares/       # Auth, CSRF, Rate Limit, Upload (Multer), Error
│   │   ├── redis/             # Singleton RedisClient & RedisCache
│   │   ├── repositories/      # Repository Pattern (Interfaces + Implementations)
│   │   ├── routers/           # Express Routers
│   │   ├── services/          # Business Logic + CloudinaryService
│   │   ├── utils/             # JwtUtil, PasswordHasher (Argon2id), Logger (Pino)
│   │   └── validators/        # Zod Schemas
│   ├── Dockerfile             # Multi-stage Non-root Dockerfile cho Backend
│   └── package.json
├── frontend-dev/              # Frontend Editorial SPA (React 19 + Vite + Tailwind v4)
│   ├── src/
│   │   ├── config/api.config.ts   # Cấu hình tập trung API Base URL & Endpoints
│   │   ├── services/apiClient.ts  # HTTP Client đồng bộ JWT, Refresh Token, CSRF
│   │   ├── context/BlogContext.tsx# Đồng bộ dữ liệu Posts/Categories/Tags/Media với Backend
│   │   ├── layouts/               # PublicLayout & AdminLayout (kèm Admin Login Gate)
│   │   └── pages/                 # Public & Admin Studio Pages
│   ├── nginx/default.conf     # Cấu hình Nginx SPA + Reverse Proxy /api -> backend:3000
│   ├── Dockerfile             # Multi-stage Non-root Dockerfile cho Frontend
│   └── package.json
├── nginx/
│   └── nginx.prod.conf        # Cấu hình Nginx Reverse Proxy & SSL/TLS cho Production
├── .github/workflows/
│   └── ci-cd.yml              # GitHub Actions CI/CD cho cả Frontend, Backend & Docker
├── docker-compose.yml         # Docker Compose chính (khởi chạy bằng 1 lệnh)
├── docker-compose.prod.yml    # Docker Compose Override cho Production
├── .env.example               # File mẫu cấu hình biến môi trường toàn hệ thống
└── README.md
```

---

## 3. Yêu cầu môi trường & Hướng dẫn cấu hình `.env`

### Yêu cầu
- **Docker** >= 24.0 & **Docker Compose** >= v2.20
- *(Khi phát triển rời bên ngoài Docker)*: **Node.js** >= 22.x, **MySQL** 8.0, **Redis** 7.x

### Cấu hình `.env`
Sao chép file `.env.example` thành `.env` ở thư mục gốc:
```bash
cp .env.example .env
```
Các nhóm biến quan trọng trong `.env`:
- `FRONTEND_PORT=5173`, `BACKEND_PORT=3000`: Cổng truy cập từ máy host.
- `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_ROOT_PASSWORD`: Thông tin kết nối MySQL.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: Chuỗi bí mật ký JWT (tối thiểu 32 ký tự).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`: Tài khoản Admin duy nhất được khởi tạo qua Seed Script.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Thông tin lưu trữ ảnh Cloudinary.

---

## 4. Hướng dẫn khởi chạy bằng Docker (Một lệnh duy nhất)

### Môi trường Development / Full-Stack tiêu chuẩn
```bash
# Khởi tạo và chạy toàn bộ hệ thống (MySQL + Redis + Backend + Frontend)
docker compose up --build

# Chạy ngầm (Detached mode)
docker compose up -d --build

# Tắt hệ thống (Bảo toàn toàn bộ dữ liệu trong volumes mysql_data và redis_data)
docker compose down
```

### Môi trường Production (với Nginx Reverse Proxy & bảo mật cổng nội bộ)
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### Các địa chỉ truy cập
- **Frontend (Public Journal)**: `http://localhost:5173`
- **Admin Studio**: `http://localhost:5173/admin` *(Đăng nhập bằng `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env`)*
- **Backend API Base URL**: `http://localhost:3000/api/v1` (hoặc qua proxy `http://localhost:5173/api/v1`)
- **Healthcheck Endpoint**: `http://localhost:3000/health`

---

## 5. Hướng dẫn chạy riêng Frontend và Backend khi phát triển

### Chạy Backend riêng
```bash
cd backend-development
cp .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

### Chạy Frontend riêng
```bash
cd frontend-dev
cp .env.example .env
npm install
npm run dev
```
*(Vite Dev Server tự động proxy các request `/api/*` sang `http://localhost:3000/api/*`).*

---

## 6. Hướng dẫn Migration, Seed, Backup & Restore Database

### Migration & Seed
- Khi container `backend` khởi động, hệ thống tự động kiểm tra bảng `schema_migrations`, chạy các file SQL mới trong `src/database/migrations/` theo đúng thứ tự, và chạy `seedAdmin()`.
- Chạy thủ công:
  ```bash
  docker exec -it vibe_blog_backend node dist/database/migrate.js
  docker exec -it vibe_blog_backend node dist/database/seed.js
  ```

### Backup MySQL định kỳ
```bash
docker exec vibe_blog_mysql mysqldump -u root -p"$DB_ROOT_PASSWORD" vibe_blog > backup_$(date +%F_%H-%M).sql
```

### Restore MySQL từ bản Backup
```bash
cat backup_2026-11-01.sql | docker exec -i vibe_blog_mysql mysql -u root -p"$DB_ROOT_PASSWORD" vibe_blog
```

---

## 7. Kiểm tra Log, Healthcheck và Quy trình Rollback

### Xem log hệ thống
```bash
# Xem log toàn bộ hệ thống
docker compose logs -f

# Xem log riêng từng service
docker compose logs -f backend
docker compose logs -f frontend
```

### Quy trình Deploy & Rollback an toàn
1. **Trước khi deploy**: Luôn chạy lệnh `mysqldump` ở mục 6 để tạo bản sao lưu database trước khi áp dụng image hoặc migration mới.
2. **Deploy phiên bản mới**:
   ```bash
   git pull origin main
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```
3. **Kiểm tra sau deploy**:
   ```bash
   curl -f http://localhost/health
   ```
4. **Rollback khi phát sinh lỗi**:
   - Đưa code/image về commit hoặc tag ổn định trước đó và khởi chạy lại container.
   - **Lưu ý quan trọng**: Việc rollback Docker image **không** tự động rollback cấu trúc bảng MySQL. Nếu bản cập nhật có thay đổi schema không tương thích ngược, cần khôi phục database từ file backup đã tạo ở bước 1.
