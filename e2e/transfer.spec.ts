import { readFile } from "node:fs/promises";
import { test, expect } from "./browser";
import type { Page } from "@playwright/test";

// Only Playwright's fresh, per-test nonpersistent contexts. No connection to a
// user's browser, filesystem profile, or existing Candy Clicker session.
test.use({
  viewport: { width: 1366, height: 768 },
  acceptDownloads: true,
  reducedMotion: "reduce",
});
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const bank = (p: Page) => p.locator(".game-counter");
const field = (p: Page) => p.getByLabel("Save code or JSON");
const candy = (p: Page) => p.locator("#candy");
const preview = (p: Page) => p.getByRole("group", { name: "Import preview" });
async function launch(p: Page) {
  await p.goto("/");
  await expect(candy(p)).toBeVisible();
  await expect(bank(p)).toHaveText("0 candies");
}
async function tap(p: Page, amount: number) {
  await candy(p).focus();
  for (let i = 0; i < amount; i++) await p.keyboard.press("Space");
}
async function backups(p: Page) {
  await p.keyboard.press("Control+o");
  await expect(field(p)).toBeVisible();
}
async function close(p: Page) {
  await p.keyboard.press("Escape");
  await expect(p.getByRole("dialog")).toHaveCount(0);
}

test("text export, cancel, preview, backup before replacement, reload and JSON round trip", async ({
  page,
}) => {
  await launch(page);
  await tap(page, 3);
  await backups(page);
  await button(page, "Export code").click();
  const code = await field(page).inputValue();
  expect(code).toMatch(/^CC2:/);
  await close(page);
  await tap(page, 2);
  await backups(page);
  const pending = page.waitForEvent("download");
  await button(page, "Download JSON").click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/^candy-clicker-.*\.json$/);
  const path = await download.path();
  expect(JSON.parse(await readFile(path, "utf8")).data.bank).toBe("5");
  await field(page).fill(code);
  await button(page, "Preview import").click();
  await expect(preview(page)).toContainText("Balance: 3");
  await button(page, "Cancel").click();
  await expect(preview(page)).toHaveCount(0);
  await expect(bank(page)).toHaveText("5 candies");
  await button(page, "Preview import").click();
  await button(page, "Replace shop").click();
  await expect(page.getByText(/Shop restored/)).toBeVisible();
  await expect(bank(page)).toHaveText("3 candies");
  await button(page, "Preview recovery").click();
  await expect(preview(page)).toContainText("Balance: 5");
  await close(page);
  await page.reload();
  await expect(bank(page)).toHaveText("3 candies");
  await backups(page);
  await page.getByLabel("Open JSON file").setInputFiles(path);
  await expect(preview(page)).toContainText("Balance: 5");
  await button(page, "Replace shop").click();
  await expect(bank(page)).toHaveText("5 candies");
  await page.reload();
  await expect(bank(page)).toHaveText("5 candies");
});

test("invalid text, corrupt checksum, future version and invalid file never overwrite progress", async ({
  page,
}) => {
  await launch(page);
  await tap(page, 4);
  await backups(page);
  await button(page, "Export code").click();
  const save = JSON.parse(
    Buffer.from((await field(page).inputValue()).slice(4), "base64").toString(),
  );
  for (const value of [
    "CC2:invalid",
    JSON.stringify({ ...save, version: 999 }),
    JSON.stringify({ ...save, data: { ...save.data, bank: "9999" } }),
  ]) {
    await field(page).fill(value);
    await button(page, "Preview import").click();
    await expect(page.getByText(/Could not validate/)).toBeVisible();
    await expect(button(page, "Replace shop")).toHaveCount(0);
  }
  await field(page).fill("");
  await page.getByLabel("Open JSON file").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("not JSON"),
  });
  await expect(page.getByText(/Could not validate/)).toBeVisible();
  await expect(preview(page)).toHaveCount(0);
  await close(page);
  await page.keyboard.press("Control+s");
  await page.reload();
  await expect(bank(page)).toHaveText("4 candies");
});

test("blocked storage warns, does not claim a save, and still permits a portable export", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("candy.clicker"))
        throw new DOMException("Storage blocked", "QuotaExceededError");
      original.call(this, key, value);
    };
  });
  await launch(page);
  await tap(page, 2);
  await page.getByRole("button", { name: /Save failed/ }).click();
  await button(page, "Save").click();
  await expect(page.getByText(/Storage unavailable/)).toBeVisible();
  await expect(page.getByText("Game saved.")).toHaveCount(0);
  await button(page, "Export code").click();
  const code = await field(page).inputValue();
  expect(
    JSON.parse(Buffer.from(code.slice(4), "base64").toString()).data.bank,
  ).toBe("2");
});

test("shared tabs elect a single writer and hand over the last uncommitted tap", async ({
  page,
  context,
}) => {
  await launch(page);
  await tap(page, 2);
  await page.keyboard.press("Control+s");
  const other = await context.newPage();
  await other.goto("/");
  const take = (p: Page) =>
    p.getByRole("button", { name: /Read only.*Take over/ });
  await expect(take(other)).toBeVisible();
  await expect(bank(other)).toHaveText("2 candies");
  await tap(other, 1);
  await expect(bank(other)).toHaveText("2 candies");
  await page.bringToFront();
  await tap(page, 1);
  await expect(bank(page)).toHaveText("3 candies");
  await other.bringToFront();
  await take(other).click();
  await expect(take(other)).toHaveCount(0);
  await expect(take(page)).toBeVisible();
  await expect(bank(other)).toHaveText("3 candies");
  await tap(other, 1);
  await other.keyboard.press("Control+s");
  await expect(bank(other)).toHaveText("4 candies");
  await page.bringToFront();
  await tap(page, 1);
  await expect(bank(page)).toHaveText("3 candies");
  await page.reload();
  await expect(take(page)).toBeVisible();
  await expect(bank(page)).toHaveText("4 candies");
});

test("sleep and wake suspend active income without replaying elapsed time", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-06-10T10:00:00Z") });
  await launch(page);
  await tap(page, 15);
  await page.locator(".trade").first().click();
  await expect(bank(page)).toHaveText("0 candies");
  await button(page, "Options").click();
  const sleep = page.getByRole("checkbox", { name: "Sleep mode" });
  await sleep.check();
  await page.clock.fastForward(20000);
  await expect(bank(page)).toHaveText("0 candies");
  await sleep.uncheck();
  await close(page);
  await page.clock.fastForward(12000);
  await expect(bank(page)).toHaveText("1 candy");
  await page.clock.fastForward(10000);
  await expect(bank(page)).toHaveText("2 candies");
});

test("a natural sun drop stays reachable across a dialog, pays once and does not count as a tap", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-06-10T10:00:00Z") });
  await launch(page);
  const drop = page.getByRole("button", { name: /^Sun drop/ });
  for (let i = 0; i < 31 && !(await drop.count()); i++)
    await page.clock.fastForward(5000);
  await expect(drop).toBeVisible();
  await button(page, "Options").click();
  await page.clock.fastForward(15000);
  await close(page);
  await drop.focus();
  await page.keyboard.press("Enter");
  await expect(drop).toHaveCount(0);
  await expect(bank(page)).toHaveText("15 candies");
  await backups(page);
  await button(page, "Export code").click();
  const save = JSON.parse(
    Buffer.from((await field(page).inputValue()).slice(4), "base64").toString(),
  );
  expect(save.data.run.manualClicks).toBe("0");
  expect(save.data.run.sunDropsClicked).toBe("1");
});

test.describe("local calendar", () => {
  test.use({ timezoneId: "UTC" });
  test("New Year closes Snow Kitchen, starts a new claim day and keeps the weekly period", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-31T23:59:20Z") });
    await launch(page);
    await button(page, "Info").click();
    await button(page, "Festivals & events").click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Snow Kitchen" }),
    ).toBeVisible();
    await button(page, "Tasks").click();
    const present = dialog
      .locator(".event-card")
      .filter({ has: page.getByText("Present", { exact: true }) })
      .last();
    await expect(present).toContainText("2026-12-31");
    await present.getByRole("button", { name: /Claim/ }).click();
    await expect(
      present.getByRole("button", { name: "Collected" }),
    ).toBeDisabled();
    await page.clock.fastForward(45000);
    await expect(present).toContainText("2027-01-01");
    await expect(present.getByRole("button", { name: /Claim/ })).toBeEnabled();
    await expect(dialog).toContainText("2026-12-28");
    await button(page, "Festivals").click();
    await expect(
      dialog.getByRole("heading", { name: "No festival" }),
    ).toBeVisible();
  });
});
