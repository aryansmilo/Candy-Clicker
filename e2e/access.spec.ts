import { test, expect } from "./browser";
test("pointer, options, keyboard fallback, escape restores focus and no click-through", async ({
  page,
}) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Options").click();
  await page.getByLabel("Screen reader mode").check();
  await page.getByLabel("Mute all sounds").check();
  await page.keyboard.press("Escape");
  await button("Info").click();
  for (let i = 0; i < 10; i++)
    await page.getByRole("button", { name: /Accessible speed medal/ }).click();
  await expect(
    page.getByRole("button", { name: /Accessible speed medal/ }),
  ).toBeDisabled();
  const center = await page.locator("#candy").boundingBox();
  await page.mouse.click(
    center!.x + center!.width / 2,
    center!.y + center!.height / 2,
  );
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Info")).toBeFocused();
  await expect(page.locator(".game-counter")).toHaveText("0 candies");
  await page.keyboard.press("Control+s");
  const g = await page.evaluate(
    () => JSON.parse(localStorage.getItem("candy.clicker")!).data,
  );
  expect(g.flags.rapid).toBe(true);
  expect(g.run.manualClicks).toBe("0");
  await page.reload();
  await button("Options").click();
  await expect(page.getByLabel("Screen reader mode")).toBeChecked();
  await expect(page.getByLabel("Mute all sounds")).toBeChecked();
});
test("limited WebView fallback keeps one live writer without Web Locks", async ({
  context,
  page,
}) => {
  await context.addInitScript(() =>
    Object.defineProperty(navigator, "locks", { value: undefined }),
  );
  await page.goto("/");
  await page.locator("#candy").click();
  await page.keyboard.press("Control+s");
  const other = await context.newPage();
  await other.goto("/");
  const take = other.getByRole("button", { name: /Take over/ });
  await expect(take).toBeVisible();
  await page.locator("#candy").click();
  await take.click();
  await expect(take).toHaveCount(0);
  await expect(other.locator(".game-counter")).toHaveText("2 candies");
  await other.locator("#candy").click();
  await expect(other.locator(".game-counter")).toHaveText("3 candies");
  await page.bringToFront();
  await expect(page.getByRole("button", { name: /Take over/ })).toBeVisible();
});
test("storage events allow takeover when BroadcastChannel is blocked", async ({
  context,
  page,
}) => {
  await context.addInitScript(() =>
    Object.defineProperty(window, "BroadcastChannel", { value: undefined }),
  );
  await page.goto("/");
  await page.locator("#candy").click();
  const other = await context.newPage();
  await other.goto("/");
  const take = other.getByRole("button", { name: /Take over/ });
  await expect(take).toBeVisible();
  await page.locator("#candy").click();
  await take.click();
  await expect(take).toHaveCount(0);
  await expect(other.locator(".game-counter")).toHaveText("2 candies");
  await expect(page.getByRole("button", { name: /Take over/ })).toBeVisible();
});
test("200 percent layout zoom equivalent: store controls and dialog remain reachable", async ({
  page,
}) => {
  await page.goto("/");
  // Chrome: 1812 × 868 physical pixels at effective DPR 2, 906 × 434 CSS pixels.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 906,
    height: 434,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await page.getByRole("button", { name: "Store", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Buy", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Max", exact: true }),
  ).toBeInViewport();
  const language = page.getByRole("button", { name: "Change language" });
  // Check the actual hit area: intersection ratios round fractional transforms.
  const hit = (await language.boundingBox())!;
  expect(hit.height).toBeGreaterThanOrEqual(44);
  expect(hit.y).toBeGreaterThanOrEqual(0);
  expect(hit.x).toBeGreaterThanOrEqual(0);
  expect(hit.y + hit.height).toBeLessThanOrEqual(434);
  expect(hit.x + hit.width).toBeLessThanOrEqual(906);
  await language.click();
  await expect(page.getByRole("button", { name: "Español" })).toBeInViewport();
});
test("subdirectory iframe loads the production sprite and does not take host shortcuts", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("requestfailed", (r) => failures.push(r.url()));
  await page.goto("/embed.html");
  const game = page.frameLocator("iframe");
  await game.locator("#candy").click();
  await expect(game.locator(".game-counter")).toHaveText("1 candy");
  expect(
    await game
      .locator("#candy img")
      .evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBe(1254);
  await page.keyboard.press("Control+o");
  await expect(game.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("iframe").evaluate((el) => (el.style.width = "360px"));
  await game.getByRole("button", { name: "Store", exact: true }).click();
  await expect(
    game.getByRole("button", { name: "Buy", exact: true }),
  ).toBeVisible();
  expect(failures).toEqual([]);
});
