import { describe, expect, it, vi } from "vitest";
import { QueryObserver } from "@tanstack/react-query";
import {
  adminQueryKeys,
  createAdminQueryClient,
  invalidateAdminResources,
} from "../../src/lib/admin-api/query-cache";
import { AdminQueryError } from "../../src/lib/admin-api/query";

describe("admin query cache", () => {
  it("refetches active stock queries immediately after adjustment invalidation", async () => {
    const client = createAdminQueryClient();
    const queryFn = vi
      .fn()
      .mockResolvedValueOnce({ quantityAvailable: 20 })
      .mockResolvedValueOnce({ quantityAvailable: 18 });
    const queryKey = [
      ...adminQueryKeys.resource("owner", "inventory"),
      { page: 1 },
    ];
    await client.fetchQuery({ queryKey, queryFn });
    const observer = new QueryObserver(client, { queryKey, queryFn });
    const unsubscribe = observer.subscribe(() => {});
    await invalidateAdminResources(client, "owner", [
      "inventory",
      "movements",
      "products",
      "product",
    ]);
    expect(client.getQueryData(queryKey)).toEqual({ quantityAvailable: 18 });
    expect(queryFn).toHaveBeenCalledTimes(2);
    unsubscribe();
    client.clear();
  });
  it("reuses fresh responses and deduplicates concurrent requests", async () => {
    const client = createAdminQueryClient();
    const queryFn = vi.fn(async () => ({ quantityAvailable: 20 }));
    const options = {
      queryKey: [...adminQueryKeys.resource("owner", "product"), "id"],
      queryFn,
      staleTime: 15_000,
    };
    await Promise.all([client.fetchQuery(options), client.fetchQuery(options)]);
    await client.fetchQuery(options);
    expect(queryFn).toHaveBeenCalledTimes(1);
    client.clear();
  });
  it("invalidates stock consumers across filters without affecting another user or categories", async () => {
    const client = createAdminQueryClient();
    const resources = ["inventory", "movements", "products", "product"];
    const affected = resources.flatMap((resource) => [
      [...adminQueryKeys.resource("owner", resource), { page: 1 }],
      [...adminQueryKeys.resource("owner", resource), { page: 2 }],
    ]);
    const otherUser = [
      ...adminQueryKeys.resource("viewer", "inventory"),
      { page: 1 },
    ];
    const categories = adminQueryKeys.resource("owner", "categories");
    for (const key of [...affected, otherUser, categories])
      client.setQueryData(key, { value: 1 });
    await invalidateAdminResources(client, "owner", resources);
    for (const key of affected)
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(otherUser)?.isInvalidated).toBe(false);
    expect(client.getQueryState(categories)?.isInvalidated).toBe(false);
    client.clear();
  });
  it("does not treat failed fetches as fresh successful data", async () => {
    const client = createAdminQueryClient();
    const queryFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ value: 2 });
    const options = {
      queryKey: adminQueryKeys.resource("owner", "inventory"),
      queryFn,
    };
    await expect(client.fetchQuery(options)).rejects.toThrow("offline");
    await expect(client.fetchQuery(options)).resolves.toEqual({ value: 2 });
    expect(queryFn).toHaveBeenCalledTimes(2);
    client.clear();
  });
  it("clears cached data when the session expires", async () => {
    const onUnauthorized = vi.fn();
    const client = createAdminQueryClient(onUnauthorized);
    client.setQueryData(adminQueryKeys.resource("owner", "products"), {
      private: true,
    });
    await expect(
      client.fetchQuery({
        queryKey: ["unauthorized"],
        queryFn: async () => {
          throw new AdminQueryError(401, "expired");
        },
      }),
    ).rejects.toThrow("expired");
    expect(client.getQueryCache().getAll()).toHaveLength(0);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
