import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heading2,
  Heading3,
  Bold,
  Italic,
  Quote,
  Code,
  Code2,
  Sigma,
  List,
  ListOrdered,
  Image as ImageIcon,
  Eye,
  Columns2,
  PenLine,
  History,
  Save,
  CheckCircle,
  ArrowLeft,
  X,
  Clock,
  Link2,
  Upload,
  Download,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { apiClient } from '../../services/apiClient';
import { studioApi } from '../../services/studioApi';
import type { Post, PostRevision, PostStatus } from '../../types/blog';
import { ArticleContent } from '../common/ArticleContent';
import { RevisionDiffViewer } from './RevisionDiffViewer';
import { SeoInspectorPanel } from './SeoInspectorPanel';
import {
  downloadSinglePostMarkdown,
  parseMarkdownWithFrontmatter,
} from '../../lib/markdownPortability';

const AUTOSAVE_INTERVAL_MS = 30000;

type EditorViewMode = 'write' | 'split' | 'preview';

interface PostEditorProps {
  initialPost?: Post;
  mode: 'create' | 'edit';
}

export const PostEditor: React.FC<PostEditorProps> = ({ initialPost, mode }) => {
  const { categories, media, createPost, updatePost, uploadMediaFile, settings } = useBlog();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState(initialPost?.title || '');
  const [slug, setSlug] = useState(initialPost?.slug || '');
  const [isSlugManual, setIsSlugManual] = useState(mode === 'edit');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle || '');
  const [content, setContent] = useState(initialPost?.content || '');
  const [coverImage, setCoverImage] = useState(
    initialPost?.coverImage ||
      'https://images.unsplash.com/photo-1507842229451-7f01be7fe80d?auto=format&fit=crop&w=1200&q=80'
  );
  const [coverCaption, setCoverCaption] = useState(initialPost?.coverCaption || '');
  const [categoryId, setCategoryId] = useState(initialPost?.categoryId || categories[0]?.id || '');
  const [tags, setTags] = useState<string[]>(initialPost?.tags || ['Design', 'Typography']);
  const [tagInput, setTagInput] = useState('');
  const status = initialPost?.status || 'draft';
  const [featured, setFeatured] = useState<boolean>(initialPost?.featured || false);
  const [seriesName, setSeriesName] = useState(initialPost?.seriesName || '');
  const [seriesOrder, setSeriesOrder] = useState<string>(
    initialPost?.seriesOrder !== undefined ? String(initialPost.seriesOrder) : '',
  );
  const [scheduledAt, setScheduledAt] = useState<string>(() => {
    if (!initialPost?.scheduledAt) return '';
    const d = new Date(initialPost.scheduledAt);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  });
  const [selectedDiffRev, setSelectedDiffRev] = useState<PostRevision | null>(
    null,
  );
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const mdImportInputRef = useRef<HTMLInputElement>(null);

  // SEO states
  const [metaTitle, setMetaTitle] = useState(initialPost?.seo?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(initialPost?.seo?.metaDescription || '');

  // UI modes
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');
  const [isUploadingInline, setIsUploadingInline] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [revisions, setRevisions] = useState<PostRevision[]>([]);
  const [isLoadingRevisions, setIsLoadingRevisions] = useState(false);
  const [lastAutosave, setLastAutosave] = useState<Date | null>(null);

  const draftRef = useRef({ title, subtitle, content });
  useEffect(() => {
    draftRef.current = { title, subtitle, content };
  }, [title, subtitle, content]);
  const lastSavedSnapshotRef = useRef(
    JSON.stringify({
      title: initialPost?.title || '',
      subtitle: initialPost?.subtitle || '',
      content: initialPost?.content || '',
    }),
  );

  const editablePostId =
    mode === 'edit' && initialPost && !Number.isNaN(Number(initialPost.id))
      ? initialPost.id
      : null;

  // Autosave a revision every 30 seconds when content changed
  useEffect(() => {
    if (!editablePostId) return;
    const timer = window.setInterval(() => {
      const draft = draftRef.current;
      if (!draft.title.trim()) return;
      const snapshot = JSON.stringify(draft);
      if (snapshot === lastSavedSnapshotRef.current) return;
      apiClient
        .createPostRevision(editablePostId, {
          title: draft.title,
          excerpt: draft.subtitle || null,
          content: draft.content,
        })
        .then(() => {
          lastSavedSnapshotRef.current = snapshot;
          setLastAutosave(new Date());
        })
        .catch(() => undefined);
    }, AUTOSAVE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [editablePostId]);

  const openHistory = async () => {
    if (!editablePostId) return;
    setHistoryOpen(true);
    setIsLoadingRevisions(true);
    try {
      setRevisions(await apiClient.getPostRevisions(editablePostId));
    } catch {
      setRevisions([]);
    } finally {
      setIsLoadingRevisions(false);
    }
  };

  const restoreRevision = (rev: PostRevision) => {
    setTitle(rev.title);
    setSubtitle(rev.excerpt || '');
    setContent(rev.content);
    setHistoryOpen(false);
    showToast({
      type: 'success',
      title: 'Revision Restored',
      message: 'Remember to save the draft to keep this version.',
    });
  };

  const insertTextAtCursor = (text: string) => {
    const textarea = document.getElementById('content-editor-textarea') as HTMLTextAreaElement | null;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? content.length;
    setContent((prev) => prev.substring(0, start) + text + prev.substring(end));
  };

  const uploadAndInsertImages = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) return;
    setIsUploadingInline(true);
    try {
      for (const file of images) {
        const uploaded = await uploadMediaFile(file);
        const alt = file.name.replace(/\.[^.]+$/, '') || 'image';
        insertTextAtCursor(`\n![${alt}](${uploaded.url})\n`);
      }
      showToast({
        type: 'success',
        title: 'Image Uploaded',
        message: 'Image uploaded to Cloudinary and inserted into the article.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Upload Failed',
        message: err instanceof Error ? err.message : 'Cloudinary upload failed.',
      });
    } finally {
      setIsUploadingInline(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files);
    if (files.some((f) => f.type.startsWith('image/'))) {
      e.preventDefault();
      void uploadAndInsertImages(files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.dataTransfer.files);
    if (files.some((f) => f.type.startsWith('image/'))) {
      e.preventDefault();
      void uploadAndInsertImages(files);
    }
  };

  const SLASH_COMMANDS = [
    {
      label: 'Callout Note',
      snippet: '> [!NOTE]\n> Key editorial observation here.\n\n',
    },
    {
      label: 'Code Block',
      snippet: '```typescript\n// code here\n```\n\n',
    },
    {
      label: 'Math Block (KaTeX)',
      snippet: '$$\nE = mc^2\n$$\n\n',
    },
    {
      label: 'Mermaid Diagram',
      snippet: '```mermaid\nflowchart LR\n  A[Input] --> B[Output]\n```\n\n',
    },
    {
      label: 'Markdown Table',
      snippet: '| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n\n',
    },
    {
      label: 'Image Template',
      snippet: '![Alt description](https://example.com/image.jpg)\n\n',
    },
  ];

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      handleSave('draft');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      insertSyntax('**', '**');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      insertSyntax('[', '](https://)');
      return;
    }
    if (e.key === '/' && !slashMenuOpen) {
      const target = e.currentTarget;
      const before = target.value.slice(0, target.selectionStart);
      if (before.length === 0 || before.endsWith('\n')) {
        setSlashMenuOpen(true);
      }
    } else if (e.key === 'Escape' && slashMenuOpen) {
      setSlashMenuOpen(false);
    }
  };

  const applySlashCommand = (snippet: string) => {
    setSlashMenuOpen(false);
    const textarea = document.getElementById(
      'content-editor-textarea',
    ) as HTMLTextAreaElement | null;
    if (!textarea) {
      insertTextAtCursor(snippet);
      return;
    }
    const pos = textarea.selectionStart;
    const prevChar = content.slice(Math.max(0, pos - 1), pos);
    const start = prevChar === '/' ? pos - 1 : pos;
    setContent((prev) => prev.slice(0, start) + snippet + prev.slice(pos));
    setTimeout(() => textarea.focus(), 10);
  };

  const handleSharePreview = async () => {
    if (!editablePostId) return;
    try {
      const res = await studioApi.createPreviewToken(editablePostId);
      const fullUrl = `${window.location.origin}${res.previewPath}`;
      await navigator.clipboard.writeText(fullUrl);
      showToast({
        type: 'success',
        title: 'Shareable Preview Link Copied',
        message: `Valid for 48 hours: ${res.previewPath}`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Preview Link Failed',
        message: err instanceof Error ? err.message : 'Unable to generate link',
      });
    }
  };

  const handleMarkdownImport = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const parsed = parseMarkdownWithFrontmatter(raw);
    if (parsed.title) setTitle(parsed.title);
    if (parsed.slug) {
      setSlug(parsed.slug);
      setIsSlugManual(true);
    }
    if (parsed.subtitle) setSubtitle(parsed.subtitle);
    if (parsed.coverImage) setCoverImage(parsed.coverImage);
    if (parsed.seriesName) setSeriesName(parsed.seriesName);
    if (parsed.tags && parsed.tags.length > 0) setTags(parsed.tags);
    setContent(parsed.content);
    e.target.value = '';
    showToast({
      type: 'success',
      title: 'Markdown Imported',
      message: `Loaded "${file.name}" into editor.`,
    });
  };

  // Auto slug generation from title
  useEffect(() => {
    if (!isSlugManual && title) {
      const generated = title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setSlug(generated);
    }
  }, [title, isSlugManual]);

  // Reading time estimation
  const readingTimeEstimate = useMemo(() => {
    const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(wordCount / 200));
    return `${minutes} min read`;
  }, [content]);

  // Insert markdown syntax helper
  const insertSyntax = (prefix: string, suffix = '') => {
    const textarea = document.getElementById('content-editor-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end);

    const replacement = `${prefix}${selected || 'text'}${suffix}`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + replacement.length - suffix.length);
    }, 10);
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSave = (intendedStatus: PostStatus) => {
    if (!title.trim()) {
      showToast({
        type: 'error',
        title: 'Title Required',
        message: 'Please provide a title for this dispatch before saving.',
      });
      return;
    }

    if (!slug.trim()) {
      showToast({
        type: 'error',
        title: 'Slug Required',
        message: 'Please generate or provide a URL slug.',
      });
      return;
    }

    if (intendedStatus === 'scheduled') {
      if (!scheduledAt) {
        showToast({
          type: 'error',
          title: 'Schedule Time Required',
          message: 'Please choose a future publish date and time in the sidebar.',
        });
        return;
      }
    }

    setIsSaving(true);

    const postPayload = {
      title: title.trim(),
      slug: slug.trim(),
      subtitle: subtitle.trim(),
      content: content.trim(),
      coverImage: coverImage.trim(),
      coverCaption: coverCaption.trim(),
      categoryId,
      tags,
      author: {
        name: settings.authorName,
        role: settings.authorRole,
        avatar: settings.authorAvatar,
        bio: settings.authorBio,
      },
      status: intendedStatus,
      scheduledAt:
        intendedStatus === 'scheduled' && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : undefined,
      readingTime: readingTimeEstimate,
      featured,
      seriesName: seriesName.trim() || undefined,
      seriesOrder:
        seriesName.trim() && seriesOrder !== '' && !Number.isNaN(Number(seriesOrder))
          ? Number(seriesOrder)
          : undefined,
      seo: {
        metaTitle: metaTitle.trim() || title.trim(),
        metaDescription: metaDescription.trim() || subtitle.trim(),
      },
    };

    setTimeout(() => {
      if (mode === 'create') {
        const created = createPost(postPayload);
        showToast({
          type: 'success',
          title: intendedStatus === 'published' ? 'Dispatch Published' : 'Draft Saved',
          message: `"${created.title}" successfully recorded.`,
        });
        navigate(`/admin/posts`);
      } else if (initialPost) {
        updatePost(initialPost.id, postPayload);
        showToast({
          type: 'success',
          title: 'Dispatch Updated',
          message: `Saved changes to "${title}".`,
        });
        navigate(`/admin/posts`);
      }
      setIsSaving(false);
    }, 300);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-4">
        <button
          type="button"
          onClick={() => navigate('/admin/posts')}
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#585960] hover:text-[#111215] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Articles</span>
        </button>

        <div className="flex items-center gap-2">
          {editablePostId && (
            <>
              <span className="hidden md:inline text-[10px] font-editorial-mono text-[#8E8F96]">
                {lastAutosave
                  ? `Autosaved ${lastAutosave.toLocaleTimeString()}`
                  : 'Autosave every 30s'}
              </span>
              <button
                type="button"
                onClick={() => void openHistory()}
                className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] text-[#111215] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>History</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSharePreview()}
                className="px-3 py-1.5 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] text-[#111215] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                title="Copy 48h shareable draft preview link"
              >
                <Link2 className="w-3.5 h-3.5 text-[#C93B2B]" />
                <span>Share Draft</span>
              </button>
            </>
          )}
          <input
            ref={mdImportInputRef}
            type="file"
            accept=".md,.markdown,text/markdown"
            onChange={(e) => void handleMarkdownImport(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => mdImportInputRef.current?.click()}
            className="px-2.5 py-1.5 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] text-[#585960] hover:text-[#111215] text-xs font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            title="Import .md with YAML Frontmatter"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import .md</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadSinglePostMarkdown({
                title: title || 'Untitled',
                slug: slug || 'draft',
                subtitle,
                coverImage,
                status,
                tags,
                seriesName,
                content,
              })
            }
            className="px-2.5 py-1.5 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] text-[#585960] hover:text-[#111215] text-xs font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            title="Export this post as .md"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.md</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewModalOpen(true)}
            className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] text-[#111215] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Full Preview</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave('draft')}
            className="px-3.5 py-1.5 bg-[#F4F4EE] hover:bg-[#E4E4DC] text-[#111215] text-xs font-semibold uppercase tracking-wider border border-[#E4E4DC] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave('published')}
            className="px-4 py-1.5 bg-[#C93B2B] hover:bg-[#A82E20] text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{mode === 'edit' && status === 'published' ? 'Update & Publish' : 'Publish Live'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E4E4DC] p-6 sm:p-8 space-y-6">
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Article Title..."
              className="w-full text-2xl sm:text-4xl font-bold font-editorial-serif text-[#111215] placeholder-[#C2C3C8] focus:outline-none border-b border-transparent focus:border-[#E4E4DC] pb-2"
            />
          </div>

          <div>
            <textarea
              rows={2}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Lead deck / Standfirst: Summarize the central thesis or tension in one or two sentences..."
              className="w-full text-base sm:text-lg font-editorial-serif italic text-[#585960] placeholder-[#C2C3C8] focus:outline-none border-b border-transparent focus:border-[#E4E4DC] pb-2 resize-none"
            />
          </div>

          <div className="sticky top-16 z-20 bg-[#F4F4EE] border border-[#E4E4DC] p-1.5 flex flex-wrap items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => insertSyntax('## ', '\n')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Heading 2"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('### ', '\n')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Heading 3"
            >
              <Heading3 className="w-4 h-4" />
            </button>
            <div className="w-[1px] h-4 bg-[#E4E4DC] mx-1" />
            <button
              type="button"
              onClick={() => insertSyntax('**', '**')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Bold"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('*', '*')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Italic"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('> ', '\n')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Blockquote"
            >
              <Quote className="w-4 h-4" />
            </button>
            <div className="w-[1px] h-4 bg-[#E4E4DC] mx-1" />
            <button
              type="button"
              onClick={() => insertSyntax('`', '`')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Inline Code"
            >
              <Code2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('$', '$')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Inline Math (KaTeX)"
            >
              <Sigma className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('```typescript\n', '\n```')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Code Block"
            >
              <Code className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('* ', '\n')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Bullet List"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSyntax('1. ', '\n')}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer"
              title="Numbered List"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
            <div className="w-[1px] h-4 bg-[#E4E4DC] mx-1" />
            <button
              type="button"
              onClick={() => setMediaPickerOpen(true)}
              className="p-1.5 hover:bg-[#FFFFFF] text-[#585960] hover:text-[#111215] cursor-pointer flex items-center gap-1"
              title="Insert Image from Vault"
            >
              <ImageIcon className="w-4 h-4 text-[#C93B2B]" />
              <span className="text-[10px] uppercase font-bold tracking-wider">Vault</span>
            </button>

            <span className="ml-auto flex items-center gap-1 pr-1">
              {([
                ['write', PenLine, 'Write'],
                ['split', Columns2, 'Split'],
                ['preview', Eye, 'Preview'],
              ] as const).map(([key, Icon, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewMode(key)}
                  title={label}
                  className={`p-1.5 cursor-pointer ${
                    viewMode === key
                      ? 'bg-[#111215] text-white'
                      : 'text-[#585960] hover:bg-[#FFFFFF] hover:text-[#111215]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </span>
            <span className="text-[11px] font-editorial-mono text-[#8E8F96] pr-2">
              {isUploadingInline ? 'Uploading image…' : readingTimeEstimate}
            </span>
          </div>

          <div
            className={`grid gap-4 relative ${
              viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {slashMenuOpen && (
              <div className="absolute left-4 top-12 z-30 w-60 bg-[#FFFFFF] border-2 border-[#111215] shadow-xl py-1">
                <div className="px-3 py-1 text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] border-b border-[#EDEDE6] flex items-center justify-between">
                  <span>Slash Commands (/)</span>
                  <button
                    type="button"
                    onClick={() => setSlashMenuOpen(false)}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                {SLASH_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.label}
                    type="button"
                    onClick={() => applySlashCommand(cmd.snippet)}
                    className="w-full text-left px-3 py-1.5 text-xs font-editorial-sans text-[#111215] hover:bg-[#F4F4EE] cursor-pointer"
                  >
                    {cmd.label}
                  </button>
                ))}
              </div>
            )}
            {viewMode !== 'preview' && (
              <textarea
                id="content-editor-textarea"
                rows={22}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                onPaste={handlePaste}
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                placeholder="Write markdown here. Type '/' for commands, Ctrl+S to save, or paste/drop images…"
                className="w-full font-editorial-mono text-sm leading-relaxed p-4 bg-[#FBFBF9] border border-[#E4E4DC] text-[#111215] focus:outline-none focus:border-[#111215]"
              />
            )}
            {viewMode !== 'write' && (
              <div className="border border-[#E4E4DC] bg-[#FBFBF9] p-4 overflow-y-auto max-h-[640px] min-h-[200px]">
                <ArticleContent
                  content={content || '*Live preview appears here as you type.*'}
                  enableDropCap={false}
                />
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215] pb-2 border-b border-[#EDEDE6] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#C93B2B]" />
              <span>Scheduled Publishing</span>
            </h3>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-2.5 py-1.5 text-xs font-editorial-mono text-[#111215]"
            />
            <button
              type="button"
              disabled={isSaving || !scheduledAt}
              onClick={() => handleSave('scheduled')}
              className="w-full py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              Schedule Dispatch
            </button>
          </div>

          <SeoInspectorPanel
            title={title}
            metaTitle={metaTitle}
            metaDescription={metaDescription}
            subtitle={subtitle}
            coverImage={coverImage}
            coverCaption={coverCaption}
            content={content}
          />

          <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215] pb-2 border-b border-[#EDEDE6]">
              Article Coordinates
            </h3>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-editorial-mono uppercase tracking-wider text-[#8E8F96]">
                  Permalink Slug
                </label>
                <button
                  type="button"
                  onClick={() => setIsSlugManual(!isSlugManual)}
                  className="text-[10px] text-[#C93B2B] hover:underline cursor-pointer"
                >
                  {isSlugManual ? 'Lock Auto' : 'Edit Slug'}
                </button>
              </div>
              <div className="flex items-center bg-[#FBFBF9] border border-[#E4E4DC] px-2.5 py-1.5 text-xs font-editorial-mono">
                <span className="text-[#8E8F96]">/blog/</span>
                <input
                  type="text"
                  disabled={!isSlugManual}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full bg-transparent focus:outline-none text-[#111215] disabled:text-[#585960]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-editorial-mono uppercase tracking-wider text-[#8E8F96] mb-1">
                Taxonomy Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-editorial-mono uppercase tracking-wider text-[#8E8F96] mb-1">
                Taxonomy Tags
              </label>
              <div className="flex items-center gap-1.5 mb-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="Add tag and press Enter"
                  className="flex-1 bg-[#FBFBF9] border border-[#E4E4DC] px-2 py-1 text-xs text-[#111215] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-2.5 py-1 bg-[#111215] text-white text-xs uppercase tracking-wider cursor-pointer"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F4F4EE] border border-[#E4E4DC] text-[11px] font-editorial-mono text-[#111215]"
                  >
                    <span>#{t}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#EDEDE6] flex items-center justify-between">
              <div>
                <span className="block text-xs font-bold text-[#111215]">Feature on Home</span>
                <span className="block text-[11px] text-[#8E8F96]">Promote as lead dispatch</span>
              </div>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#C93B2B] cursor-pointer"
              />
            </div>

            <div className="pt-2 border-t border-[#EDEDE6] space-y-2">
              <label className="block text-[11px] font-editorial-mono uppercase tracking-wider text-[#8E8F96]">
                Article Series (optional)
              </label>
              <input
                type="text"
                value={seriesName}
                onChange={(e) => setSeriesName(e.target.value)}
                placeholder="Series name, e.g. Clean Architecture"
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-2 py-1.5 text-xs text-[#111215] focus:outline-none"
              />
              <input
                type="number"
                min={1}
                value={seriesOrder}
                onChange={(e) => setSeriesOrder(e.target.value)}
                placeholder="Part number (1, 2, 3…)"
                disabled={!seriesName.trim()}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-2 py-1.5 text-xs text-[#111215] focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#EDEDE6]">
              <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
                Cover Imagery
              </h3>
              <button
                type="button"
                onClick={() => setMediaPickerOpen(true)}
                className="text-[10px] font-editorial-mono uppercase tracking-wider text-[#C93B2B] hover:underline cursor-pointer"
              >
                Vault Pick
              </button>
            </div>

            <div className="border border-[#E4E4DC] overflow-hidden bg-[#FBFBF9] aspect-[16/10]">
              <img
                src={coverImage}
                alt="Cover preview"
                className="w-full h-full object-cover grayscale"
              />
            </div>

            <div>
              <label className="block text-[10px] font-editorial-mono uppercase text-[#8E8F96] mb-1">
                Upload Cover to Cloudinary
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const uploaded = await uploadMediaFile(file);
                    setCoverImage(uploaded.url);
                    showToast({
                      type: 'success',
                      title: 'Cover Uploaded',
                      message: 'Image uploaded to Cloudinary and applied as cover.',
                    });
                  } catch (err) {
                    showToast({
                      type: 'error',
                      title: 'Upload Failed',
                      message: err instanceof Error ? err.message : 'Cloudinary upload failed.',
                    });
                  }
                }}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-1.5 text-xs text-[#111215] font-editorial-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-editorial-mono uppercase text-[#8E8F96] mb-1">
                Image Source URL
              </label>
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-1.5 text-xs text-[#111215] font-editorial-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-editorial-mono uppercase text-[#8E8F96] mb-1">
                Archival Caption & Credit
              </label>
              <input
                type="text"
                value={coverCaption}
                onChange={(e) => setCoverCaption(e.target.value)}
                placeholder="e.g. Zurich Museum für Gestaltung archive"
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-1.5 text-xs text-[#111215]"
              />
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215] pb-2 border-b border-[#EDEDE6]">
              Search Engine Optimization
            </h3>

            <div>
              <label className="block text-[10px] font-editorial-mono uppercase text-[#8E8F96] mb-1">
                SERP Title
              </label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder={title || 'Article Title'}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-1.5 text-xs text-[#111215]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-editorial-mono uppercase text-[#8E8F96] mb-1">
                Meta Description
              </label>
              <textarea
                rows={3}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder={subtitle || 'Article Excerpt'}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-1.5 text-xs text-[#111215] resize-none"
              />
            </div>

            <div className="pt-2 border-t border-[#EDEDE6]">
              <span className="text-[10px] font-editorial-mono uppercase tracking-wider text-[#8E8F96] block mb-2">
                Google Search Snippet Preview:
              </span>
              <div className="p-3 bg-[#FBFBF9] border border-[#E4E4DC] font-sans text-left space-y-1">
                <div className="text-[11px] text-[#202124] flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#C93B2B] text-[8px] text-white flex items-center justify-center font-bold">
                    M
                  </span>
                  <span className="truncate">https://themargin.journal/blog/{slug || 'permalink'}</span>
                </div>
                <div className="text-sm text-[#1a0dab] font-medium truncate hover:underline cursor-pointer">
                  {metaTitle || title || 'The Geometry of Restraint'} — {settings.authorName}
                </div>
                <div className="text-xs text-[#4d5156] line-clamp-2 leading-relaxed">
                  {metaDescription || subtitle || 'A detailed analysis of software invariants and editorial craft...'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex flex-col justify-between overflow-y-auto animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="sticky top-0 z-10 bg-[#FFFFFF] border-b border-[#E4E4DC] px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-[#FDF2F0] text-[#C93B2B] text-xs font-semibold uppercase tracking-wider">
                Live Simulation Preview
              </span>
              <span className="text-xs text-[#8E8F96]">Public reader perspective</span>
            </div>
            <button
              onClick={() => setPreviewModalOpen(false)}
              className="p-1.5 text-[#585960] hover:text-[#111215] bg-[#F4F4EE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="max-w-4xl w-full mx-auto p-6 sm:p-12 bg-[#FBFBF9] my-6 border border-[#E4E4DC] shadow-2xl">
            <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] mb-4">
              {title || 'Untitled Dispatch'}
            </h1>
            <p className="text-lg italic font-editorial-serif text-[#585960] mb-8">
              {subtitle || 'No lead deck provided.'}
            </p>
            {coverImage && (
              <img
                src={coverImage}
                alt="Preview"
                className="w-full max-h-96 object-cover grayscale mb-8 border border-[#E4E4DC]"
              />
            )}
            <ArticleContent content={content || 'Write some prose in the editor to see it formatted here.'} />
          </div>

          <div className="sticky bottom-0 bg-[#FFFFFF] border-t border-[#E4E4DC] px-6 py-3 flex justify-end">
            <button
              onClick={() => setPreviewModalOpen(false)}
              className="px-4 py-2 bg-[#111215] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {historyOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex items-center justify-center p-4"
          role="dialog"
        >
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-xl w-full max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-[#E4E4DC] flex items-center justify-between">
              <h3 className="text-sm font-bold font-editorial-sans uppercase tracking-wider text-[#111215]">
                Revision History
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="text-[#8E8F96] hover:text-[#111215] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-[#EDEDE6]">
              {isLoadingRevisions && (
                <p className="p-4 text-xs text-[#8E8F96] font-editorial-mono">Loading…</p>
              )}
              {!isLoadingRevisions && revisions.length === 0 && (
                <p className="p-4 text-xs text-[#8E8F96] font-editorial-mono">
                  No revisions saved yet. Autosave runs every 30 seconds while you edit.
                </p>
              )}
              {revisions.map((rev) => (
                <div key={rev.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold font-editorial-serif text-[#111215] truncate">
                        {rev.title}
                      </p>
                      <p className="text-[11px] font-editorial-mono text-[#8E8F96]">
                        {new Date(rev.createdAt).toLocaleString()} · {rev.content.length} chars
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedDiffRev(
                            selectedDiffRev?.id === rev.id ? null : rev,
                          )
                        }
                        className="px-2.5 py-1 border border-[#E4E4DC] hover:border-[#111215] text-[#111215] text-[11px] uppercase tracking-wider cursor-pointer"
                      >
                        {selectedDiffRev?.id === rev.id ? 'Hide Diff' : 'Diff'}
                      </button>
                      <button
                        type="button"
                        onClick={() => restoreRevision(rev)}
                        className="px-2.5 py-1 bg-[#111215] hover:bg-[#C93B2B] text-white text-[11px] uppercase tracking-wider cursor-pointer"
                      >
                        Restore
                      </button>
                    </div>
                  </div>
                  {selectedDiffRev?.id === rev.id && (
                    <RevisionDiffViewer
                      revisionContent={rev.content}
                      currentContent={content}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mediaPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
        >
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-[#E4E4DC] flex items-center justify-between">
              <h3 className="text-sm font-bold font-editorial-sans uppercase tracking-wider text-[#111215]">
                Select Asset from Vault
              </h3>
              <button
                onClick={() => setMediaPickerOpen(false)}
                className="text-[#8E8F96] hover:text-[#111215] p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1">
              {media.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setCoverImage(item.url);
                    setMediaPickerOpen(false);
                    showToast({
                      type: 'success',
                      title: 'Asset Selected',
                      message: `Set ${item.name} as cover visual.`,
                    });
                  }}
                  className="group cursor-pointer border border-[#E4E4DC] hover:border-[#C93B2B] bg-[#FBFBF9] p-1.5 transition-all"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-full aspect-[4/3] object-cover grayscale group-hover:grayscale-0"
                  />
                  <p className="mt-1.5 text-[11px] font-editorial-mono truncate text-[#585960]">
                    {item.name}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-[#E4E4DC] bg-[#FBFBF9] flex justify-end">
              <button
                type="button"
                onClick={() => setMediaPickerOpen(false)}
                className="px-3 py-1.5 bg-[#111215] text-white text-xs uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
