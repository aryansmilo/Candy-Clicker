import { test, expect } from "./browser";
import type { Page } from "@playwright/test";
import type { Game } from "../src/state";

// Start from a non-game resource so there is no previous pagehide save to race.
// No fixture helper or development command is exposed in the production bundle.
async function seed(page: Page) {
  await page.clock.install({ time: new Date("2026-06-01T09:00:00Z") });
  await page.goto("/producers.json");
  await page.evaluate(async () => {
    const moduleAt = (path: string) => import(path);
    const { initial, earn } = await moduleAt("/src/state.ts");
    const { recalc } = await moduleAt("/src/engine.ts");
    const { encode, decode } = await moduleAt("/src/save.ts");
    const g: Game = initial();
    earn(g, "1e14");
    for (const i of [2, 4, 5, 6, 7]) {
      g.owned[i] = 1;
      if (i > 4) g.levels[i] = 1;
    }
    g.activities.age = 23 * 3600000;
    g.activities.variant = 0;
    g.activities.lab.magic = 40;
    g.streams.magic = 123456;
    g.events.stock = [8, 8, 8];
    g.events.tickets = [1, 2, 3].map((quantity) => ({
      recipe: 0,
      route: 0,
      quantity,
    }));
    recalc(g);
    g.notes = [];
    const data = encode(g);
    decode(data);
    localStorage.setItem("candy.clicker", data);
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Make candy" })).toBeVisible();
}
const strip = (page: Page, name: string) =>
  page.locator(".strip").filter({ hasText: name });
async function activity(page: Page, machine: string, title: string) {
  await strip(page, machine)
    .getByRole("button", { name: "Activity", exact: true })
    .click();
  const panel = page.getByRole("dialog", { name: title });
  await expect(panel).toBeVisible();
  return panel;
}
async function snapshot(page: Page): Promise<Game> {
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+s");
  return page.evaluate(
    () => JSON.parse(localStorage.getItem("candy.clicker")!).data,
  );
}

test.describe("Workshop activities", () => {
  const errors = new Map<Page, string[]>();
  test.beforeEach(async ({ page }) => {
    errors.set(page, []);
    page.on("pageerror", (e) => errors.get(page)?.push(e.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.get(page)?.push(message.text());
    });
    await seed(page);
  });
  test.afterEach(async ({ page }) => {
    expect(errors.get(page)).toEqual([]);
    errors.delete(page);
    await page.clock.setSystemTime(new Date());
  });
  test("ripe crystal unlocks a terrace and plants mature while the drawer is closed", async ({
    page,
  }) => {
    await page.locator(".crystal").click();
    await page.getByRole("button", { name: "Harvest safely" }).click();
    await expect(page.getByRole("dialog")).toContainText("Plain +1");
    await page.keyboard.press("Escape");
    await strip(page, "Berry Terrace")
      .getByRole("button", { name: /^\+1 Lv/ })
      .click();
    await page
      .getByRole("alertdialog", { name: "Spend crystals: 1?" })
      .getByRole("button", { name: "Confirm" })
      .click();
    await expect(strip(page, "Berry Terrace")).toContainText("Lv 1");
    const garden = await activity(page, "Berry Terrace", "Patchwork Garden");
    await garden.getByRole("button", { name: /^Plant ·/ }).click();
    await expect(
      garden.getByRole("button", { name: /Plot 1 · Mallow · Growing/ }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    for (let i = 0; i < 3; i++) await page.clock.fastForward(16000);
    await activity(page, "Berry Terrace", "Patchwork Garden");
    await expect(
      garden.getByRole("button", { name: /Plot 1 · Mallow · Mature/ }),
    ).toBeVisible();
    await garden.getByRole("button", { name: "Harvest mature" }).click();
    const saved = await snapshot(page);
    expect(saved.activities.crystals).toBe(0);
    expect(saved.levels[2]).toBe(1);
    expect(saved.life.matureHarvests).toBe("1");
    await page.reload();
    await expect(strip(page, "Berry Terrace")).toContainText("0 mature");
  });
  test("buy and resell commodities, improve the desk and take one advance", async ({
    page,
  }) => {
    const market = await activity(page, "Praline Exchange", "Praline Exchange");
    await market.getByRole("button", { name: "10", exact: true }).click();
    await market.getByRole("button", { name: /^Buy 10 / }).click();
    await expect(market.getByText("10/100", { exact: true })).toBeVisible();
    await market.getByRole("button", { name: /^Sell 10 / }).click();
    await market.getByRole("button", { name: /^Office 0/ }).click();
    await market.getByRole("button", { name: /^Brokers 0/ }).click();
    const advance = market.getByRole("button", { name: /^×1.5/ });
    const question = page.getByRole("alertdialog", {
      name: /^Take this advance\?/,
    });
    await advance.click();
    await expect(question).toBeVisible();
    await expect(question).toHaveCSS("font-family", /Albert Sans/);
    await page.keyboard.press("Escape");
    await expect(question).toHaveCount(0);
    await expect(advance).toBeFocused();
    await advance.click();
    await question.getByRole("button", { name: "Confirm" }).click();
    await expect(market.getByRole("button", { name: /^×2 / })).toBeDisabled();
    const saved = await snapshot(page);
    expect(saved.activities.market.stocks[0].lots).toEqual([]);
    expect(saved.activities.market.net).toBe("-12");
    expect(saved.activities.market.loan?.index).toBe(0);
    expect(saved.activities.market.brokers).toBe(1);
    expect(saved.life.officeTier).toBe("1");
  });
  test("place one spirit by dragging, finish a trio and cast a spell only once", async ({
    page,
  }) => {
    const room = await activity(page, "Aroma Counter", "Blending Room");
    await room
      .getByRole("button", { name: /Cinnamon/ })
      .dragTo(room.getByRole("button", { name: /Strong/ }));
    await expect(room.getByRole("button", { name: /Strong/ })).toContainText(
      "Cinnamon",
    );
    for (const [spirit, slot] of [
      ["Lilac", "Medium"],
      ["Clove", "Mild"],
    ]) {
      await room.getByRole("button", { name: new RegExp(spirit) }).click();
      await room.getByRole("button", { name: new RegExp(slot) }).click();
    }
    await expect(room).toContainText("1/84");
    await page.keyboard.press("Escape");
    const lab = await activity(page, "Fizz Lab", "Spellbook");
    const cast = lab.getByRole("button", { name: /Fondant fountain/ });
    await cast.focus();
    await page.keyboard.press("Enter");
    await expect(cast).toBeDisabled();
    await expect(lab).toContainText("Casts 1");
    const saved = await snapshot(page);
    expect(saved.life.casts).toBe("1");
    expect(saved.life.successes).toBe("1");
    expect(saved.activities.aroma.slots).toEqual([0, 1, 2]);
    expect(saved.activities.aroma.charges).toBe(0);
    await page.reload();
    await activity(page, "Fizz Lab", "Spellbook");
    await expect(cast).toBeDisabled();
    await expect(lab).toContainText("Casts 1");
  });
  test("learn a recipe, pay three tickets, collect a postcard and reopen the album", async ({
    page,
  }) => {
    const open = () =>
      strip(page, "Ribbon Press")
        .getByRole("button", { name: "Orders" })
        .click();
    await open();
    const panel = page.getByRole("dialog", { name: "Orders & routes" });
    for (const ingredient of ["Berry", "Mint", "Citrus"])
      await panel
        .getByRole("button", { name: new RegExp("^" + ingredient + " ×") })
        .click();
    await expect(panel).toContainText("New recipe!");
    await panel.getByRole("button", { name: "Mix", exact: true }).click();
    await expect(panel).toContainText("recipe book · 1/12");
    for (let step = 0; step < 3; step++) {
      const pending = panel.locator(".event-card").filter({
        has: page.locator("b").filter({ hasText: "Peach Pier " + step + "/3" }),
      });
      await pending
        .getByRole("button", { name: "Deliver", exact: true })
        .first()
        .click();
    }
    await panel.locator("summary").filter({ hasText: "Postcards" }).click();
    await expect(panel.locator(".ev-album")).toContainText("Peach Pier ×1");
    const saved = await snapshot(page);
    expect(saved.events.stock).toEqual([1, 1, 1]);
    expect(saved.events.postcards[0]).toBe(1);
    expect(saved.life.ordersFilled).toBe("3");
    expect(saved.life.spent).toBe("6000");
    expect(saved.flags.special).toBe(true);
    await page.reload();
    await open();
    await panel.locator("summary").filter({ hasText: "Postcards" }).click();
    await expect(panel.locator(".ev-album")).toContainText(
      "The gulls traded a pearl",
    );
  });
});
