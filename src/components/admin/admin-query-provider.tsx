"use client";

import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  createAdminQueryClient,
  invalidateAdminResources,
} from "@/lib/admin-api/query-cache";

const ScopeContext = createContext("");

export function AdminQueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [client] = useState(() =>
    createAdminQueryClient(() => router.replace("/admin/login")),
  );
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === "/admin/login") client.clear();
  }, [client, pathname]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function AdminQueryScope({
  scope,
  children,
}: {
  scope: string;
  children: ReactNode;
}) {
  const client = useQueryClient();
  useEffect(() => {
    client.removeQueries({
      predicate: (query) =>
        query.queryKey[0] === "admin" && query.queryKey[1] !== scope,
    });
  }, [client, scope]);
  return (
    <ScopeContext.Provider value={scope}>{children}</ScopeContext.Provider>
  );
}

export function useAdminQueryScope() {
  return useContext(ScopeContext);
}

export function useInvalidateAdminData() {
  const client = useQueryClient();
  const scope = useAdminQueryScope();
  return (resources: readonly string[]) =>
    invalidateAdminResources(client, scope, resources);
}
