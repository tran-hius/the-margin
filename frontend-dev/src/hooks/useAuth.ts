import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import { apiClient, type BackendAdminProfile } from '../services/apiClient';

async function fetchCurrentAdmin(): Promise<BackendAdminProfile | null> {
  if (
    !apiClient.getAccessToken() &&
    typeof document !== 'undefined' &&
    document.cookie.includes('vibe_csrf_token=')
  ) {
    await apiClient.tryRefreshToken();
  }

  if (!apiClient.getAccessToken()) {
    return null;
  }

  try {
    return await apiClient.getMe();
  } catch {
    return null;
  }
}

export function useAuth() {
  const queryClient = useQueryClient();

  const authQuery = useQuery<BackendAdminProfile | null>({
    queryKey: queryKeys.auth.me,
    queryFn: fetchCurrentAdmin,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async ({
      email,
      password,
    }: {
      email: string;
      password: string;
    }) => {
      const result = await apiClient.login(email, password);
      return result.admin;
    },
    onSuccess: async (admin) => {
      queryClient.setQueryData(queryKeys.auth.me, admin);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.posts.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.comments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all }),
      ]);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiClient.logout(),
    onSuccess: async () => {
      queryClient.setQueryData(queryKeys.auth.me, null);
      queryClient.removeQueries({ queryKey: queryKeys.analytics.all });
      queryClient.removeQueries({ queryKey: queryKeys.comments.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
    },
  });

  const updateCredentialsMutation = useMutation({
    mutationFn: (data: {
      currentPassword: string;
      email?: string;
      newPassword?: string;
    }) => apiClient.updateAdminCredentials(data),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.auth.me, updated);
    },
  });

  return {
    adminProfile: authQuery.data ?? null,
    isAuthenticated: Boolean(authQuery.data),
    isLoadingAuth: authQuery.isLoading,
    loginAdmin: (email: string, password: string) =>
      loginMutation.mutateAsync({ email, password }),
    logoutAdmin: () => logoutMutation.mutateAsync(),
    updateAdminCredentials: (data: {
      currentPassword: string;
      email?: string;
      newPassword?: string;
    }) => updateCredentialsMutation.mutateAsync(data),
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
  };
}
