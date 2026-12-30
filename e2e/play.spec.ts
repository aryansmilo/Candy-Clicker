import { test, expect } from "./browser";
import type { Page } from "@playwright/test";
import type { Game } from "../src/state";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const folder = "docs/screenshots";
const shot = (p: Page, id: string) =>
  p.screenshot({ path: folder + "/" + id + ".png", animations: "disabled" });
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const errors = new Map<Page, string[]>();
test.beforeEach(async ({ page }) => {
  mkdirSync(folder, { recursive: true });
  errors.set(page, []);
  page.on("pageerror", (e) => errors.get(page)?.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.get(page)?.push(e.text());
  });
  page.on("requestfailed", (r) => errors.get(page)?.push(r.url()));
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
  errors.delete(page);
});
async function fixture(page: Page, stage: string) {
  await page.clock.install({ time: new Date("2026-06-11T11:00:00Z") });
  if (stage === "reference")
    await page.clock.pauseAt(new Date("2026-06-11T11:01:00Z"));
  await page.goto("/producers.json");
  await page.evaluate(async (stage) => {
    const path = "/src/state.ts";
    const { initial, earn, click, buy, advance, encode, notify, recalc } =
      await import(path);
    const g: Game = initial(Date.now() - (stage === "reference" ? 40000 : 0));
    if (stage === "reference") {
      for (let i = 0; i < 15; i++) click(g);
      buy(g, 0);
      advance(g, 40000);
      for (let i = 0; i < 36; i++) click(g);
      g.events.news = 0;
      g.notes = [];
      notify(g, "Sweet start!", "You made your first candy.");
      notify(g, "Back up your save!", "Export your progress in Options.");
    } else if (stage === "late") {
      earn(g, "1e42");
      g.owned = g.owned.map((_, i) => 45 - i);
      g.levels = g.levels.map(() => 3);
      g.activities.crystals = 12;
      g.activities.variant = 1;
      g.activities.age = 36000000;
      recalc(g);
      g.notes = [];
    }
    localStorage.setItem("candy.clicker", encode(g));
  }, stage);
  await page.goto("/");
  await expect(page.locator("#candy")).toBeVisible();
  await page
    .locator("#candy img")
    .evaluate((img: HTMLImageElement) => img.decode());
}
test("approved fixture: sparse center, live amounts and responsive geometry", async ({
  page,
}) => {
  await fixture(page, "reference");
  const capture = await shot(page, "reference-1813");
  // Static samples only: ignore the counters, moving flakes, particles,
  // timers, messages and headlines. Geometry is asserted separately.
  const deltas = await page.evaluate(
    async (images) => {
      const samples = await Promise.all(
        images.map(async (src) => {
          const img = new Image();
          img.src = "data:image/png;base64," + src;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(img, 0, 0);
          return [
            [620, 210, 810, 430],
            [1580, 425, 195, 315],
            [300, 3, 1100, 20],
            [200, 350, 120, 68],
          ].map(([x, y, w, h]) => {
            const data = ctx.getImageData(x, y, w, h).data;
            const rgb = [0, 0, 0];
            for (let i = 0; i < data.length; i += 4)
              for (let k = 0; k < 3; k++) rgb[k] += data[i + k] / (w * h);
            return rgb;
          });
        }),
      );
      return samples[0].map((rgb, i) =>
        Math.round(
          Math.max(...rgb.map((n, j) => Math.abs(n - samples[1][i][j]))),
        ),
      );
    },
    [
      capture.toString("base64"),
      readFileSync("reference/desktop.png").toString("base64"),
    ],
  );
  console.log("Masked mean RGB deltas (paper/store/bar/candy)", deltas);
  for (const delta of deltas) expect(delta).toBeLessThan(24);
  await expect(page.locator(".game-counter")).toHaveText("40 candies");
  await expect(page.locator(".row")).toHaveCount(3);
  await expect(page.locator(".locked")).toHaveCount(2);
  await expect(page.locator(".strip")).toHaveCount(0);
  await expect(page.locator(".perk")).toHaveCount(3);
  const box = await page.locator("#candy").boundingBox();
  expect(Math.abs(box!.x + box!.width / 2 - 267)).toBeLessThan(36);
  expect(Math.abs(box!.y + box!.height / 2 - 383)).toBeLessThan(17);
  expect(
    Math.abs((await page.locator(".store").boundingBox())!.x - 1525),
  ).toBeLessThan(18);
  for (const [w, h] of [
    [1920, 1080],
    [1366, 768],
    [1024, 768],
    [390, 844],
    [360, 800],
    [844, 390],
    [906, 434],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    expect(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
    await shot(page, "reference-" + w);
    if (w < 801 || h < 490) {
      await button(page, "Store").click();
      await expect(button(page, "Buy")).toBeInViewport();
      await expect(page.locator(".trade").first()).toBeInViewport();
      await shot(page, "store-" + w);
      await button(page, "Play").click();
    }
  }
  await page.clock.resume();
});
test("late game, garden, reset safeguards, star purchase, Fresh Batch and recovery", async ({
  page,
}) => {
  await fixture(page, "late");
  await shot(page, "late");
  await page
    .locator(".strip")
    .filter({ hasText: "Berry Terrace" })
    .getByText("Activity")
    .click();
  await shot(page, "garden");
  await page.keyboard.press("Escape");
  await button(page, "Legacy").click();
  await page.getByRole("button", { name: /Prestige reset/ }).click();
  await button(page, "Cancel").click();
  await expect(page.locator(".game-counter")).not.toHaveText("0 candies");
  await page.getByRole("button", { name: /Prestige reset/ }).click();
  await button(page, "Confirm reset").click();
  await expect(page.locator(".game-counter")).toHaveText("0 candies");
  await button(page, "Legacy").click();
  await page.getByRole("button", { name: /Sky map/ }).click();
  await shot(page, "sky");
  await button(page, "Buy · 1 ★").click();
  await expect(button(page, "Owned · 1 ★")).toBeVisible();
  await button(page, "← Legacy").click();
  await button(page, "Enter Fresh Batch").click();
  await button(page, "Confirm reset").click();
  await page.reload();
  await expect(button(page, "Legacy")).toBeVisible();
  const data = await page.evaluate(
    () => JSON.parse(localStorage.getItem("candy.clicker")!).data,
  );
  expect(data.fresh).toBe(true);
  expect(data.perks).toEqual([]);
  expect(data.ever).toContain("perk.sky.01");
  await page.clock.setSystemTime(new Date());
});
test("mouse, keyboard, fast input, rename, focus, stats filters, selling, reload and language", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#candy")).toBeVisible();
  await shot(page, "fresh");
  const candy = page.locator("#candy");
  await candy.click();
  await candy.press("Enter");
  await candy.press("Space");
  await expect(page.locator(".game-counter")).toHaveText("3 candies");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.locator(".game-counter")).toHaveText("4 candies");
  await candy.click({ clickCount: 11 });
  await expect(page.locator(".game-counter")).toHaveText("15 candies");
  await page.locator(".trade").first().click();
  await expect(button(page, "Twin Twist")).toBeVisible();
  await page.keyboard.down("Control");
  await expect(page.locator(".trade").first()).toContainText("351");
  await page.keyboard.up("Control");
  await button(page, "Sell").click();
  await expect(page.locator(".trade").first()).toContainText("4");
  await page.locator(".trade").first().click();
  await expect(page.locator(".game-counter")).toHaveText("4 candies");
  await button(page, "Pixie's Candy Shop").click();
  await page.locator("dialog input").fill("  Pixie's Pantry  ");
  await button(page, "Confirm").click();
  await expect(button(page, "Pixie's Pantry")).toBeFocused();
  await button(page, "Stats").click();
  await button(page, "Achievements").click();
  await page.getByLabel("Search achievements").fill("First Hand");
  await page.getByLabel("Status", { exact: true }).selectOption("yes");
  await expect(page.locator("dialog")).toContainText("First Hand");
  await shot(page, "stats");
  await page.keyboard.press("Escape");
  await expect(button(page, "Stats")).toBeFocused();
  await button(page, "Change language").click();
  await button(page, "Español").click();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(button(page, "Hacer dulce")).toBeVisible();
  await expect(button(page, "Pixie's Pantry")).toBeVisible();
});
test.describe("touch input", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 800 },
    deviceScaleFactor: 1,
  });
  test("one tap per touch and phone navigation", async ({ page }) => {
    await page.goto("/");
    await page.locator("#candy").tap();
    await expect(page.locator(".game-counter")).toHaveText("1 candy");
    await button(page, "More").tap();
    await button(page, "Options").tap();
    await shot(page, "phone-options");
    await button(page, "Close").tap();
    await button(page, "Workshop").tap();
    await expect(button(page, "Legacy")).toBeVisible();
  });
});

test("Phase 2 preserves the reference geometry on desktop, tablet and phone", async ({
  page,
}) => {
  await fixture(page, "reference");
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const dir = "docs/phase-2";
  const before = JSON.parse(readFileSync(dir + "/before/layout.json", "utf8"));
  const after: {
    width: number;
    page: string;
    candy: number[];
    store: number[];
    bar: number[];
    scroll: number;
    font: string;
  }[] = [];
  mkdirSync(dir + "/after", { recursive: true });
  async function compare(suffix = "") {
    const actual = await page.evaluate((suffix) => {
      const box = (selector: string) => {
        const b = document.querySelector(selector)!.getBoundingClientRect();
        return [b.x, b.y, b.width, b.height];
      };
      return {
        width: innerWidth,
        page: suffix,
        candy: box("#candy"),
        store: box(".store"),
        bar: box(".utility"),
        scroll: document.body.scrollWidth,
        font: getComputedStyle(document.querySelector(".game")!).fontFamily,
      };
    }, suffix);
    expect(actual).toEqual({
      ...before[after.length],
      font: expect.stringMatching(/Albert Sans/),
    });
    after.push(actual);
    await page.screenshot({
      path: dir + "/after/" + actual.width + suffix + ".png",
      animations: "disabled",
    });
  }
  for (const [width, height] of [
    [1920, 1080],
    [1813, 868],
    [1440, 900],
    [1366, 768],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [375, 812],
    [360, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#candy")).toBeVisible();
    await compare();
    if (width <= 800) {
      await button(page, "Store").click();
      await expect(button(page, "Buy")).toBeInViewport();
      await compare("-store");
      await button(page, "Play").click();
    }
    if ([1813, 1024, 390].includes(width)) {
      if (width <= 800) await button(page, "Workshop").click();
      await button(page, "Options").click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await compare("-options");
      await page.keyboard.press("Escape");
      if (width <= 800) await button(page, "Play").click();
    }
  }
  expect(after).toHaveLength(before.length);
  writeFileSync(dir + "/after/layout.json", JSON.stringify(after, null, 2));
  await page.clock.resume();
});
