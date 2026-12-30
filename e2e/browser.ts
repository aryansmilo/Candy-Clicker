import { test as base, expect } from "@playwright/test";
// Serve only the built static files from disk, without a network server.
// The synthetic origin keeps storage disjoint from local preview and real shops.
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route("**/*", (route) => {
      const u = new URL(route.request().url()),
        p = u.pathname.replace(/^\/games\/candy(?=\/)/, "");
      if (p === "/embed.html")
        return route.fulfill({
          contentType: "text/html",
          body: '<!doctype html><iframe title="Candy Clicker" src="/games/candy/" width="100%" height="720" allowfullscreen></iframe>',
        });
      if (u.origin !== "https://shop.test") return route.abort();
      if (p === "/producers.json")
        return route.fulfill({
          contentType: "text/html",
          body: "<!DOCTYPE html><title>Fixture</title>",
        });
      if (["/src/state.ts", "/src/engine.ts", "/src/save.ts"].includes(p))
        return route.fulfill({
          path: "node_modules/.candy-test/fixture.js",
          contentType: "text/javascript",
        });
      if (p === "/") return route.fulfill({ path: "dist/index.html" });
      if (/^\/assets\/[\w.-]+$/.test(p))
        return route.fulfill({ path: "dist" + p });
      return route.abort();
    });
    await use(context);
  },
});
export { expect };
