import React, { useEffect, useState } from 'react';
import { Flame, Lightbulb, Bookmark, BookmarkCheck } from 'lucide-react';
import {
  discoveryApi,
  type ReactionState,
  type ReactionType,
} from '../../services/discoveryApi';
import { readerStorage, useReaderStorage } from '../../lib/readerStorage';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

interface ArticleEngagementBarProps {
  slug: string;
  title: string;
  excerpt?: string;
  coverImage?: string;
}

const EMPTY_REACTIONS: ReactionState = {
  counts: { CLAP: 0, INSIGHTFUL: 0 },
  reacted: { CLAP: false, INSIGHTFUL: false },
};

export const ArticleEngagementBar: React.FC<ArticleEngagementBarProps> = ({
  slug,
  title,
  excerpt,
  coverImage,
}) => {
  const { language } = useLanguage();
  const { showToast } = useToast();
  const isVi = language === 'vi';
  const { bookmarks } = useReaderStorage();

  const [reactions, setReactions] = useState<ReactionState>(EMPTY_REACTIONS);
  const [pending, setPending] = useState<ReactionType | null>(null);

  const isSaved = bookmarks.some((b) => b.slug === slug);

  useEffect(() => {
    let active = true;
    setReactions(EMPTY_REACTIONS);
    discoveryApi
      .reactions(slug)
      .then((data) => {
        if (active) setReactions(data);
      })
      .catch(() => {
        // Offline or backend unavailable: keep default zero state
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleReact = async (type: ReactionType) => {
    if (pending) return;
    setPending(type);
    const wasReacted = reactions.reacted[type];
    setReactions((prev) => ({
      counts: {
        ...prev.counts,
        [type]: Math.max(0, prev.counts[type] + (wasReacted ? -1 : 1)),
      },
      reacted: { ...prev.reacted, [type]: !wasReacted },
    }));

    try {
      const next = await discoveryApi.react(slug, type);
      setReactions(next);
    } catch {
      // Revert optimistic update on failure
      setReactions((prev) => ({
        counts: {
          ...prev.counts,
          [type]: Math.max(0, prev.counts[type] + (wasReacted ? 1 : -1)),
        },
        reacted: { ...prev.reacted, [type]: wasReacted },
      }));
      showToast({
        type: 'error',
        title: isVi ? 'Không thể ghi nhận phản hồi' : 'Reaction unavailable',
        message: isVi
          ? 'Vui lòng thử lại sau giây lát.'
          : 'Please try again in a moment.',
      });
    } finally {
      setPending(null);
    }
  };

  const handleToggleBookmark = () => {
    const saved = readerStorage.toggleBookmark({
      slug,
      title,
      excerpt,
      coverImage,
    });
    showToast({
      type: 'success',
      title: saved
        ? isVi
          ? 'Đã lưu vào Danh Sách Đọc'
          : 'Saved to Reading List'
        : isVi
          ? 'Đã xóa khỏi Danh Sách Đọc'
          : 'Removed from Reading List',
      message: title,
    });
  };

  return (
    <div className="my-10 py-5 border-y border-[#E4E4DC] flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleReact('CLAP')}
          disabled={pending !== null}
          className={`inline-flex items-center gap-2 px-3.5 py-2 border text-xs font-editorial-mono transition-colors cursor-pointer ${
            reactions.reacted.CLAP
              ? 'bg-[#C93B2B] text-white border-[#C93B2B]'
              : 'bg-[#FFFFFF] text-[#111215] border-[#E4E4DC] hover:border-[#111215]'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>{isVi ? 'Tán Thưởng' : 'Appreciate'}</span>
          <span className="font-bold">{reactions.counts.CLAP}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleReact('INSIGHTFUL')}
          disabled={pending !== null}
          className={`inline-flex items-center gap-2 px-3.5 py-2 border text-xs font-editorial-mono transition-colors cursor-pointer ${
            reactions.reacted.INSIGHTFUL
              ? 'bg-[#111215] text-[#FBFBF9] border-[#111215]'
              : 'bg-[#FFFFFF] text-[#111215] border-[#E4E4DC] hover:border-[#111215]'
          }`}
        >
          <Lightbulb className="w-4 h-4" />
          <span>{isVi ? 'Sâu Sắc' : 'Insightful'}</span>
          <span className="font-bold">{reactions.counts.INSIGHTFUL}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={handleToggleBookmark}
        className={`inline-flex items-center gap-2 px-3.5 py-2 border text-xs font-editorial-mono uppercase tracking-wider transition-colors cursor-pointer ${
          isSaved
            ? 'bg-[#FDF2F0] text-[#C93B2B] border-[#C93B2B]'
            : 'bg-[#FFFFFF] text-[#585960] border-[#E4E4DC] hover:border-[#111215] hover:text-[#111215]'
        }`}
      >
        {isSaved ? (
          <BookmarkCheck className="w-4 h-4" />
        ) : (
          <Bookmark className="w-4 h-4" />
        )}
        <span>
          {isSaved
            ? isVi
              ? 'Đã Lưu'
              : 'Saved'
            : isVi
              ? 'Lưu Đọc Sau'
              : 'Save to List'}
        </span>
      </button>
    </div>
  );
};
