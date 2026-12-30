import { expect, test } from "vitest";
import Decimal from "decimal.js";
import { readFileSync, writeFileSync } from "node:fs";
import {
  awards,
  perks,
  evaluate,
  glaze,
  metric,
  unlocked,
  perkMods,
  type Award,
  type Perk,
} from "../src/catalog";
import { type Game, initial, producers, earn, buff } from "../src/state";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { equip } from "../src/Menus";
import { Options } from "../src/Options";
import { Stats } from "../src/Stats";
import { decode, encode } from "../src/save";
import {
  purchase,
  breakdown,
  awayPolicy,
  buy,
  sell,
  click,
  rename,
  reset,
  recalc,
} from "../src/engine";
import {
  activityPage,
  activitySpeed,
  cast,
  commodities,
  equipSpirit,
  gardenBook,
  harvestCrystal,
  seeds,
  spells,
  spirits,
  trade,
} from "../src/activities";
import {
  catchDrop,
  craft,
  cycleNews,
  deliver,
  equipAura,
  eventMods,
  orderReward,
  puffTap,
  recipes,
  routes,
  seasons,
  spawnSun,
  switchSeason,
  tartHarvest,
  trainDragon,
} from "../src/events";

const start = new Date(2025, 0, 1, 12).getTime();
const perkIds = perks.map((p) => p.id);
const metrics = new Set(
  "produced handmade peakRawCps manualClicks totalOwned uniqueUpgrades seedsKnown matureHarvests crossbreeds profitableSales bestNetProfitUnits officeTier distinctAromasUsed distinctTrios activeMinutesWithTrio casts successes backfires sunDropsClicked sourPuffsPopped sourDropsClicked dragonPeakRank dragonTreatsFound crystalsHarvested prestigeResets prestigeTotal distinctGlazeFlavorsEquipped ordersFilled dailyCompleted weeklyCompleted routesCompleted postcards recipesMade".split(
    " ",
  ),
);
const effects = [
  "localRate",
  "localBatch",
  "partnerBoost",
  "mentorBoost",
  "handPower",
  "allRate",
  "glazeBoost",
  "sunPerk",
  "research",
  "seasonPerk",
  "headlinePerk",
  "permanent",
];
test("audit manifests, localized labels, thresholds, artwork and prerequisites; export resolved reference tables", () => {
  expect(producers).toHaveLength(20);
  expect(
    producers
      .map((_, i) => activityPage(i))
      .filter(Boolean)
      .sort(),
  ).toEqual(["aroma", "garden", "lab", "market"]);
  expect(seasons).toHaveLength(5);
  expect(perks).toHaveLength(717);
  expect(perks.filter((p) => p.permanent)).toHaveLength(78);
  expect(awards.filter((a) => a.kind === "normal")).toHaveLength(622);
  expect(awards.filter((a) => a.kind === "shadow")).toHaveLength(17);
  expect(awards.filter((a) => a.group === "challenge")).toHaveLength(12);
  expect(awards.filter((a) => a.group === "secrets")).toHaveLength(15);
  expect(seeds.length).toBeGreaterThanOrEqual(24);
  expect(spirits.length).toBeGreaterThanOrEqual(9);
  expect(commodities.length).toBeGreaterThanOrEqual(8);
  expect(spells.length).toBeGreaterThanOrEqual(8);
  expect(routes).toHaveLength(12);
  expect(recipes.length).toBeGreaterThanOrEqual(12);
  const all = [...awards, ...perks];
  for (const key of ["id", "name", "es"] as const) {
    const seen = new Set<string>();
    for (const row of all) {
      const val = row[key].trim().toLowerCase();
      expect(seen.has(val), val).toBe(false);
      seen.add(val);
    }
  }
  for (const row of all) {
    for (const label of [
      row.name,
      row.es,
      row.description,
      row.descriptionEs,
    ]) {
      expect(label, row.id).toBeTruthy();
      expect(label, row.id).not.toMatch(
        /undefined|placeholder|lorem|TODO:|upgrade [0-9]+|\?\?\?/i,
      );
    }
    expect(row.icon).toBeGreaterThanOrEqual(0);
    expect(row.tier).toBeGreaterThan(0);
  }
  const image = readFileSync("public/assets/candy.png");
  expect(image.equals(readFileSync("reference/candy.png"))).toBe(true);
  expect(image.readUInt32BE(16)).toBe(1254);
  expect(image.readUInt32BE(20)).toBe(1254);
  const prior = new Map<string, string>();
  for (const a of awards) {
    const key = a.scope + ":" + a.metric;
    expect(new Decimal(a.atLeast).gt(prior.get(key) ?? 0), a.id).toBe(true);
    prior.set(key, a.atLeast);
    expect(
      metrics.has(a.metric) ||
        a.metric.startsWith("flag.") ||
        /^(p(0[1-9]|1[0-9]|20)\.(owned|level|produced)|(snow|heart|bloom|masque|lantern)\.(drops|uniqueUpgrades))$/.test(
          a.metric,
        ),
      a.metric,
    ).toBe(true);
  }
  for (const p of perks) {
    expect(effects).toContain(p.effect);
    expect(p.requires && p.hintEs, p.id).toBeTruthy();
    const price = new Decimal(p.price);
    expect(price.isFinite() && price.gt(0) && price.isInteger(), p.id).toBe(
      true,
    );
    if (p.parent) {
      expect(perkIds.indexOf(p.parent), p.id).toBeGreaterThanOrEqual(0);
      expect(perkIds.indexOf(p.parent), p.id).toBeLessThan(
        perkIds.indexOf(p.id),
      );
    }
  }
  const docs = (name: string, header: string, rows: (string | number)[][]) => {
    const headings = header.split("|");
    writeFileSync(
      "docs/" + name + ".md",
      "# Candy Clicker · " +
        name +
        "\n\nGenerated by npm run audit from the runtime catalog. " +
        rows.length +
        " entries.\n\n| " +
        headings.join(" | ") +
        " |\n|" +
        headings.map(() => "---").join("|") +
        "|\n" +
        rows.map((cols) => "| " + cols.join(" | ") + " |").join("\n") +
        "\n",
    );
  };
  docs(
    "achievements",
    "ID|Title|Scope|Goal|Metric|Target|Glaze",
    awards.map((a) => [
      a.id,
      a.name,
      a.scope,
      a.description,
      a.metric,
      a.atLeast,
      a.kind === "normal" ? "+4%" : "Shadow · none",
    ]),
  );
  docs(
    "upgrades",
    "ID|Title|Unlock|Parent|Price|Effect|Retention",
    perks.map((p) => [
      p.id,
      p.name,
      p.requires,
      p.parent || "—",
      p.price + " " + p.currency,
      p.description,
      p.permanent ? "Permanent" : "Batch",
    ]),
  );
});

function setMetric(g: Game, a: Award, n: string) {
  if (a.group === "own") g.owned[a.index] = Number(n);
  else if (a.group === "mastery") g.levels[a.index] = Number(n);
  else if (a.metric === "totalOwned") g.owned[0] = Number(n);
  else if (a.metric === "uniqueUpgrades") g.ever = perkIds.slice(0, Number(n));
  else if (a.group.endsWith("-set"))
    g.ever = perks
      .filter((p) => p.subject === a.group.slice(0, -4))
      .slice(0, Number(n))
      .map((p) => p.id);
  else (a.scope === "run" ? g.run : g.life)[a.metric] = n;
}
function checkOnce(g: Game, a: Award) {
  recalc(g);
  expect(g.awards[a.id], a.id).toBe(g.now);
  let restored: Game;
  try {
    restored = decode(encode(g));
  } catch (error) {
    throw new Error("Award did not survive save round trip: " + a.id, {
      cause: error,
    });
  }
  restored.now++;
  evaluate(restored);
  expect(restored.awards[a.id], a.id).toBe(g.now);
  expect(restored.seq, a.id).toBe(g.seq);
}
test("every scalar achievement: one below, exact threshold and idempotent reload", () => {
  for (const a of awards.filter((a) => a.scope !== "event")) {
    const g = initial(start);
    setMetric(g, a, new Decimal(a.atLeast).minus(1).toString());
    evaluate(g);
    expect(g.awards[a.id], a.id).toBeUndefined();
    setMetric(g, a, a.atLeast);
    expect(new Decimal(metric(g, a)).eq(a.atLeast), a.metric).toBe(true);
    checkOnce(g, a);
  }
}, 30000);

import {
  inspectBadge,
  findSpeck,
  hideStrip,
  setWall,
  setFlavor,
  exported,
  styleMaker,
} from "../src/catalog";
function isMachineActivity(g: Game, i: number) {
  g.owned[i] = g.levels[i] = 1;
}
function target(
  g: Game,
  kind: "festival" | "sour" | "storm" | "link" | "sun",
  index = 1,
) {
  g.events.drops.push({ id: 1, kind, group: 1, index, left: 999 });
  catchDrop(g, 1);
}
function apprentices(g: Game) {
  g.owned.fill(25);
  g.perks = perks.filter((p) => p.family === "apprentice").map((p) => p.id);
  const last = g.perks.pop()!;
  g.ever = [...g.perks];
  earn(g, "1e48");
  expect(purchase(g, last)).toBe(true);
}
const triggers: Record<string, (g: Game) => void> = {
  burst: (g) => {
    g.events.stormHits[1] = 7;
    target(g, "storm");
  },
  links: (g) => target(g, "link", 5),
  overlap: (g) => {
    buff(g, "a", "Gift", "tap", 2, 10);
    buff(g, "b", "Surge", "rate", 3, 10);
  },
  empty: (g) => target(g, "sun"),
  sparse: (g) => {
    g.run.manualClicks = "15";
    earn(g, 1e6);
  },
  nohand: (g) => earn(g, 1e5),
  bare: (g) => earn(g, 1e9),
  dash60: (g) => {
    g.now += 3600000;
    earn(g, 1e6);
  },
  dash30: (g) => {
    g.now += 1800000;
    earn(g, 1e6);
  },
  dash15: (g) => {
    g.now += 900000;
    earn(g, 1e6);
  },
  solo: (g) => {
    earn(g, 1e6);
    buy(g, 0);
  },
  nomagic: (g) => earn(g, 1e7),
  small: (g) => {
    earn(g, 1e6);
    buy(g, 0, 25);
  },
  same: (g) => {
    earn(g, 1e9);
    for (let i = 0; i < 5; i++) buy(g, i, 10);
  },
  stockpile: (g) => earn(g, 1e5),
  night: (g) => earn(g, 1e6),
  rename: (g) => rename(g, "Snowflake"),
  alias: (g) => rename(g, " PIXIE'S   pAnTry "),
  badge: (g) => inspectBadge(g, "award.secrets.badge"),
  speck: (g) => findSpeck(g),
  resell: (g) => {
    earn(g, 200);
    buy(g, 1);
    sell(g, 1);
  },
  pair: (g) => {
    g.owned[0] = 776;
    earn(g, 100);
    buy(g, 1);
  },
  ticker: (g) => {
    for (let i = 0; i < 20; i++) cycleNews(g);
  },
  mute: (g) => {
    g.owned[1] = 1;
    hideStrip(g, 1);
  },
  palette: (g) => setWall(g, 1),
  flavor: (g) => {
    g.owned.fill(50);
    evaluate(g);
    setFlavor(g, 1);
  },
  rapid: (g) => {
    for (let i = 0; i < 10; i++) {
      g.now += 99;
      click(g);
    }
  },
  receipt: (g) => {
    earn(g, 115);
    buy(g, 0);
  },
  snapshot: (g) => exported(g),
  portrait: (g) => {
    g.owned[19] = 1;
    styleMaker(g, [1, 2, 3]);
  },
  special: (g) => {
    g.owned[4] = 1;
    g.events.stock = [1, 1, 1];
    craft(g, "012");
  },
  goldfan: (g) => {
    g.life.sunDropsClicked = "27776";
    target(g, "sun");
  },
  swarm: (g) => {
    for (let i = 0; i < 4; i++) spawnSun(g);
  },
  ghost: (g) => earn(g, 1e6),
  fast: (g) => {
    g.now += 600000;
    earn(g, 1e6);
  },
  blank: (g) => {
    g.run.manualClicks = "15";
    earn(g, 1e9);
  },
  rarePuff: (g) => {
    g.events.pearlMisses = 49;
    tartHarvest(g);
    for (let i = 0; i < 3; i++) puffTap(g, 1);
  },
  allPuffs: (g) => {
    for (let i = 0; i < 10; i++) tartHarvest(g);
  },
  rainbow: (g) => {
    g.life.produced = "1e9";
    Object.assign(g.activities, {
      found: [0, 1, 2, 3],
      age: 23 * 3600000,
      variant: 4,
    });
    harvestCrystal(g);
  },
  egg: (g) => {
    g.season = "bloom";
    for (let i = 0; i < 10; i++) target(g, "festival");
  },
  trade: (g) => {
    isMachineActivity(g, 5);
    g.bank = "100";
    const m = g.activities.market;
    m.net = "999999";
    trade(g, 0, 1, false);
    m.stocks[0].price = 24;
    trade(g, 0, 1, true);
  },
  perfect: (g) => {
    isMachineActivity(g, 7);
    Object.assign(g.activities.lab, { streak: 24, magic: 40 });
    g.streams.magic = 12345;
    cast(g, 0);
  },
  crown: (g) => {
    apprentices(g);
    g.levels[6] = 1;
    for (let i = 0; i < 3; i++) expect(equipSpirit(g, i, i)).toBe(true);
    g.life.prestigeTotal = "1";
    g.stars = "1";
    expect(purchase(g, "perk.sky.48")).toBe(true);
    expect(trainDragon(g)).toBe(true);
    expect(equipAura(g, 0)).toBe(true);
  },
  long: (g) => {
    g.life.prestigeResets = "99";
    g.life.prestigeTotal = "99";
    earn(g, 1e16);
    reset(g, false);
  },
  secretName: (g) => rename(g, "midnight marzipan"),
  gardenReset: (g) => {
    isMachineActivity(g, 2);
    g.activities.garden.books = 1;
    g.activities.garden.known = seeds.map((_, i) => i);
    gardenBook(g);
  },
  helper: (g) => apprentices(g),
  postmark: (g) => {
    g.owned[4] = 1;
    const e = g.events;
    e.routeSteps[0] = 2;
    e.postcards.fill(2);
    e.postcards[0] = 1;
    e.stock.fill(10);
    e.learned = [0];
    e.tickets.push({ recipe: 0, quantity: 1, route: 0 });
    g.bank = "1000";
    deliver(g, 0);
  },
};

test("all event objectives require their action; survive serialized reload without duplicates", () => {
  const events = awards.filter((a) => a.scope === "event");
  expect(Object.keys(triggers).sort()).toEqual(
    events.map((a) => a.metric.slice(5)).sort(),
  );
  for (const a of events) {
    const g = initial(start);
    evaluate(g);
    expect(g.awards[a.id], a.id).toBeUndefined();
    triggers[a.metric.slice(5)](g);
    checkOnce(g, a);
    const before = glaze(g);
    if (a.kind === "shadow") {
      delete g.awards[a.id];
      expect(glaze(g)).toBe(before);
    }
  }
});
test("dirty batches, late finishes and past violations cannot masquerade as clean challenges", () => {
  for (const a of awards.filter(
    (a) =>
      a.group === "challenge" ||
      ["ghost", "fast", "blank"].includes(a.metric.slice(5)),
  )) {
    const g = initial(start);
    g.clean = false;
    triggers[a.metric.slice(5)](g);
    evaluate(g);
    expect(g.awards[a.id], a.id).toBeUndefined();
  }
  const g = initial(start);
  g.maxOwned = 26;
  g.now += 3600001;
  g.used = [0, 1];
  g.bought.push("perk.tap.01");
  g.run.casts = "1";
  g.run.manualClicks = "16";
  g.run.sunDropsClicked = "1";
  g.purchases = 1;
  earn(g, 1e9);
  evaluate(g);
  expect(
    Object.keys(g.awards).filter((id) => id.startsWith("award.challenge")),
  ).toEqual([]);
  expect(
    Object.keys(g.flags).some((key) =>
      ["ghost", "fast", "blank"].includes(key),
    ),
  ).toBe(false);
});

// Probe actual runtime consumers. Never use owned-id presence as evidence for
// a numerical effect: event probes run the action twice on independent copies.
function probe(g: Game, p: Perk) {
  const n = p.tier;
  if (p.family === "sun") {
    const c = structuredClone(g);
    c.bank = "1000000";
    switch ((n - 1) % 5) {
      case 0:
        return eventMods(c).drop;
      case 1:
        spawnSun(c);
        return c.events.drops[0].left;
      case 2:
        c.owned.fill(0);
        target(c, "sun");
        return c.bank;
      case 3:
        target(c, "link");
        return c.events.drops[0].left;
      case 4:
        c.streams.sour = 2000;
        target(c, "sour");
        return c.bank;
    }
  }
  if (p.family !== "sky" || n <= 12) {
    const modifiers = perkMods(g);
    if (p.index >= 0) return modifiers.local[p.index];
    if (p.family === "tap") {
      if (n <= 8) return modifiers.flat;
      if (n <= 16) return modifiers.tap;
      return modifiers.fraction;
    }
    return modifiers.rate;
  }
  if (n <= 22) return awayPolicy(g);
  const c = structuredClone(g);
  c.bank = "1e8";
  if (n <= 27) {
    c.pins = c.ever.slice(0, n - 23);
    return equip(c, c.ever[n - 23]);
  }
  if (n <= 33) {
    reset(c, false);
    return c.owned[n - 28];
  }
  if (n === 34) {
    c.fortunes = 0;
    c.events.pity = 7;
    cycleNews(c, false);
    return c.events.fortune;
  }
  if (n <= 41) return eventMods(c).drop;
  if (n === 42) return switchSeason(c, "bloom");
  if (n <= 47) {
    c.bank = "0";
    c.season = seasons[n - 43];
    target(c, "festival");
    return c.bank;
  }
  if (n === 48) return trainDragon(c);
  if (n <= 55) {
    c.events.auras = [0];
    return eventMods(c).rate;
  }
  if (n <= 63) return activitySpeed(c);
  if (n <= 70) {
    const html = renderToStaticMarkup(
      createElement(Options, {
        g: c,
        page: "options",
        open: () => {},
        act: () => {},
      }),
    );
    const skinList = html.split("Candy skin")[1].split("</select>")[0];
    const choices = [...skinList.matchAll(/<option([^>]*)>/g)];
    expect(choices).toHaveLength(8);
    return !choices[n - 63][1].includes("disabled");
  }
  if (n <= 74) {
    c.quiet = n < 73;
    c.shield = !c.quiet;
    return breakdown(c).modes;
  }
  return orderReward(c, 1).toString();
}

test("all 717 entries: reach through prerequisites, reject locked and short funds, debit once, change a real effect or capability", () => {
  const g = initial(start);
  // Qualifying endgame statistics; no medal, flag or upgrade is pre-granted.
  g.owned.fill(700);
  g.levels.fill(10);
  g.clean = false;
  g.fortunes = 20;
  for (const machine of producers) g.life[machine.id + ".produced"] = "1e60";
  for (const a of awards.filter((a) => a.scope !== "event")) {
    const ledger = a.scope === "run" ? g.run : g.life;
    ledger[a.metric] = a.atLeast;
  }
  recalc(g);
  for (const p of perks) {
    const empty = initial(start);
    empty.bank = empty.stars = p.price;
    expect(purchase(empty, p.id), p.id + " locked").toBe(false);
    if (p.family === "festival") {
      g.events.manualSeason = g.season = p.subject;
      g.events.seasonEnd = g.now + 86400000;
    }
    if (p.family === "study" && p.tier > 1) {
      expect(unlocked(g, p)).toBe(false);
      g.now = g.researchEnd;
    }
    expect(unlocked(g, p), p.id + " reachable").toBe(true);
    const ledger = p.permanent ? "stars" : "bank";
    g[ledger] = new Decimal(p.price).minus(1).toFixed();
    expect(purchase(g, p.id), p.id + " insufficient").toBe(false);
    const funds = new Decimal(p.price).mul(2);
    g[ledger] = funds.toFixed();
    const before = probe(g, p);
    expect(purchase(g, p.id), p.id).toBe(true);
    expect(new Decimal(g[ledger]).eq(p.price), p.id + " debit").toBe(true);
    const after = probe(g, p);
    expect(after, p.id + " effect").not.toEqual(before);
    expect(purchase(g, p.id), p.id + " duplicate").toBe(false);
    expect(probe(g, p), p.id + " idempotence").toEqual(after);
    expect(new Decimal(g[ledger]).eq(p.price)).toBe(true);
  }
  expect(new Set(g.ever)).toEqual(new Set(perkIds));
  expect(new Decimal(g.raw).isFinite()).toBe(true);
  expect(new Decimal(g.raw).gt("1e45")).toBe(true);
}, 60000);

test("Fresh Batch suppresses inherited power without destroying earned collections", () => {
  const g = initial(start);
  g.owned.fill(100);
  g.fortunes = 20;
  g.life.sunDropsClicked = "100";
  g.life["snow.drops"] = "20";
  earn(g, 1e7);
  recalc(g);
  expect(purchase(g, "perk.tap.01")).toBe(true);
  const permanent = Object.keys(g.awards);
  expect(reset(g, true, true)).toBe(true);
  g.season = "snow";
  earn(g, 1e5);
  for (const family of ["cream", "fortune", "sun", "mix", "festival"]) {
    const p = perks.find((x) => x.family === family)!;
    expect(unlocked(g, p), family).toBe(false);
  }
  expect(buy(g, 0)).toBe(true);
  expect(purchase(g, "perk.tap.01")).toBe(true);
  g.run.sunDropsClicked = "1";
  g.run["snow.drops"] = "1";
  g.season = "snow";
  for (const family of ["sun", "mix", "festival"])
    expect(
      unlocked(
        g,
        perks.find((x) => x.family === family)!,
      ),
    ).toBe(true);
  expect(reset(g, false, true)).toBe(true);
  expect(g.fortunes).toBe(20);
  expect(permanent.every((key) => Object.hasOwn(g.awards, key))).toBe(true);
  expect(
    unlocked(
      g,
      perks.find((x) => x.family === "cream")!,
    ),
  ).toBe(true);
});
test("Stats overview renders both languages with exact values and no raw markup injection", () => {
  const g = initial(start);
  rename(g, "<svg onload=alert(1)>");
  earn(g, "1.23456789e60");
  recalc(g);
  for (const lang of ["en", "es"] as const) {
    g.settings.lang = lang;
    const html = renderToStaticMarkup(
      createElement(Stats, { g, open: () => {}, act: () => {} }),
    );
    expect(html).toContain(lang === "en" ? "Achievements" : "Logros");
    expect(html).toContain("&lt;svg onload=alert(1)&gt;");
    expect(html).toContain(new Decimal(g.bank).toFixed());
    expect(html).not.toMatch(/NaN|undefined/);
  }
});
