"use client";

import { useQuery } from "@tanstack/react-query";
import { useAdminQueryScope } from "@/components/admin/admin-query-provider";
import { adminQueryKeys } from "./query-cache";
import { readAdminQuery } from "./query";

export function useAdminQuery<T>(
  resource: string,
  key: unknown,
  url: string,
  parse: (value: unknown) => T,
  staleTime: number,
  enabled = true,
) {
  const scope = useAdminQueryScope();
  return useQuery({
    queryKey: [...adminQueryKeys.resource(scope, resource), key],
    queryFn: ({ signal }) => readAdminQuery(url, parse, signal),
    staleTime,
    enabled,
  });
}
