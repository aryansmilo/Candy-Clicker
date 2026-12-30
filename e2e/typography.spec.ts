import { test, expect } from "./browser";
import type { Locator, Page } from "@playwright/test";
import type { Game } from "../src/state";

// Real UI and production CSS, seeded only on the suite's isolated test origin.
async function matureShop(page: Page, lang: "en" | "es") {
  await page.goto("/producers.json");
  await page.evaluate(async (lang) => {
    const path = "/src/state.ts";
    const { initial, earn, recalc, encode, decode } = await import(path);
    const g: Game = initial();
    g.settings.lang = lang;
    earn(g, "1e42");
    g.owned.fill(125);
    g.levels.fill(3);
    g.activities.crystals = 16;
    g.perks = ["perk.sky.42", "perk.sky.48"];
    g.ever = [...g.perks];
    g.events.rank = 3;
    recalc(g);
    g.notes = [];
    const save = encode(g);
    decode(save);
    localStorage.setItem("candy.clicker", save);
  }, lang);
  await page.goto("/");
  await expect(page.locator("#candy")).toBeVisible();
  await expect(page.locator(".row")).toHaveCount(20);
}

const forbidden = "h1,h2,h3,h4,h5,h6,p,article,section,header,footer";
const root = "#candy-clicker-game";

async function checkText(container: Locator) {
  const problems = await container.evaluate((el, forbidden) => {
    const failures = Array.from(
      el.querySelectorAll(forbidden),
      (n) => n.tagName,
    );
    for (const n of el.querySelectorAll("*")) {
      if (n.matches("svg title")) continue;
      const hasText = Array.from(n.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
      if (!hasText && !n.matches("input,textarea,select,button")) continue;
      const family = getComputedStyle(n).fontFamily;
      if (!/^["']?Albert Sans["']?(,|$)/.test(family))
        failures.push(
          n.tagName + "." + n.getAttribute("class") + ": " + family,
        );
    }
    return failures.slice(0, 10);
  }, forbidden);
  expect(problems).toEqual([]);
}

async function checkLoaded(game: Locator) {
  await expect(game).toBeVisible();
  const loaded = await game.evaluate(async () => {
    await document.fonts.ready;
    return Promise.all(
      [400, 500, 600, 700, 800].map(async (weight) => {
        const font = weight + ' 16px "Albert Sans"';
        const sample = "¡Azúcar! Candy 0123456789 ĀŁ";
        const faces = await document.fonts.load(font, sample);
        return (
          faces.length === 2 &&
          faces.every((f) => f.status === "loaded" && f.display === "swap") &&
          document.fonts.check(font, sample)
        );
      }),
    );
  });
  expect(loaded).toEqual([true, true, true, true, true]);
  await checkText(game);
}

for (const lang of ["en", "es"] as const) {
  const tr = (en: string, es: string) => (lang === "en" ? en : es);
  test(
    "late-game dialogs, producer details and tooltips use the local face: " +
      lang,
    async ({ page }) => {
      test.setTimeout(120000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await matureShop(page, lang);
      await checkLoaded(page.locator(root));
      await expect(page.locator("head > title")).toHaveCount(1);
      const panel = page.locator("dialog.panel");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      async function inspect(trigger: Locator, title: string) {
        await trigger.click();
        await expect(panel).toHaveAccessibleName(title);
        await expect(
          panel.getByRole("heading", { name: title, exact: true, level: 2 }),
        ).toBeVisible();
        await checkText(panel);
      }
      async function dismiss() {
        await page.keyboard.press("Escape");
        await expect(panel).toHaveCount(0);
      }
      const language = tr("Change language", "Cambiar idioma");
      await inspect(button(language), language);
      await dismiss();
      await inspect(
        page.locator(".counters button"),
        tr("Shop name", "Nombre de tienda"),
      );
      await dismiss();
      const options = tr("Options", "Opciones");
      await inspect(button(options), options);
      const alternate = panel.getByLabel(
        tr("Alternate font", "Fuente alternativa"),
      );
      const family = () =>
        panel.evaluate((n) => getComputedStyle(n).fontFamily);
      const original = await family();
      await alternate.check();
      expect(await family()).not.toBe(original);
      await alternate.uncheck();
      expect(await family()).toBe(original);
      await inspect(
        button(tr("Backups & import", "Copias e importación")),
        tr("Save & transfer", "Guardar y transferir"),
      );
      // Never accept a wipe: inspect the last prompt, cancel and confirm the saved shop.
      await button(tr("Wipe progress…", "Borrar progreso…")).click();
      await button(tr("Erase permanently", "Borrar definitivamente")).click();
      const question = page.getByRole("alertdialog");
      await expect(question).toBeVisible();
      await checkText(question);
      await question
        .getByRole("button", { name: tr("Cancel", "Cancelar") })
        .click();
      await expect(question).toHaveCount(0);
      await dismiss();
      await expect(page.locator(".row")).toHaveCount(20);
      await inspect(button("Info"), "Info");
      await inspect(
        button(tr("History", "Historial")),
        tr("Notifications", "Notificaciones"),
      );
      await dismiss();
      await button("Info").click();
      const events = tr("Festivals & events", "Fiestas y eventos");
      await inspect(button(events), events);
      await inspect(button(tr("Tasks", "Tareas")), tr("Goals", "Objetivos"));
      await inspect(
        button(tr("Dragon", "Dragón")),
        tr("Sugar dragon", "Dragón de azúcar"),
      );
      await inspect(
        panel.getByRole("button", {
          name: tr("Orders", "Pedidos"),
          exact: true,
        }),
        tr("Orders & routes", "Pedidos y rutas"),
      );
      await dismiss();
      const legacy = tr("Legacy", "Legado");
      await inspect(button(legacy), legacy);
      await inspect(
        panel.getByRole("button", { name: /Sky map|Mapa celeste/ }),
        tr("Sky map", "Mapa celeste"),
      );
      await dismiss();
      await inspect(
        page.locator(".crystal"),
        tr("Sugar crystals", "Cristales de azúcar"),
      );
      await dismiss();
      await inspect(
        button(tr("Maker", "Creador")),
        tr("Candy maker", "Confitero"),
      );
      await dismiss();
      const activities = page.locator(".strip").getByRole("button", {
        name: tr("Activity", "Actividad"),
        exact: true,
      });
      const titles = [
        tr("Patchwork Garden", "Jardín de retales"),
        tr("Praline Exchange", "Bolsa de praliné"),
        tr("Blending Room", "Sala de mezclas"),
        tr("Spellbook", "Grimorio"),
      ];
      await expect(activities).toHaveCount(4);
      for (const [i, title] of titles.entries()) {
        await inspect(activities.nth(i), title);
        await dismiss();
      }
      const details = tr("Details", "Detalles");
      for (let i = 0; i < 20; i++) {
        await inspect(page.locator(".details").nth(i), details);
        await dismiss();
      }
      await page.locator(".perk").first().focus();
      const tooltip = page.getByRole("tooltip");
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveCSS("font-weight", "500");
      await checkText(page.locator(root));
      // On a narrow screen perks open a preview instead of buying immediately.
      await page.setViewportSize({ width: 390, height: 844 });
      await button(tr("Store", "Tienda")).click();
      await inspect(page.locator(".perk").first(), details);
      await dismiss();
      expect(errors).toEqual([]);
    },
  );

  test(
    "all Stats tabs and paginated award and upgrade text: " + lang,
    async ({ page }) => {
      await matureShop(page, lang);
      await page
        .getByRole("button", { name: tr("Stats", "Datos"), exact: true })
        .click();
      const book = page.locator(".st-book");
      await checkLoaded(book);
      for (const [tab, total] of [
        [tr("Achievements", "Logros"), 639],
        [tr("Upgrades", "Mejoras"), 717],
        [tr("Machines", "Máquinas"), 20],
        [tr("Records", "Récords"), 0],
      ] as const) {
        await book.getByRole("button", { name: tab, exact: true }).click();
        await checkText(book);
        if (!total) continue;
        if (total === 20) {
          await expect(book.locator(".st-row")).toHaveCount(20);
          continue;
        }
        if (total === 639)
          await book.getByLabel(tr("Show hints", "Ver pistas")).check();
        // Walk real pagination in the renderer to avoid thousands of round trips.
        const result = await book.evaluate(
          async (book, { total, forbidden }) => {
            const titles = new Set<string>();
            const failures: string[] = [];
            while (titles.size < total) {
              const before = titles.size;
              if (book.querySelector(forbidden))
                failures.push("unexpected block tag");
              for (const row of book.querySelectorAll(".st-row")) {
                const content = row.lastElementChild!;
                const name = content.firstElementChild!;
                const label = name.textContent!.trim();
                titles.add(label);
                if (
                  !label ||
                  getComputedStyle(name).fontWeight !== "700" ||
                  row.scrollWidth > row.clientWidth + 1 ||
                  Array.from(content.children).some(
                    (n) =>
                      !getComputedStyle(n).fontFamily.includes("Albert Sans"),
                  )
                )
                  failures.push(label);
              }
              const next = book.querySelector<HTMLButtonElement>(
                ".st-pages button:last-child",
              );
              if (!next || next.disabled || before === titles.size) break;
              next.click();
              await new Promise<void>((resolve) =>
                requestAnimationFrame(() => resolve()),
              );
            }
            return { count: titles.size, failures: failures.slice(0, 5) };
          },
          { total, forbidden },
        );
        expect(result).toEqual({ count: total, failures: [] });
      }
    },
  );
}

test("subdirectory iframe self-hosts variable typography without changing host HTML, styles or title", async ({
  page,
}) => {
  const failures: string[] = [],
    fonts: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin !== "https://shop.test") failures.push(request.url());
    if (request.resourceType() === "font") fonts.push(url.pathname);
  });
  page.on("requestfailed", (request) => failures.push(request.url()));
  await page.addInitScript(() => {
    const prototype = CanvasRenderingContext2D.prototype;
    const original = prototype.fillText;
    prototype.fillText = function (...args) {
      if (this.canvas.id === "sparks")
        this.canvas.dataset.rewardFont = this.font;
      return original.apply(this, args);
    };
  });
  // Deliberately include a heading on the host, never inside the game.
  await page.route("**/wordpress.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Host title</title><meta name="description" content="Host SEO"><style>h1{font:30px monospace}</style><h1>Host heading</h1><iframe src="/games/candy/" width="1200" height="720"></iframe>',
    }),
  );
  await page.goto("/wordpress.html");
  const frame = page.frameLocator("iframe");
  await checkLoaded(frame.locator(root));
  await expect(frame.locator("head > title")).toHaveCount(1);
  await frame.locator("#candy").click();
  await expect(frame.locator("#sparks")).toHaveAttribute(
    "data-reward-font",
    /Albert Sans/,
  );
  expect(await frame.locator("head > title").textContent()).toContain(
    "Candy Clicker",
  );
  await expect(page).toHaveTitle("Host title");
  await expect(page.locator("meta[name=description]")).toHaveAttribute(
    "content",
    "Host SEO",
  );
  await expect(page.locator("h1")).toHaveText("Host heading");
  await expect(page.locator("h1")).toHaveCSS("font-family", "monospace");
  expect(fonts.length).toBeGreaterThan(0);
  for (const font of fonts)
    expect(font).toMatch(/^\/games\/candy\/assets\/.+\.woff2$/);
  expect(failures).toEqual([]);
});

const sizes = [
  [1920, 1080],
  [1813, 868],
  [1440, 900],
  [1366, 768],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [375, 812],
  [360, 800],
];

test("large balances, long names and prices fit all nine layouts", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-06-11T11:00:00Z") });
  await page.clock.pauseAt(new Date("2026-06-11T11:01:00Z"));
  await page.goto("/producers.json");
  await page.evaluate(async () => {
    const path = "/src/state.ts";
    const { initial, buy, earn, recalc, encode, decode } = await import(path);
    const g: Game = initial();
    g.settings.lang = "es";
    g.settings.compact = false;
    earn(g, "1e90");
    for (let i = 0; i < 20; i++)
      if (!buy(g, i, 125)) throw Error("producer " + i);
    g.bank = "123456789012345678";
    recalc(g);
    g.notes = [];
    decode(encode(g));
    localStorage.setItem("candy.clicker", encode(g));
  });
  await page.goto("/");
  await expect(page.locator(".row")).toHaveCount(20);
  await page.evaluate(() => document.fonts.ready);
  const issues: string[] = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const check = async (selector: string) => {
      const errors = await page.evaluate((selector) => {
        const bad: string[] = [];
        if (document.body.scrollWidth > innerWidth) bad.push("document");
        for (const el of document.querySelectorAll<HTMLElement>(selector)) {
          if (!el.clientWidth) continue;
          if (
            el.scrollWidth > el.clientWidth + 1 ||
            el.scrollHeight > el.clientHeight + 1
          )
            bad.push(
              [
                el.className,
                el.textContent,
                el.scrollWidth,
                el.clientWidth,
                el.scrollHeight,
                el.clientHeight,
              ].join(":"),
            );
          if (
            el.matches(".trade > span") &&
            el.offsetHeight > el.parentElement!.clientHeight + 1
          )
            bad.push("tall " + el.textContent);
          if (el.matches(".utility > *") && el.getBoundingClientRect().top < 0)
            bad.push("bar " + el.textContent);
        }
        return bad;
      }, selector);
      issues.push(...errors.map((e) => width + " " + e));
    };
    await check(
      ".utility > *, .game-counter, .game-rate, .bevel, .game-nav button",
    );
    if (width <= 800)
      await page.getByRole("button", { name: "Tienda", exact: true }).click();
    await check(
      ".trade > span, .trade .building-title, .game-price, .quantities button, .store-title",
    );
    if (width <= 800)
      await page.getByRole("button", { name: "Jugar", exact: true }).click();
  }
  expect(issues).toEqual([]);
});

test("slow local font swaps keep main regions stationary and use the requested weights", async ({
  page,
}) => {
  let resume!: () => void;
  const hold = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/albert-sans-latin.woff2", async (route) => {
    await hold;
    await route.fallback();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const measure = () =>
    page.evaluate(() =>
      [".utility", "#candy", ".store", ".toolbar", ".quantities"].map(
        (selector) =>
          document.querySelector(selector)!.getBoundingClientRect().toJSON(),
      ),
    );
  await expect(page.locator("#candy")).toBeVisible();
  const fallback = await measure();
  resume();
  await checkLoaded(page.locator(root));
  expect(await measure()).toEqual(fallback);
  for (const [selector, weight] of Object.entries({
    ".game-title": 800,
    ".game-counter": 800,
    ".store-title": 800,
    ".game-rate": 600,
    ".bevel": 600,
    ".game-price": 600,
    ".building-title": 700,
  })) {
    await expect(page.locator(selector).first()).toHaveCSS(
      "font-weight",
      String(weight),
    );
  }
  await expect(page.locator(".game-counter")).toHaveCSS(
    "font-variant-numeric",
    "tabular-nums",
  );
});
