import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import {
  apiClient,
  type BackendCommentStatus,
} from '../services/apiClient';
import type {
  Comment,
  CommentStatus,
  CommentStatusCounts,
} from '../types/blog';
import {
  mapBackendComment,
  toBackendCommentStatus,
} from '../utils/blogMappers';

export function usePostComments(postId?: string | number) {
  const numericId = postId !== undefined ? Number(postId) : NaN;
  const isValidId = Number.isInteger(numericId) && numericId > 0;

  const query = useQuery<Comment[]>({
    queryKey: queryKeys.comments.byPost(postId ?? ''),
    queryFn: async () => {
      const rows = await apiClient.getPostComments(numericId);
      return rows.map(mapBackendComment);
    },
    enabled: isValidId,
    staleTime: 30 * 1000,
  });

  return {
    ...query,
    comments: query.data ?? [],
  };
}

export function useSubmitComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      postId: string | number;
      parentId?: number | null;
      authorName: string;
      authorEmail: string;
      content: string;
      website?: string;
    }) => {
      const created = await apiClient.submitPostComment(input.postId, {
        parentId: input.parentId,
        authorName: input.authorName,
        authorEmail: input.authorEmail,
        content: input.content,
        website: input.website,
      });
      return mapBackendComment(created);
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.byPost(variables.postId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments.all,
      });
    },
  });
}

export interface AdminCommentsFilter {
  page?: number;
  limit?: number;
  status?: CommentStatus | 'all';
  postId?: number;
  search?: string;
}

export function useAdminComments(
  filter?: AdminCommentsFilter,
  enabled = true,
) {
  const backendStatus: BackendCommentStatus | undefined =
    filter?.status && filter.status !== 'all'
      ? toBackendCommentStatus(filter.status)
      : undefined;

  const queryParams = useMemo(
    () => ({
      page: filter?.page ?? 1,
      limit: filter?.limit ?? 50,
      status: backendStatus,
      postId: filter?.postId,
      search: filter?.search?.trim() || undefined,
    }),
    [filter?.page, filter?.limit, backendStatus, filter?.postId, filter?.search],
  );

  const query = useQuery({
    queryKey: queryKeys.comments.adminList(queryParams),
    queryFn: async () => {
      const res = await apiClient.getAdminComments(queryParams);
      const counts: CommentStatusCounts = {
        total: res.counts?.total ?? res.items.length,
        pending: res.counts?.PENDING ?? 0,
        approved: res.counts?.APPROVED ?? 0,
        rejected: res.counts?.REJECTED ?? 0,
        spam: res.counts?.SPAM ?? 0,
      };
      return {
        items: res.items.map(mapBackendComment),
        pagination: res.pagination,
        counts,
      };
    },
    enabled,
    staleTime: 20 * 1000,
  });

  return {
    ...query,
    comments: query.data?.items ?? [],
    pagination: query.data?.pagination,
    counts: query.data?.counts ?? {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
      spam: 0,
    },
  };
}

export function useCommentMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.comments.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
  };

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CommentStatus }) =>
      apiClient.updateCommentStatus(id, toBackendCommentStatus(status)),
    onSuccess: invalidateAll,
  });

  const replyMutation = useMutation({
    mutationFn: ({
      id,
      content,
      authorName,
      authorAvatar,
    }: {
      id: string;
      content: string;
      authorName?: string;
      authorAvatar?: string | null;
    }) => apiClient.replyToComment(id, { content, authorName, authorAvatar }),
    onSuccess: invalidateAll,
  });

  const bulkModerateMutation = useMutation({
    mutationFn: ({
      ids,
      action,
    }: {
      ids: string[];
      action: 'APPROVE' | 'REJECT' | 'SPAM' | 'DELETE';
    }) =>
      apiClient.bulkModerateComments(
        ids.map(Number).filter((n) => Number.isInteger(n) && n > 0),
        action,
      ),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteComment(id),
    onSuccess: invalidateAll,
  });

  return {
    updateCommentStatus: (id: string, status: CommentStatus) =>
      updateStatusMutation.mutateAsync({ id, status }),
    replyToComment: (
      id: string,
      content: string,
      authorName?: string,
      authorAvatar?: string | null,
    ) => replyMutation.mutateAsync({ id, content, authorName, authorAvatar }),
    bulkModerateComments: (
      ids: string[],
      action: 'APPROVE' | 'REJECT' | 'SPAM' | 'DELETE',
    ) => bulkModerateMutation.mutateAsync({ ids, action }),
    deleteComment: (id: string) => deleteMutation.mutateAsync(id),
    isUpdating:
      updateStatusMutation.isPending ||
      replyMutation.isPending ||
      bulkModerateMutation.isPending ||
      deleteMutation.isPending,
  };
}

export function useComments(options?: {
  postId?: string | number;
  adminFilter?: AdminCommentsFilter;
  enableAdmin?: boolean;
}) {
  const postComments = usePostComments(options?.postId);
  const adminComments = useAdminComments(
    options?.adminFilter,
    Boolean(options?.enableAdmin),
  );
  const submitMutation = useSubmitComment();
  const mutations = useCommentMutations();

  return {
    postComments: postComments.comments,
    isLoadingPostComments: postComments.isLoading,
    adminComments: adminComments.comments,
    adminCounts: adminComments.counts,
    adminPagination: adminComments.pagination,
    isLoadingAdminComments: adminComments.isLoading,
    submitComment: submitMutation.mutateAsync,
    isSubmittingComment: submitMutation.isPending,
    ...mutations,
  };
}
