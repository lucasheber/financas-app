import { QueryClient } from '@tanstack/react-query';

export const FINANCE_OVERVIEW_QUERY_KEY = ['finance-overview'] as const;
export const AUTH_ME_QUERY_KEY = ['auth-me'] as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30s
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

export async function invalidateFinanceData(): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: FINANCE_OVERVIEW_QUERY_KEY });
}
