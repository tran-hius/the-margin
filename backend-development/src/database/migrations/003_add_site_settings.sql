-- =========================================================
-- Migration: 003_add_site_settings.sql
-- Description: Add site_settings table for storing blog settings and About page content
-- =========================================================

CREATE TABLE IF NOT EXISTS site_settings (
  id INT UNSIGNED NOT NULL DEFAULT 1,
  settings_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
