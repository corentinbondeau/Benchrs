/**
 * Cache Layer
 * React Query configuration for server state management
 */

import { useQuery, useMutation, useQueryClient, QueryClient } from '@tanstack/react-query';
import type { UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';

export const QUERY_KEYS = {
  // Auth
  auth: () => ['auth'] as const,
  user: (userId: string) => ['auth', 'user', userId] as const,

  // Teams
  teams: () => ['teams'] as const,
  team: (teamId: string) => ['teams', teamId] as const,
  teamMembers: (teamId: string) => ['teams', teamId, 'members'] as const,

  // Clubs
  clubs: () => ['clubs'] as const,
  club: (clubId: string) => ['clubs', clubId] as const,
  clubTeams: (clubId: string) => ['clubs', clubId, 'teams'] as const,
  clubMembers: (clubId: string) => ['clubs', clubId, 'members'] as const,

  // Events
  events: () => ['events'] as const,
  event: (eventId: string) => ['events', eventId] as const,
  eventAvailability: (eventId: string) => ['events', eventId, 'availability'] as const,
  eventStats: (eventId: string) => ['events', eventId, 'stats'] as const,
  eventPrep: (eventId: string) => ['events', eventId, 'prep'] as const,

  // Chat
  messages: (teamId: string, channelId: string) =>
    ['chat', teamId, channelId, 'messages'] as const,
  notifications: (userId: string) => ['notifications', userId] as const,

  // Admin
  licences: (clubId: string) => ['admin', clubId, 'licences'] as const,
  certificates: (clubId: string) => ['admin', clubId, 'certificates'] as const,
  transactions: (clubId: string) => ['admin', clubId, 'transactions'] as const,
} as const;

export interface CacheConfig {
  staleTime?: number;
  cacheTime?: number;
  retry?: number;
  retryDelay?: number;
}

export const DEFAULT_CACHE_CONFIG: CacheConfig = {
  staleTime: 1000 * 60 * 5, // 5 minutes
  cacheTime: 1000 * 60 * 10, // 10 minutes
  retry: 3,
  retryDelay: 1000,
};

/**
 * Global Query Client Instance
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: DEFAULT_CACHE_CONFIG.staleTime,
      gcTime: DEFAULT_CACHE_CONFIG.cacheTime,
      retry: DEFAULT_CACHE_CONFIG.retry,
    },
  },
});

export const CACHE_TIMES = {
  INSTANT: 0,
  SHORT: 1000 * 60, // 1 min
  MEDIUM: 1000 * 60 * 5, // 5 min
  LONG: 1000 * 60 * 30, // 30 min
  VERY_LONG: 1000 * 60 * 60, // 1 hour
} as const;

/**
 * Custom hooks for React Query
 */

export function useCustomQuery<T>(
  key: readonly unknown[],
  queryFn: () => Promise<T>,
  options?: UseQueryOptions<T>
) {
  return useQuery({
    queryKey: key,
    queryFn,
    staleTime: DEFAULT_CACHE_CONFIG.staleTime,
    gcTime: DEFAULT_CACHE_CONFIG.cacheTime,
    retry: DEFAULT_CACHE_CONFIG.retry,
    ...options,
  });
}

export function useCustomMutation<TData, TError = unknown, TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: UseMutationOptions<TData, TError, TVariables>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    ...options,
  });
}

/**
 * Cache invalidation utilities
 */
export async function invalidateQuery(
  queryClient: any,
  key: readonly unknown[]
): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: key });
}

export async function invalidateQueries(
  queryClient: any,
  keys: readonly unknown[][]
): Promise<void> {
  await Promise.all(
    keys.map((key) => queryClient.invalidateQueries({ queryKey: key }))
  );
}

export function refetchQuery(
  queryClient: any,
  key: readonly unknown[]
): Promise<void> {
  return queryClient.refetchQueries({ queryKey: key });
}
