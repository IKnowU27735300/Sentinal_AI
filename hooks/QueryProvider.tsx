import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5000,
      gcTime: 30000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Conditionally render devtools only in development
function DevtoolsWrapper({ children }: { children: React.ReactNode }) {
  if (import.meta.env.DEV) {
    // Dynamic import for devtools to avoid bundling in production
    const Devtools = React.lazy(() =>
      import('@tanstack/react-query-devtools').then(module => ({
        default: module.ReactQueryDevtools,
      }))
    );
    return (
      <React.Suspense fallback={children}>
        {children}
        <Devtools initialIsOpen={false} />
      </React.Suspense>
    );
  }
  return <>{children}</>;
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <DevtoolsWrapper>{children}</DevtoolsWrapper>
    </QueryClientProvider>
  );
}

export { queryClient };