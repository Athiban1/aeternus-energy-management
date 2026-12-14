import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Result } from '../types';
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15000, refetchOnWindowFocus: false } },
});
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<Result<T>> {
  const response = await fetch(`/api/v1${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...options.headers,
    },
  });
  const data = await response
    .json()
    .catch(() => ({ message: 'The server returned an unexpected response.' }));
  if (!response.ok)
    throw new ApiError(
      data.errors?.length
        ? data.errors
            .map((e: { field: string; message: string }) => e.field + ': ' + e.message)
            .join('; ')
        : data.message || 'Request failed',
      response.status,
    );
  return data as Result<T>;
}
export function useApi<T>(path: string, enabled = true, refresh = false) {
  return useQuery({
    queryKey: [path],
    queryFn: () => api<T>(path),
    enabled,
    refetchInterval: refresh ? 60000 : false,
  });
}
export function useSave<T>(path: string, method = 'POST', onSuccess?: () => void) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: T) => api(path, { method, body: JSON.stringify(body) }),
    onSuccess: () => {
      void cache.invalidateQueries();
      toast.success('Changes saved');
      onSuccess?.();
    },
    onError: (error: Error) => toast.error(error.message),
  });
}
export function qs(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined && v !== '') params.set(k, String(v));
  });
  return params.toString();
}
