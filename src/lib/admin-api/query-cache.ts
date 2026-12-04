import { QueryCache, QueryClient } from "@tanstack/react-query";
import { AdminQueryError } from "./query";

export const adminQueryKeys = {
  all: (scope: string) => ["admin", scope] as const,
  resource: (scope: string, resource: string) =>
    ["admin", scope, resource] as const,
};

export const adminStaleTime = {
  inventory: 15_000,
  movements: 30_000,
  products: 15_000,
  product: 15_000,
  categories: 5 * 60_000,
};

export function createAdminQueryClient(onUnauthorized?: () => void) {
  const client = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof AdminQueryError && error.status === 401) {
          client.clear();
          onUnauthorized?.();
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: false,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });
  return client;
}

export async function invalidateAdminResources(
  client: QueryClient,
  scope: string,
  resources: readonly string[],
) {
  await Promise.all(
    resources.map((resource) =>
      client.invalidateQueries({
        queryKey: adminQueryKeys.resource(scope, resource),
      }),
    ),
  );
}
