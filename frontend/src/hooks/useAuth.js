import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { queryKeys } from "../constants/queryKeys";
import { useAuthSessionStore } from "../stores/authSession.store";

export function useMe() {
  const setHydrated = useAuthSessionStore((s) => s.setHydrated);

  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: async () => {
      try {
        return await authApi.getMe();
      } catch (err) {
        if (err?.response?.status === 401) {
          return null;
        }
        throw err;
      } finally {
        setHydrated(true);
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data.user || null);
      queryClient.invalidateQueries({ queryKey: queryKeys.library.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => authApi.register(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data.user || null);
    },
  });
}

export function useGoogleLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credential) => authApi.googleLogin(credential),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data.user || null);
      queryClient.invalidateQueries({ queryKey: queryKeys.library.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.auth.me(), null);
      queryClient.removeQueries({ queryKey: queryKeys.library.all });
      queryClient.removeQueries({ queryKey: queryKeys.playlists.mine() });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => authApi.updateProfile(payload),
    onSuccess: (data) => {
      if (data?.user) {
        queryClient.setQueryData(queryKeys.auth.me(), data.user);
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      }
    },
  });
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => authApi.updatePreferences(payload),
    onSuccess: (data) => {
      if (data?.user) {
        queryClient.setQueryData(queryKeys.auth.me(), data.user);
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      }
    },
  });
}

export function useBecomeArtist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.becomeArtist(),
    onSuccess: (data) => {
      if (data?.user) {
        queryClient.setQueryData(queryKeys.auth.me(), data.user);
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      }
    },
  });
}
