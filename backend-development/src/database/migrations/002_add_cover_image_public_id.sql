-- =========================================================
-- Migration: 002_add_cover_image_public_id.sql
-- Description: Store Cloudinary public_id alongside cover_image URL
--              to support automatic cloud asset cleanup on update/delete
-- =========================================================

ALTER TABLE posts
  ADD COLUMN cover_image_public_id VARCHAR(255) NULL AFTER cover_image;
