/**
 * Client-side reader state: bookmarks ("reading list") and read history.
 * Stored in localStorage only; components subscribe via a window event so
 * several widgets on one page stay in sync.
 */
import { useCallback, useEffect, useState } from 'react';

export interface SavedArticle {
  slug: string;
  title: string;
  excerpt?: string;
  coverImage?: string;
  savedAt: string;
}

export interface ReadEntry {
  slug: string;
  title: string;
  readAt: string;
}

const BOOKMARK_KEY = 'margin_reading_list_v1';
const HISTORY_KEY = 'margin_read_history_v1';
const CHANGE_EVENT = 'margin:reader-storage';
const HISTORY_LIMIT = 50;

function readJson<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJson<T>(key: string, value: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable: ignore
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const readerStorage = {
  bookmarks(): SavedArticle[] {
    return readJson<SavedArticle>(BOOKMARK_KEY);
  },
  isBookmarked(slug: string): boolean {
    return readJson<SavedArticle>(BOOKMARK_KEY).some((b) => b.slug === slug);
  },
  toggleBookmark(article: Omit<SavedArticle, 'savedAt'>): boolean {
    const list = readJson<SavedArticle>(BOOKMARK_KEY);
    if (list.some((b) => b.slug === article.slug)) {
      writeJson(
        BOOKMARK_KEY,
        list.filter((b) => b.slug !== article.slug),
      );
      return false;
    }
    writeJson(BOOKMARK_KEY, [
      { ...article, savedAt: new Date().toISOString() },
      ...list,
    ]);
    return true;
  },
  removeBookmark(slug: string): void {
    writeJson(
      BOOKMARK_KEY,
      readJson<SavedArticle>(BOOKMARK_KEY).filter((b) => b.slug !== slug),
    );
  },
  history(): ReadEntry[] {
    return readJson<ReadEntry>(HISTORY_KEY);
  },
  markRead(entry: Omit<ReadEntry, 'readAt'>): void {
    const list = readJson<ReadEntry>(HISTORY_KEY).filter(
      (h) => h.slug !== entry.slug,
    );
    writeJson(
      HISTORY_KEY,
      [{ ...entry, readAt: new Date().toISOString() }, ...list].slice(
        0,
        HISTORY_LIMIT,
      ),
    );
  },
  clearHistory(): void {
    writeJson(HISTORY_KEY, []);
  },
};

/** Re-renders whenever bookmarks or history change (same tab or other tabs). */
export function useReaderStorage(): {
  bookmarks: SavedArticle[];
  history: ReadEntry[];
} {
  const read = useCallback(
    () => ({
      bookmarks: readerStorage.bookmarks(),
      history: readerStorage.history(),
    }),
    [],
  );
  const [state, setState] = useState(read);

  useEffect(() => {
    const update = () => setState(read());
    window.addEventListener(CHANGE_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(CHANGE_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, [read]);

  return state;
}
