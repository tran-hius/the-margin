-- =========================================================
-- Migration: 006_phase2_search_reactions.sql
-- Description: Phase 2 (Reader Experience 2.0)
--   - post_search_index: accent-folded (Vietnamese-friendly) full-text search index
--   - post_reactions: aggregated anonymous reader reactions (CLAP / INSIGHTFUL)
-- Notes: post_search_index is maintained lazily by SearchRepository, which
--   re-indexes any post whose updated_at differs from source_updated_at.
-- =========================================================

CREATE TABLE IF NOT EXISTS post_search_index (
  post_id BIGINT UNSIGNED NOT NULL,
  title_text VARCHAR(512) NOT NULL DEFAULT '',
  body_text MEDIUMTEXT NOT NULL,
  source_updated_at TIMESTAMP NULL DEFAULT NULL,
  indexed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id),
  FULLTEXT INDEX ft_post_search_index_text (title_text, body_text),
  CONSTRAINT fk_post_search_index_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS post_reactions (
  post_id BIGINT UNSIGNED NOT NULL,
  reaction ENUM('CLAP', 'INSIGHTFUL') NOT NULL,
  total INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, reaction),
  CONSTRAINT fk_post_reactions_post
    FOREIGN KEY (post_id) REFERENCES posts (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
