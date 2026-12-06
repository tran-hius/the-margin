import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLanguage } from '../context/LanguageContext';
import { queryKeys } from '../lib/queryClient';
import {
  apiClient,
  type BackendPost,
  type BackendPostQueryParams,
} from '../services/apiClient';
import type { BlogSettings, Post, Tag } from '../types/blog';
import { mapBackendPost } from '../utils/blogMappers';

export function usePosts(options: {
  isAuthenticated: boolean;
  settings: BlogSettings;
  defaultCategoryId: string;
  tags: Tag[];
  params?: BackendPostQueryParams;
}) {
  const { isAuthenticated, settings, defaultCategoryId, tags, params } = options;
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  const scope = isAuthenticated ? 'admin' : 'public';

  const postsQuery = useQuery<BackendPost[]>({
    queryKey: queryKeys.posts.list(scope, language, params),
    queryFn: async () => {
      apiClient.setLanguage(language);
      return isAuthenticated
        ? apiClient.getAdminPosts(params)
        : apiClient.getPublicPosts(params);
    },
    staleTime: 60 * 1000,
  });

  const posts: Post[] = useMemo(() => {
    const raw = postsQuery.data ?? [];
    const mapped = raw.map((bPost) =>
      mapBackendPost(bPost, settings, defaultCategoryId, language),
    );
    if (mapped.length > 0 && !mapped.some((p) => p.featured)) {
      mapped[0] = { ...mapped[0], featured: true };
    }
    return mapped;
  }, [postsQuery.data, settings, defaultCategoryId, language]);

  const resolveTagIdsForNames = useCallback(
    async (tagNames: string[]): Promise<number[]> => {
      const ids: number[] = [];
      for (const rawName of tagNames) {
        const trimmed = rawName.trim();
        if (!trimmed) continue;
        const existing = tags.find(
          (t) => t.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (existing && !Number.isNaN(Number(existing.id))) {
          ids.push(Number(existing.id));
        } else {
          try {
            const created = await apiClient.createTag({ name: trimmed });
            ids.push(created.id);
            void queryClient.invalidateQueries({
              queryKey: queryKeys.tags.all(language),
            });
          } catch {
            // ignore duplicate/validation failure
          }
        }
      }
      return ids;
    },
    [tags, queryClient, language],
  );

  const createPostMutation = useMutation({
    mutationFn: async (
      postData: Omit<Post, 'id' | 'views' | 'publishedAt' | 'updatedAt'>,
    ) => {
      const tagIds = await resolveTagIdsForNames(postData.tags);
      const categoryIds =
        postData.categoryId && !Number.isNaN(Number(postData.categoryId))
          ? [Number(postData.categoryId)]
          : [];

      const created = await apiClient.createPost({
        title: postData.title,
        slug: postData.slug,
        excerpt: postData.subtitle || null,
        content: postData.content,
        coverImage: postData.coverImage || null,
        metaTitle: postData.seo?.metaTitle || null,
        metaDescription: postData.seo?.metaDescription || null,
        coverCaption: postData.coverCaption || null,
        canonicalUrl: postData.seo?.canonicalUrl || null,
        status:
          postData.status === 'published'
            ? 'PUBLISHED'
            : postData.status === 'scheduled'
              ? 'SCHEDULED'
              : postData.status === 'archived'
                ? 'ARCHIVED'
                : 'DRAFT',
        scheduledAt: postData.scheduledAt ?? null,
        isFeatured: postData.featured,
        seriesName: postData.seriesName || null,
        seriesOrder: postData.seriesOrder ?? null,
        categoryIds,
        tagIds,
      });

      return mapBackendPost(created, settings, postData.categoryId, language);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: Partial<Post> }) => {
      const tagIds = changes.tags
        ? await resolveTagIdsForNames(changes.tags)
        : undefined;
      const categoryIds =
        changes.categoryId && !Number.isNaN(Number(changes.categoryId))
          ? [Number(changes.categoryId)]
          : undefined;

      const updated = await apiClient.updatePost(id, {
        title: changes.title,
        slug: changes.slug,
        excerpt: changes.subtitle,
        content: changes.content,
        coverImage: changes.coverImage,
        metaTitle:
          changes.seo?.metaTitle !== undefined
            ? changes.seo.metaTitle || null
            : undefined,
        metaDescription:
          changes.seo?.metaDescription !== undefined
            ? changes.seo.metaDescription || null
            : undefined,
        coverCaption:
          changes.coverCaption !== undefined
            ? changes.coverCaption || null
            : undefined,
        canonicalUrl:
          changes.seo?.canonicalUrl !== undefined
            ? changes.seo.canonicalUrl || null
            : undefined,
        status: changes.status
          ? changes.status === 'published'
            ? 'PUBLISHED'
            : changes.status === 'scheduled'
              ? 'SCHEDULED'
              : changes.status === 'archived'
                ? 'ARCHIVED'
                : 'DRAFT'
          : undefined,
        scheduledAt:
          changes.scheduledAt !== undefined
            ? changes.scheduledAt || null
            : undefined,
        isFeatured: changes.featured,
        seriesName:
          changes.seriesName !== undefined
            ? changes.seriesName || null
            : undefined,
        seriesOrder:
          changes.seriesOrder !== undefined
            ? changes.seriesOrder ?? null
            : undefined,
        categoryIds,
        tagIds,
      });
      return mapBackendPost(updated, settings, defaultCategoryId, language);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: (id: string) => apiClient.deletePost(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.comments.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({
      id,
      nextPublish,
    }: {
      id: string;
      nextPublish: boolean;
    }) => {
      return nextPublish
        ? apiClient.publishPost(id)
        : apiClient.unpublishPost(id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({
      ids,
      action,
    }: {
      ids: string[];
      action: 'publish' | 'draft' | 'delete';
    }) => {
      const validIds = ids.filter((id) => !Number.isNaN(Number(id)));
      await Promise.all(
        validIds.map((id) => {
          if (action === 'delete') return apiClient.deletePost(id);
          if (action === 'publish') return apiClient.publishPost(id);
          return apiClient.unpublishPost(id);
        }),
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.comments.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const recordViewMutation = useMutation({
    mutationFn: ({ slug, referrer }: { slug: string; referrer?: string }) =>
      apiClient.recordPostView(slug, referrer),
    onSuccess: (result) => {
      if (result.counted) {
        queryClient.setQueryData<BackendPost>(
          queryKeys.posts.bySlug(result.slug, language),
          (old) => (old ? { ...old, viewsCount: result.viewsCount } : old),
        );
        void queryClient.invalidateQueries({
          queryKey: queryKeys.analytics.all,
        });
      }
    },
  });

  const queryPublicPosts = useCallback(
    async (queryParams: BackendPostQueryParams): Promise<Post[]> => {
      apiClient.setLanguage(language);
      const bPosts = await apiClient.getPublicPosts(queryParams);
      return bPosts.map((p) =>
        mapBackendPost(p, settings, defaultCategoryId, language),
      );
    },
    [language, settings, defaultCategoryId],
  );

  const fetchPostBySlug = useCallback(
    async (slug: string): Promise<Post | null> => {
      try {
        apiClient.setLanguage(language);
        const bPost = await queryClient.fetchQuery({
          queryKey: queryKeys.posts.bySlug(slug, language),
          queryFn: () => apiClient.getPublicPostBySlug(slug),
          staleTime: 60 * 1000,
        });
        return mapBackendPost(bPost, settings, defaultCategoryId, language);
      } catch {
        return null;
      }
    },
    [language, queryClient, settings, defaultCategoryId],
  );

  const fetchPostById = useCallback(
    async (id: string): Promise<Post | null> => {
      if (Number.isNaN(Number(id))) return null;
      try {
        apiClient.setLanguage(language);
        const bPost = await queryClient.fetchQuery({
          queryKey: queryKeys.posts.byId(id, language),
          queryFn: () => apiClient.getAdminPostById(id),
          staleTime: 30 * 1000,
        });
        return mapBackendPost(bPost, settings, defaultCategoryId, language);
      } catch {
        return null;
      }
    },
    [language, queryClient, settings, defaultCategoryId],
  );

  return {
    posts,
    isLoadingPosts: postsQuery.isLoading,
    refetchPosts: postsQuery.refetch,
    queryPublicPosts,
    fetchPostBySlug,
    fetchPostById,
    createPostAsync: createPostMutation.mutateAsync,
    updatePostAsync: (id: string, changes: Partial<Post>) =>
      updatePostMutation.mutateAsync({ id, changes }),
    deletePostAsync: deletePostMutation.mutateAsync,
    togglePublishPostAsync: (id: string, nextPublish: boolean) =>
      togglePublishMutation.mutateAsync({ id, nextPublish }),
    bulkUpdatePostsAsync: (
      ids: string[],
      action: 'publish' | 'draft' | 'delete',
    ) => bulkUpdateMutation.mutateAsync({ ids, action }),
    recordPostView: (slug: string, referrer?: string) =>
      recordViewMutation.mutateAsync({ slug, referrer }),
  };
}

export function usePostBySlug(
  slug: string | undefined,
  settings: BlogSettings,
  defaultCategoryId: string,
) {
  const { language } = useLanguage();

  const query = useQuery<BackendPost>({
    queryKey: queryKeys.posts.bySlug(slug ?? '', language),
    queryFn: () => {
      apiClient.setLanguage(language);
      return apiClient.getPublicPostBySlug(slug!);
    },
    enabled: Boolean(slug),
    staleTime: 60 * 1000,
  });

  const post: Post | null = useMemo(() => {
    if (!query.data) return null;
    return mapBackendPost(query.data, settings, defaultCategoryId, language);
  }, [query.data, settings, defaultCategoryId, language]);

  return {
    ...query,
    post,
  };
}
