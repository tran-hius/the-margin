import React, { createContext, useCallback, useContext } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuditLogs } from '../hooks/useAnalytics';
import { useAuth } from '../hooks/useAuth';
import {
  useCategories,
  useMedia,
  useSettings,
  useTags,
} from '../hooks/useBlogResources';
import { useAdminComments, useCommentMutations, useSubmitComment } from '../hooks/useComments';
import { usePosts } from '../hooks/usePosts';
import { apiClient, type BackendAdminProfile, type BackendPostQueryParams } from '../services/apiClient';
import type {
  ActivityItem,
  BlogSettings,
  Category,
  Comment,
  CommentStatus,
  MediaItem,
  Post,
  Tag,
} from '../types/blog';
import { useLanguage } from './LanguageContext';

interface BlogContextValue {
  settings: BlogSettings;
  posts: Post[];
  categories: Category[];
  tags: Tag[];
  comments: Comment[];
  media: MediaItem[];
  activities: ActivityItem[];
  isAuthenticated: boolean;
  adminProfile: BackendAdminProfile | null;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
  updateAdminCredentials: (data: {
    currentPassword: string;
    email?: string;
    newPassword?: string;
  }) => Promise<BackendAdminProfile>;
  refreshDataFromApi: () => Promise<void>;
  fetchPostBySlug: (slug: string) => Promise<Post | null>;
  fetchPostById: (id: string) => Promise<Post | null>;
  fetchCategoryById: (id: string) => Promise<Category | null>;
  queryPublicPosts: (params: BackendPostQueryParams) => Promise<Post[]>;
  createPost: (
    post: Omit<Post, 'id' | 'views' | 'publishedAt' | 'updatedAt'>,
  ) => Post;
  updatePost: (id: string, post: Partial<Post>) => void;
  deletePost: (id: string) => void;
  togglePublishPost: (id: string) => void;
  bulkUpdatePosts: (
    ids: string[],
    action: 'publish' | 'draft' | 'delete',
  ) => void;
  incrementViews: (slugOrId: string) => void;
  createCategory: (category: Omit<Category, 'id'>) => Category;
  updateCategory: (id: string, category: Partial<Category>) => void;
  deleteCategory: (id: string) => boolean;
  createTag: (name: string) => Tag;
  updateTag: (id: string, name: string) => void;
  deleteTag: (id: string) => void;
  addComment: (comment: {
    postId: string;
    authorName: string;
    authorEmail: string;
    content: string;
    parentId?: number | null;
    website?: string;
  }) => Promise<Comment>;
  updateCommentStatus: (id: string, status: CommentStatus) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  addMedia: (media: Omit<MediaItem, 'id' | 'createdAt'>) => MediaItem;
  uploadMediaFile: (file: File, customName?: string) => Promise<MediaItem>;
  deleteMedia: (id: string) => void;
  updateSettings: (newSettings: Partial<BlogSettings>) => Promise<void>;
  resetToSampleData: () => void;
}

const BlogContext = createContext<BlogContextValue | undefined>(undefined);

export const BlogProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { language } = useLanguage();
  apiClient.setLanguage(language);

  const queryClient = useQueryClient();
  const {
    adminProfile,
    isAuthenticated,
    loginAdmin: authLogin,
    logoutAdmin,
    updateAdminCredentials,
  } = useAuth();

  const { settings, updateSettings: saveSettings, resetSettings } = useSettings();
  const {
    categories,
    createCategoryAsync,
    updateCategoryAsync,
    deleteCategoryAsync,
    fetchCategoryById,
  } = useCategories();
  const { tags, createTagAsync, updateTagAsync, deleteTagAsync } = useTags();
  const { media, addMediaAsync, uploadMediaFile, deleteMediaAsync } = useMedia();

  const defaultCategoryId = categories[0]?.id ?? '';

  const {
    posts,
    queryPublicPosts,
    fetchPostBySlug,
    fetchPostById,
    createPostAsync,
    updatePostAsync,
    deletePostAsync,
    togglePublishPostAsync,
    bulkUpdatePostsAsync,
    recordPostView,
  } = usePosts({
    isAuthenticated,
    settings,
    defaultCategoryId,
    tags,
  });

  const { comments } = useAdminComments({ page: 1, limit: 100 }, isAuthenticated);
  const submitCommentMutation = useSubmitComment();
  const {
    updateCommentStatus: mutateCommentStatus,
    deleteComment: mutateDeleteComment,
  } = useCommentMutations();

  const { activities } = useAuditLogs({ page: 1, limit: 20 }, isAuthenticated);

  const loginAdmin = useCallback(
    async (email: string, password: string) => {
      await authLogin(email, password);
    },
    [authLogin],
  );

  const refreshDataFromApi = useCallback(async () => {
    await queryClient.invalidateQueries();
  }, [queryClient]);

  const createPost = useCallback(
    (
      postData: Omit<Post, 'id' | 'views' | 'publishedAt' | 'updatedAt'>,
    ): Post => {
      const now = new Date().toISOString();
      const optimisticPost: Post = {
        ...postData,
        id: `pending-${Date.now()}`,
        views: 0,
        publishedAt: postData.status === 'published' ? now : '',
        updatedAt: now,
      };
      void createPostAsync(postData).catch((err) => {
        console.error('Failed to create post:', err);
      });
      return optimisticPost;
    },
    [createPostAsync],
  );

  const updatePost = useCallback(
    (id: string, changes: Partial<Post>) => {
      if (!Number.isNaN(Number(id))) {
        void updatePostAsync(id, changes).catch((err) => {
          console.error('Failed to update post:', err);
        });
      }
    },
    [updatePostAsync],
  );

  const deletePost = useCallback(
    (id: string) => {
      if (!Number.isNaN(Number(id))) {
        void deletePostAsync(id).catch((err) => {
          console.error('Failed to delete post:', err);
        });
      }
    },
    [deletePostAsync],
  );

  const togglePublishPost = useCallback(
    (id: string) => {
      const target = posts.find((p) => p.id === id);
      if (!target || Number.isNaN(Number(id))) return;
      void togglePublishPostAsync(id, target.status !== 'published').catch(
        (err) => {
          console.error('Failed to toggle publish status:', err);
        },
      );
    },
    [posts, togglePublishPostAsync],
  );

  const bulkUpdatePosts = useCallback(
    (ids: string[], action: 'publish' | 'draft' | 'delete') => {
      void bulkUpdatePostsAsync(ids, action).catch((err) => {
        console.error('Failed to bulk update posts:', err);
      });
    },
    [bulkUpdatePostsAsync],
  );

  const incrementViews = useCallback(
    (slugOrId: string) => {
      const target = posts.find(
        (p) => p.slug === slugOrId || p.id === slugOrId,
      );
      const slug = target?.slug ?? slugOrId;
      if (!slug) return;
      const referrer =
        typeof document !== 'undefined' && document.referrer
          ? document.referrer
          : undefined;
      void recordPostView(slug, referrer).catch(() => undefined);
    },
    [posts, recordPostView],
  );

  const createCategory = useCallback(
    (categoryData: Omit<Category, 'id'>): Category => {
      const optimistic: Category = {
        ...categoryData,
        id: `pending-cat-${Date.now()}`,
      };
      void createCategoryAsync(categoryData).catch((err) => {
        console.error('Failed to create category:', err);
      });
      return optimistic;
    },
    [createCategoryAsync],
  );

  const updateCategory = useCallback(
    (id: string, changes: Partial<Category>) => {
      if (!Number.isNaN(Number(id))) {
        void updateCategoryAsync(id, changes).catch((err) => {
          console.error('Failed to update category:', err);
        });
      }
    },
    [updateCategoryAsync],
  );

  const deleteCategory = useCallback(
    (id: string): boolean => {
      if (posts.some((p) => p.categoryId === id)) {
        return false;
      }
      if (!Number.isNaN(Number(id))) {
        void deleteCategoryAsync(id).catch((err) => {
          console.error('Failed to delete category:', err);
        });
      }
      return true;
    },
    [posts, deleteCategoryAsync],
  );

  const createTag = useCallback(
    (name: string): Tag => {
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-');
      const optimistic: Tag = {
        id: `pending-tag-${Date.now()}`,
        name: name.trim(),
        slug,
      };
      void createTagAsync(name).catch((err) => {
        console.error('Failed to create tag:', err);
      });
      return optimistic;
    },
    [createTagAsync],
  );

  const updateTag = useCallback(
    (id: string, name: string) => {
      if (!Number.isNaN(Number(id))) {
        void updateTagAsync(id, name).catch((err) => {
          console.error('Failed to update tag:', err);
        });
      }
    },
    [updateTagAsync],
  );

  const deleteTag = useCallback(
    (id: string) => {
      if (!Number.isNaN(Number(id))) {
        void deleteTagAsync(id).catch((err) => {
          console.error('Failed to delete tag:', err);
        });
      }
    },
    [deleteTagAsync],
  );

  const addComment = useCallback(
    async (commentData: {
      postId: string;
      authorName: string;
      authorEmail: string;
      content: string;
      parentId?: number | null;
      website?: string;
    }): Promise<Comment> => {
      return submitCommentMutation.mutateAsync(commentData);
    },
    [submitCommentMutation],
  );

  const updateCommentStatus = useCallback(
    async (id: string, status: CommentStatus): Promise<void> => {
      await mutateCommentStatus(id, status);
    },
    [mutateCommentStatus],
  );

  const deleteComment = useCallback(
    async (id: string): Promise<void> => {
      await mutateDeleteComment(id);
    },
    [mutateDeleteComment],
  );

  const addMedia = useCallback(
    (mediaData: Omit<MediaItem, 'id' | 'createdAt'>): MediaItem => {
      const optimistic: MediaItem = {
        ...mediaData,
        id: `med-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      void addMediaAsync(mediaData).catch((err) => {
        console.error('Failed to save media asset:', err);
      });
      return optimistic;
    },
    [addMediaAsync],
  );

  const deleteMedia = useCallback(
    (id: string) => {
      void deleteMediaAsync(id).catch((err) => {
        console.error('Failed to delete media asset:', err);
      });
    },
    [deleteMediaAsync],
  );

  const updateSettings = useCallback(
    async (newSettings: Partial<BlogSettings>): Promise<void> => {
      await saveSettings(newSettings);
    },
    [saveSettings],
  );

  const resetToSampleData = useCallback(() => {
    void (async () => {
      if (apiClient.getAccessToken()) {
        await resetSettings().catch(() => undefined);
      }
      await refreshDataFromApi();
    })();
  }, [resetSettings, refreshDataFromApi]);

  return (
    <BlogContext.Provider
      value={{
        settings,
        posts,
        categories,
        tags,
        comments,
        media,
        activities,
        isAuthenticated,
        adminProfile,
        loginAdmin,
        logoutAdmin,
        updateAdminCredentials,
        refreshDataFromApi,
        fetchPostBySlug,
        fetchPostById,
        fetchCategoryById,
        queryPublicPosts,
        createPost,
        updatePost,
        deletePost,
        togglePublishPost,
        bulkUpdatePosts,
        incrementViews,
        createCategory,
        updateCategory,
        deleteCategory,
        createTag,
        updateTag,
        deleteTag,
        addComment,
        updateCommentStatus,
        deleteComment,
        addMedia,
        uploadMediaFile,
        deleteMedia,
        updateSettings,
        resetToSampleData,
      }}
    >
      {children}
    </BlogContext.Provider>
  );
};

export const useBlog = () => {
  const context = useContext(BlogContext);
  if (!context) {
    throw new Error('useBlog must be used within a BlogProvider');
  }
  return context;
};
