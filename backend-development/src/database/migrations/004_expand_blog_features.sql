-- =========================================================
-- Migration: 004_expand_blog_features.sql
-- Description: Add media_assets, post_revisions, and featured/series columns on posts
-- =========================================================

CREATE TABLE IF NOT EXISTS media_assets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  url VARCHAR(1000) NOT NULL,
  size_label VARCHAR(64) NOT NULL DEFAULT '0 KB',
  dimensions_label VARCHAR(64) NOT NULL DEFAULT '1200 × 800',
  mime_type VARCHAR(100) NOT NULL DEFAULT 'image/jpeg',
  bytes INT UNSIGNED NOT NULL DEFAULT 0,
  width INT UNSIGNED NOT NULL DEFAULT 0,
  height INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_media_assets_public_id UNIQUE (public_id),
  INDEX idx_media_assets_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE posts
  ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE AFTER status,
  ADD COLUMN series_name VARCHAR(255) NULL DEFAULT NULL AFTER is_featured,
  ADD COLUMN series_order INT UNSIGNED NULL DEFAULT NULL AFTER series_name,
  ADD INDEX idx_posts_is_featured (is_featured),
  ADD INDEX idx_posts_series_name (series_name);

CREATE TABLE IF NOT EXISTS post_revisions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  post_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  excerpt TEXT NULL,
  content LONGTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_post_revisions_post_id (post_id),
  INDEX idx_post_revisions_created_at (created_at),
  CONSTRAINT fk_post_revisions_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
