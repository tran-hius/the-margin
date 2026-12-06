import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLanguage } from '../context/LanguageContext';
import { initialSettings } from '../data/seedData';
import { queryKeys } from '../lib/queryClient';
import { apiClient } from '../services/apiClient';
import type { BlogSettings, Category, MediaItem, Tag } from '../types/blog';
import {
  localizeBaseSettings,
  mapBackendCategory,
  mapBackendTag,
  normalizeSettings,
} from '../utils/blogMappers';

export function useSettings() {
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  const query = useQuery<BlogSettings>({
    queryKey: queryKeys.settings.all(language),
    queryFn: async () => {
      apiClient.setLanguage(language);
      const data = await apiClient.getSettings();
      return normalizeSettings(data);
    },
    staleTime: 5 * 60 * 1000,
    placeholderData: initialSettings,
  });

  const settings = useMemo(
    () => localizeBaseSettings(query.data ?? initialSettings, language),
    [query.data, language],
  );

  const updateMutation = useMutation({
    mutationFn: async (newSettings: Partial<BlogSettings>) => {
      const current = query.data ?? initialSettings;
      const merged = normalizeSettings({
        ...current,
        ...newSettings,
        socialLinks: {
          ...current.socialLinks,
          ...(newSettings.socialLinks ?? {}),
        },
        seo: {
          ...current.seo,
          ...(newSettings.seo ?? {}),
        },
        about: {
          ...current.about,
          ...(newSettings.about ?? {}),
        },
      });
      const saved = await apiClient.updateSettings(merged);
      return normalizeSettings(saved);
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.settings.all(language), saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const reset = await apiClient.resetSettings();
      return normalizeSettings(reset);
    },
    onSuccess: (reset) => {
      queryClient.setQueryData(queryKeys.settings.all(language), reset);
    },
  });

  return {
    settings,
    isLoadingSettings: query.isLoading,
    updateSettings: updateMutation.mutateAsync,
    resetSettings: resetMutation.mutateAsync,
  };
}

export function useCategories() {
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  const query = useQuery<Category[]>({
    queryKey: queryKeys.categories.all(language),
    queryFn: async () => {
      apiClient.setLanguage(language);
      const rows = await apiClient.getCategories();
      return rows.map(mapBackendCategory);
    },
    staleTime: 5 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: async (data: Omit<Category, 'id'>) => {
      const created = await apiClient.createCategory(data);
      return mapBackendCategory(created);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.categories.all(language),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      changes,
    }: {
      id: string;
      changes: Partial<Category>;
    }) => {
      const updated = await apiClient.updateCategory(id, changes);
      return mapBackendCategory(updated);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.categories.all(language),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteCategory(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.categories.all(language),
      });
    },
  });

  const fetchCategoryById = useCallback(
    async (id: string): Promise<Category | null> => {
      if (Number.isNaN(Number(id))) return null;
      try {
        apiClient.setLanguage(language);
        const cat = await apiClient.getCategoryById(id);
        return mapBackendCategory(cat);
      } catch {
        return null;
      }
    },
    [language],
  );

  return {
    categories: query.data ?? [],
    isLoadingCategories: query.isLoading,
    createCategoryAsync: createMutation.mutateAsync,
    updateCategoryAsync: (id: string, changes: Partial<Category>) =>
      updateMutation.mutateAsync({ id, changes }),
    deleteCategoryAsync: deleteMutation.mutateAsync,
    fetchCategoryById,
  };
}

export function useTags() {
  const { language } = useLanguage();
  const queryClient = useQueryClient();

  const query = useQuery<Tag[]>({
    queryKey: queryKeys.tags.all(language),
    queryFn: async () => {
      apiClient.setLanguage(language);
      const rows = await apiClient.getTags();
      return rows.map(mapBackendTag);
    },
    staleTime: 5 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-');
      const created = await apiClient.createTag({ name: name.trim(), slug });
      return mapBackendTag(created);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tags.all(language),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-');
      const updated = await apiClient.updateTag(id, { name, slug });
      return mapBackendTag(updated);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tags.all(language),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteTag(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tags.all(language),
      });
    },
  });

  return {
    tags: query.data ?? [],
    isLoadingTags: query.isLoading,
    createTagAsync: createMutation.mutateAsync,
    updateTagAsync: (id: string, name: string) =>
      updateMutation.mutateAsync({ id, name }),
    deleteTagAsync: deleteMutation.mutateAsync,
  };
}

export function useMedia() {
  const queryClient = useQueryClient();

  const query = useQuery<MediaItem[]>({
    queryKey: queryKeys.media.all,
    queryFn: async () => {
      const rows = await apiClient.getMediaAssets();
      return rows.map((m) => ({
        id: m.publicId || m.id,
        name: m.name,
        url: m.url,
        size: m.size,
        dimensions: m.dimensions,
        mimeType: m.mimeType,
        createdAt: m.createdAt,
      }));
    },
    staleTime: 2 * 60 * 1000,
  });

  const addMediaMutation = useMutation({
    mutationFn: async (mediaData: Omit<MediaItem, 'id' | 'createdAt'>) => {
      const saved = await apiClient.createMediaAsset({
        name: mediaData.name,
        url: mediaData.url,
        publicId: `med-${Date.now()}`,
        size: mediaData.size,
        dimensions: mediaData.dimensions,
        mimeType: mediaData.mimeType,
      });
      return {
        id: saved.publicId || saved.id,
        name: saved.name,
        url: saved.url,
        size: saved.size,
        dimensions: saved.dimensions,
        mimeType: saved.mimeType,
        createdAt: saved.createdAt,
      };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.media.all });
    },
  });

  const uploadMediaMutation = useMutation({
    mutationFn: async ({
      file,
      customName,
    }: {
      file: File;
      customName?: string;
    }): Promise<MediaItem> => {
      const uploaded = await apiClient.uploadImage(file, customName);
      const sizeKb = (uploaded.bytes / 1024).toFixed(1);
      return {
        id: uploaded.publicId,
        name: uploaded.name || customName?.trim() || file.name,
        url: uploaded.url,
        size: uploaded.size || `${sizeKb} KB`,
        dimensions:
          uploaded.dimensions || `${uploaded.width} × ${uploaded.height}`,
        mimeType: uploaded.mimeType || file.type || `image/${uploaded.format}`,
        createdAt: uploaded.createdAt || new Date().toISOString(),
      };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.media.all });
    },
  });

  const deleteMediaMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteUploadedImage(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.media.all });
    },
  });

  return {
    media: query.data ?? [],
    isLoadingMedia: query.isLoading,
    addMediaAsync: addMediaMutation.mutateAsync,
    uploadMediaFile: (file: File, customName?: string) =>
      uploadMediaMutation.mutateAsync({ file, customName }),
    deleteMediaAsync: deleteMediaMutation.mutateAsync,
  };
}
