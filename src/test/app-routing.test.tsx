import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the protected customer discovery route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/customer/home");

    expect(matches.at(-1)?.fullPath).toBe("/customer/home");
  });

  it("matches a customer product detail route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/customer/product/123e4567-e89b-12d3-a456-426614174000");

    expect(matches.at(-1)?.routeId).toBe("/_authenticated/customer/product/$productId");
  });

  it("matches the protected entrepreneur dashboard", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/entrepreneur/shop");

    expect(matches.at(-1)?.fullPath).toBe("/entrepreneur/shop");
  });
});
