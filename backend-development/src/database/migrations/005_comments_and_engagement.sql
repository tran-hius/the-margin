-- =========================================================
-- Migration: 005_comments_and_engagement.sql
-- Description: Add comments, post_views_daily, post_referrers, audit_logs,
--              and SEO / engagement columns on posts
-- =========================================================

ALTER TABLE posts
  ADD COLUMN meta_title VARCHAR(255) NULL DEFAULT NULL AFTER cover_image_public_id,
  ADD COLUMN meta_description VARCHAR(500) NULL DEFAULT NULL AFTER meta_title,
  ADD COLUMN cover_caption VARCHAR(500) NULL DEFAULT NULL AFTER meta_description,
  ADD COLUMN canonical_url VARCHAR(500) NULL DEFAULT NULL AFTER cover_caption,
  ADD COLUMN views_count BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER series_order,
  ADD COLUMN word_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER views_count,
  ADD COLUMN reading_time_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 1 AFTER word_count,
  ADD INDEX idx_posts_views_count (views_count);

CREATE TABLE IF NOT EXISTS comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  post_id BIGINT UNSIGNED NOT NULL,
  parent_id BIGINT UNSIGNED NULL DEFAULT NULL,
  author_name VARCHAR(120) NOT NULL,
  author_email VARCHAR(255) NOT NULL,
  author_avatar VARCHAR(500) NULL DEFAULT NULL,
  content TEXT NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'SPAM') NOT NULL DEFAULT 'PENDING',
  is_admin_reply BOOLEAN NOT NULL DEFAULT FALSE,
  ip_hash VARCHAR(64) NULL DEFAULT NULL,
  user_agent VARCHAR(500) NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_comments_post_id (post_id),
  INDEX idx_comments_parent_id (parent_id),
  INDEX idx_comments_status (status),
  INDEX idx_comments_post_status_created (post_id, status, created_at),
  INDEX idx_comments_created_at (created_at),
  CONSTRAINT fk_comments_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_comments_parent
    FOREIGN KEY (parent_id) REFERENCES comments (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS post_views_daily (
  post_id BIGINT UNSIGNED NOT NULL,
  view_date DATE NOT NULL,
  views INT UNSIGNED NOT NULL DEFAULT 0,
  unique_views INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, view_date),
  INDEX idx_post_views_daily_date (view_date),
  CONSTRAINT fk_post_views_daily_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS post_referrers (
  post_id BIGINT UNSIGNED NOT NULL,
  referrer_domain VARCHAR(255) NOT NULL,
  view_date DATE NOT NULL,
  views INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (post_id, referrer_domain, view_date),
  INDEX idx_post_referrers_date (view_date),
  CONSTRAINT fk_post_referrers_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id BIGINT UNSIGNED NULL DEFAULT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(64) NULL DEFAULT NULL,
  metadata_json JSON NULL,
  ip_address VARCHAR(64) NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_audit_logs_admin_id (admin_id),
  INDEX idx_audit_logs_action (action),
  INDEX idx_audit_logs_entity (entity_type, entity_id),
  INDEX idx_audit_logs_created_at (created_at),
  CONSTRAINT fk_audit_logs_admin
    FOREIGN KEY (admin_id) REFERENCES admins (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Backfill word_count and reading_time_minutes for pre-existing posts
UPDATE posts
SET word_count = CASE
      WHEN TRIM(COALESCE(content, '')) = '' THEN 0
      ELSE LENGTH(TRIM(content)) - LENGTH(REPLACE(TRIM(content), ' ', '')) + 1
    END,
    reading_time_minutes = GREATEST(
      1,
      CEIL(
        (CASE
          WHEN TRIM(COALESCE(content, '')) = '' THEN 0
          ELSE LENGTH(TRIM(content)) - LENGTH(REPLACE(TRIM(content), ' ', '')) + 1
        END) / 200
      )
    )
WHERE word_count = 0 AND content IS NOT NULL AND TRIM(content) <> '';
