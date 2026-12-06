-- =========================================================
-- Migration: 006_phase3_studio_and_newsletter.sql
-- Description: Expand posts status for SCHEDULED/ARCHIVED + scheduled_at,
--              add subscribers (Double Opt-in) and newsletter_campaigns tables
-- =========================================================

ALTER TABLE posts
  MODIFY COLUMN status ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN scheduled_at DATETIME NULL DEFAULT NULL AFTER published_at,
  ADD INDEX idx_posts_status_scheduled (status, scheduled_at);

CREATE TABLE IF NOT EXISTS subscribers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  status ENUM('PENDING', 'ACTIVE', 'UNSUBSCRIBED') NOT NULL DEFAULT 'PENDING',
  confirm_token VARCHAR(128) NULL DEFAULT NULL,
  unsubscribe_token VARCHAR(128) NOT NULL,
  locale VARCHAR(16) NOT NULL DEFAULT 'vi',
  confirmed_at TIMESTAMP NULL DEFAULT NULL,
  unsubscribed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_subscribers_email UNIQUE (email),
  INDEX idx_subscribers_status (status),
  INDEX idx_subscribers_confirm_token (confirm_token),
  INDEX idx_subscribers_unsubscribe_token (unsubscribe_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_campaigns (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  post_id BIGINT UNSIGNED NULL DEFAULT NULL,
  subject VARCHAR(255) NOT NULL,
  preview_text VARCHAR(500) NULL DEFAULT NULL,
  html_body LONGTEXT NOT NULL,
  status ENUM('QUEUED', 'SENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'QUEUED',
  total_recipients INT UNSIGNED NOT NULL DEFAULT 0,
  sent_count INT UNSIGNED NOT NULL DEFAULT 0,
  failed_count INT UNSIGNED NOT NULL DEFAULT 0,
  sent_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_newsletter_campaigns_post_id (post_id),
  INDEX idx_newsletter_campaigns_status (status),
  INDEX idx_newsletter_campaigns_created_at (created_at),
  CONSTRAINT fk_newsletter_campaigns_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
