# Personal Blog Backend API (`vibe-blog-backend`)

Production-ready RESTful API for a Personal Blog built with **Node.js**, **TypeScript**, **Express.js**, **MySQL 8**, and **Redis**, following **Clean Architecture**, **OOP**, and **SOLID** principles.

---

## 1. Kiến trúc phân tầng (Layered Architecture)

```text
src/
├── config/
│   ├── env.ts                 # Validate biến môi trường bằng Zod
│   └── app.config.ts          # Cấu hình Cookies, CSRF, Cache TTL, Rate Limit
├── interfaces/
│   ├── auth.interface.ts
│   ├── post.interface.ts
│   ├── category.interface.ts
│   └── tag.interface.ts
├── types/
│   ├── auth.types.ts
│   ├── post.types.ts
│   ├── api.types.ts
│   └── express.d.ts
├── entities/
│   ├── Admin.ts
│   ├── Post.ts
│   ├── Category.ts
│   └── Tag.ts
├── repositories/
│   ├── interfaces/
│   │   ├── IAdminRepository.ts
│   │   ├── IPostRepository.ts
│   │   ├── ICategoryRepository.ts
│   │   └── ITagRepository.ts
│   ├── AdminRepository.ts
│   ├── PostRepository.ts
│   ├── CategoryRepository.ts
│   └── TagRepository.ts
├── services/
│   ├── AuthService.ts
│   ├── PostService.ts
│   ├── CategoryService.ts
│   └── TagService.ts
├── controllers/
│   ├── AuthController.ts
│   ├── PostController.ts
│   ├── CategoryController.ts
│   └── TagController.ts
├── routers/
│   ├── auth.routes.ts
│   ├── post.routes.ts
│   ├── category.routes.ts
│   └── tag.routes.ts
├── middlewares/
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   ├── validation.middleware.ts
│   ├── rate-limit.middleware.ts
│   └── not-found.middleware.ts
├── utils/
│   ├── AppError.ts
│   ├── asyncHandler.ts
│   ├── ApiResponse.ts
│   ├── JwtUtil.ts
│   ├── Logger.ts
│   ├── PasswordHasher.ts
│   └── SlugUtil.ts
├── database/
│   ├── Database.ts            # Singleton MySQL Pool + Transaction Manager
│   ├── migrate.ts             # Migration Runner có theo dõi trạng thái
│   ├── seed.ts                # Seed tài khoản Admin duy nhất từ .env
│   └── migrations/
│       └── 001_initial_schema.sql
├── redis/
│   ├── RedisClient.ts         # Singleton Redis Client
│   └── RedisCache.ts          # Quản lý Cache & Cache Invalidation
├── validators/
│   ├── auth.validator.ts
│   ├── post.validator.ts
│   ├── category.validator.ts
│   └── tag.validator.ts
├── routes/
│   └── index.ts
├── app.ts
└── main.ts
```

---

## 2. Database Design & ERD

### 2.1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    ADMINS {
        BIGINT_UNSIGNED id PK
        VARCHAR_255 email UK "NOT NULL, UNIQUE"
        VARCHAR_255 password_hash "NOT NULL (Argon2id)"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    POSTS {
        BIGINT_UNSIGNED id PK
        VARCHAR_255 title "NOT NULL"
        VARCHAR_255 slug UK "NOT NULL, UNIQUE"
        TEXT excerpt "NULLABLE"
        LONGTEXT content "NOT NULL"
        VARCHAR_500 cover_image "NULLABLE"
        ENUM status "DRAFT | PUBLISHED"
        TIMESTAMP published_at "NULLABLE"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    CATEGORIES {
        BIGINT_UNSIGNED id PK
        VARCHAR_120 name UK "NOT NULL, UNIQUE"
        VARCHAR_140 slug UK "NOT NULL, UNIQUE"
        TEXT description "NULLABLE"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    TAGS {
        BIGINT_UNSIGNED id PK
        VARCHAR_100 name UK "NOT NULL, UNIQUE"
        VARCHAR_120 slug UK "NOT NULL, UNIQUE"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    POST_CATEGORIES {
        BIGINT_UNSIGNED post_id PK, FK
        BIGINT_UNSIGNED category_id PK, FK
    }

    POST_TAGS {
        BIGINT_UNSIGNED post_id PK, FK
        BIGINT_UNSIGNED tag_id PK, FK
    }

    POSTS ||--o{ POST_CATEGORIES : "has"
    CATEGORIES ||--o{ POST_CATEGORIES : "categorizes"
    POSTS ||--o{ POST_TAGS : "tagged_with"
    TAGS ||--o{ POST_TAGS : "applies_to"
```

### 2.2. Giải thích mối quan hệ giữa các Entity
1. **`admins`**: Bảng độc lập lưu trữ duy nhất 1 tài khoản quản trị viên của Personal Blog, khởi tạo qua `src/database/seed.ts`.
2. **`posts` ↔ `categories` (Many-to-Many qua `post_categories`)**:
   - Một bài viết có thể thuộc nhiều chuyên mục (`categories`), và một chuyên mục có thể chứa nhiều bài viết (`posts`).
   - Chính sách khóa ngoại:
     - `post_id -> posts(id) ON DELETE CASCADE`: Khi xóa bài viết, các liên kết trong `post_categories` tự động được dọn dẹp.
     - `category_id -> categories(id) ON DELETE RESTRICT`: Ngăn chặn việc xóa `category` nếu vẫn đang có bài viết sử dụng (đồng thời được kiểm tra ở `CategoryService.deleteCategory`).
3. **`posts` ↔ `tags` (Many-to-Many qua `post_tags`)**:
   - Một bài viết có thể gắn nhiều thẻ (`tags`), và một thẻ có thể gắn cho nhiều bài viết.
   - Composite Primary Key `(post_id, tag_id)` đảm bảo một bài viết không bao giờ bị gắn trùng cùng một tag nhiều lần.
   - Chính sách khóa ngoại: `ON DELETE CASCADE` cho cả `post_id` và `tag_id`.

### 2.3. Giải thích các Constraints & Indexes
- **Primary Keys (`PRIMARY KEY`)**: Tất cả các bảng chính sử dụng `BIGINT UNSIGNED AUTO_INCREMENT`. Hai bảng trung gian `post_categories` và `post_tags` sử dụng **Composite Primary Key** `(post_id, category_id)` và `(post_id, tag_id)` để vừa định danh duy nhất, vừa chống trùng lặp quan hệ.
- **Unique Constraints (`UNIQUE`)**:
  - `uq_admins_email`: Đảm bảo email Admin là duy nhất.
  - `uq_posts_slug`: Đảm bảo URL slug của bài viết không trùng lặp và hỗ trợ truy vấn O(log N) khi xem chi tiết bài viết theo slug.
  - `uq_categories_name`, `uq_categories_slug`: Ngăn tạo category trùng tên hoặc trùng slug.
  - `uq_tags_name`, `uq_tags_slug`: Ngăn tạo tag trùng tên hoặc trùng slug.
- **Indexes**:
  - `idx_posts_status_published_at (status, published_at)`: Composite index tối ưu hóa truy vấn phổ biến nhất trên Public API (`WHERE status = 'PUBLISHED' ORDER BY published_at DESC`).
  - `idx_posts_status (status)`, `idx_posts_published_at (published_at)`, `idx_posts_created_at (created_at)`: Tối ưu hóa việc lọc và sắp xếp trong trang quản trị của Admin.
  - `idx_post_categories_category_id (category_id)` và `idx_post_tags_tag_id (tag_id)`: Tăng tốc độ lọc bài viết theo category hoặc tag và đếm số bài viết thuộc một category.

---

## 3. Danh sách RESTful API Endpoints (`/api/v1`)

### Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/login` — Đăng nhập Admin (trả về `accessToken`, `csrfToken` và set `HttpOnly` cookie `vibe_refresh_token`).
- `POST /api/v1/auth/refresh` — Làm mới Access Token & xoay vòng (rotate) Refresh Token (kèm phát hiện reuse token và kiểm tra CSRF).
- `POST /api/v1/auth/logout` — Đăng xuất và thu hồi (revoke) Refresh Token family trong Redis.
- `GET /api/v1/auth/me` — Lấy thông tin Admin hiện tại (`Bearer <accessToken>`).

### Posts (`/api/v1/posts`)
- **Public**:
  - `GET /api/v1/posts` — Danh sách bài viết đã xuất bản (`PUBLISHED`), hỗ trợ `page`, `limit`, `search`, `categorySlug`, `categoryId`, `tagSlug`, `tagId`, `sortBy`, `sortOrder` (có Redis cache).
  - `GET /api/v1/posts/slug/:slug` — Chi tiết bài viết đã xuất bản theo `slug` (có Redis cache; không bao giờ trả về bài `DRAFT`).
- **Admin (`Bearer <accessToken>`)**:
  - `GET /api/v1/posts/admin/all` — Danh sách toàn bộ bài viết (bao gồm cả `DRAFT` và `PUBLISHED`).
  - `GET /api/v1/posts/:id` — Xem chi tiết bài viết theo ID.
  - `POST /api/v1/posts` — Tạo bài viết mới (sử dụng Transaction để lưu `posts`, `post_categories`, `post_tags` và invalidate Redis cache).
  - `PATCH /api/v1/posts/:id` — Cập nhật bài viết (giữ nguyên `slug` khi đổi `title` nếu Admin không truyền `slug` mới).
  - `PATCH /api/v1/posts/:id/publish` — Xuất bản bài viết (`status = PUBLISHED`, cập nhật `published_at`).
  - `PATCH /api/v1/posts/:id/unpublish` — Chuyển bài viết về nháp (`status = DRAFT`, `published_at = NULL`).
  - `DELETE /api/v1/posts/:id` — Xóa bài viết.

### Categories (`/api/v1/categories`)
- `GET /api/v1/categories` — Danh sách categories (Public, có Redis cache).
- `GET /api/v1/categories/:id` — Chi tiết category theo ID (Public).
- `POST /api/v1/categories` — Tạo category (Admin).
- `PATCH /api/v1/categories/:id` — Cập nhật category (Admin).
- `DELETE /api/v1/categories/:id` — Xóa category (Admin; chặn xóa nếu category đang gắn với bài viết).

### Tags (`/api/v1/tags`)
- `GET /api/v1/tags` — Danh sách tags (Public, có Redis cache).
- `POST /api/v1/tags` — Tạo tag (Admin).
- `PATCH /api/v1/tags/:id` — Cập nhật tag (Admin).
- `DELETE /api/v1/tags/:id` — Xóa tag (Admin).

---

## 4. Hướng dẫn chạy dự án

```bash
# 1. Chạy toàn bộ hệ thống (MySQL 8 + Redis 7 + App) với Docker Compose
docker compose up -d --build

# 2. Hoặc chạy ở môi trường Local Development
npm run migrate
npm run seed
npm run dev
```
