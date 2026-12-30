import { test, expect, afterEach, vi } from "vitest";
import D from "decimal.js";
import { initial, earn, buff, producers, flag, random } from "../src/state";
import {
  click,
  buy,
  sell,
  refund,
  maxBuy,
  quote,
  purchase,
  advance,
  recalc,
  revealed,
  reset,
  legacy,
  threshold,
  breakdown,
  snapshot,
} from "../src/engine";
import { glaze, perks, unlocked } from "../src/catalog";
import {
  code,
  encode,
  decode,
  load,
  save,
  replaceGame,
  storage,
} from "../src/save";
const now = Date.UTC(2026, 5, 1),
  twin = "perk.machine.p01.01";
const fresh = () => initial(now);
afterEach(() => {
  vi.unstubAllGlobals();
  storage.error = false;
  storage.recovered = false;
  storage.warn = false;
  storage.writer = false;
});
test("release gate, 15 taps + Cursor + 40 seconds + 36 taps, then Twin Twist", () => {
  const g = fresh();
  recalc(g);
  expect(snapshot(g)).toMatchObject({ bank: "0", effective: "0", click: "1" });
  expect(g.perks).toEqual([]);
  expect(glaze(g)).toBe(0);
  expect(quote(g, 1).eq(100)).toBe(true);
  for (let i = 0; i < 15; i++) click(g);
  expect(g.bank).toBe("15");
  expect(g.run).toMatchObject({
    handmade: "15",
    manualClicks: "15",
    produced: "15",
  });
  expect(Object.keys(g.awards)).toEqual(["award.batch.01"]);
  expect(buy(g, 0)).toBe(true);
  expect(g.bank).toBe("0");
  expect(g.raw).toBe("0.1");
  expect(glaze(g)).toBe(8);
  expect(g.awards["award.own.p01.01"]).toBe(now);
  expect(quote(g, 0).toString()).toBe("18");
  expect(quote(g, 0, 10).toString()).toBe("351");
  expect(refund(g, 0).toString()).toBe("4");
  expect(perks.filter((p) => unlocked(g, p)).map((p) => p.id)).toEqual([
    twin,
    "perk.tap.01",
    "perk.tap.02",
  ]);
  advance(g, 40000);
  expect(g.bank).toBe("4");
  expect(g.run).toMatchObject({ manualClicks: "15", produced: "19" });
  for (let i = 0; i < 36; i++) click(g);
  expect(g.bank).toBe("40");
  expect(g.life.produced).toBe("55");
  expect(revealed(g, 1)).toBe(false);
  expect(purchase(g, twin)).toBe(false);
  for (let i = 0; i < 60; i++) click(g);
  expect(purchase(g, twin)).toBe(true);
  expect(g.click).toBe("2");
  expect(g.raw).toBe("0.2");
  expect(decode(code(g))).toEqual(g);
});
test("geometric sums rounded once, all or nothing, bounded refunds even after discounts", () => {
  for (const [i, m] of producers.entries()) {
    const g = fresh();
    earn(g, "1e90");
    buff(g, "discount", "Coupon", "discount", 0.72, 30);
    const q = i * 5 + 1,
      paid = quote(g, i, q);
    let exact = new D(0);
    for (let n = 0; n < q; n++)
      exact = exact.add(D.pow("1.15", n).mul(m.basePrice).mul(".72"));
    expect(paid.eq(exact.ceil())).toBe(true);
    g.bank = paid.sub(1).toString();
    expect(maxBuy(g, i)).toBe(q - 1);
    expect(buy(g, i, q)).toBe(false);
    expect(g.owned[i]).toBe(0);
    g.bank = paid.toString();
    expect(buy(g, i, q)).toBe(true);
    expect(g.bank).toBe("0");
    expect(D.sum(...g.paid[i]).eq(paid)).toBe(true);
    g.buffs = [];
    const cash = refund(g, i, q);
    expect(cash.lte(paid.mul(0.25).plus(q / 2))).toBe(true);
    expect(sell(g, i, q)).toBe(true);
    expect(g.bank).toBe(cash.toString());
    expect(sell(g, i)).toBe(false);
    expect(g.life.produced).toBe("1e+90");
  }
});
test("gifts, invalid commands and discounts cannot manufacture paid units", () => {
  const g = fresh();
  g.owned[0] = 1;
  recalc(g);
  expect(sell(g, 0)).toBe(false);
  expect(quote(g, 0).toNumber()).toBe(15);
  for (const q of [-1, 0, 0.1, NaN, Infinity, 10001])
    expect(buy(g, 0, q)).toBe(false);
  expect(buy(g, 22, 1)).toBe(false);
  expect(sell(g, -1, 1)).toBe(false);
  expect(purchase(g, "missing")).toBe(false);
});
test("split at buff boundaries, extend rather than stack identical boosts, preserve peak and fractions", () => {
  const g = fresh();
  g.owned[0] = 1;
  recalc(g);
  buff(g, "a", "A", "rate", 7, 10);
  buff(g, "b", "B", "rate", 2, 5);
  for (let n = 0; n < 5; n++) buff(g, "a", "A", "rate", 7, 10);
  advance(g, 30001);
  expect(g.run.peakRawCps).toBe("0.1");
  expect(g.bank).toBe("24.5001");
  expect(g.buffs).toEqual([]);
  expect(g.run["p01.produced"]).toBe(g.bank);
  expect(g.flags.overlap).toBe(true);
  const h = fresh();
  earn(h, "1e80");
  earn(h, ".000001");
  expect(new D(h.bank).minus("1e80").eq(".000001")).toBe(true);
});
test("stable passive away rate, exact edges and limit, rollback and no doubled settlement", () => {
  for (const minutes of [-5, 0, 59, 60, 61, 1440, 7 * 1440, 14 * 1440]) {
    const g = fresh();
    g.owned[1] = 1;
    g.perks = ["perk.sky.13"];
    g.ever = [...g.perks];
    buff(g, "s", "S", "rate", 10, 77);
    recalc(g);
    advance(g, minutes * 60000, true);
    const sec = Math.min(7 * 86400, Math.max(0, minutes * 60));
    expect(
      new D(g.bank).eq(
        new D(Math.min(3600, sec))
          .mul(0.05)
          .plus(new D(Math.max(0, sec - 3600)).mul(0.005)),
      ),
    ).toBe(true);
    expect(g.run.manualClicks).toBe("0");
    const restored = decode(encode(g));
    advance(restored, g.now - restored.now, true);
    expect(restored.bank).toBe(g.bank);
  }
  const zero = fresh();
  zero.owned[1] = 1;
  advance(zero, 86400000, true);
  expect(zero.bank).toBe("0");
});
test("triangular prestige thresholds stay exact well beyond JS number precision", () => {
  for (const level of [1n, 2n, 10000n, 10n ** 25n]) {
    const g = fresh();
    earn(g, (threshold(level) - 1n).toString());
    expect(legacy(g).gain).toBe(level - 1n);
    earn(g, 1);
    expect(legacy(g).gain).toBe(level);
    expect(reset(g, false)).toBe(true);
    expect(g.stars).toBe(String(level));
    expect(reset(g, false)).toBe(false);
    expect(purchase(g, "perk.sky.01")).toBe(true);
    expect(decode(encode(g)).stars).toBe(String(level - 1n));
  }
});
test("reset matrix, pinned loadout, one-time claims and fresh challenge isolation", () => {
  const g = fresh();
  earn(g, "1e20");
  buy(g, 0, 20);
  purchase(g, twin);
  Object.assign(g, {
    name: "A",
    levels: producers.map(() => 2),
    pins: [twin],
    researchEnd: now + 80000,
    fortunes: 1,
  });
  g.ever.push("perk.sky.23", "perk.sky.28");
  g.activities.crystals = 42;
  g.activities.age = 12345;
  g.activities.garden.known = [0, 1];
  g.events.rank = 5;
  g.events.stock = [2, 2, 2];
  g.events.postcards[0] = 2;
  g.events.learned = [0];
  g.events.claims.daily = "2026-06-01";
  g.settings.lang = "es";
  buff(g, "a", "A", "rate", 777, 30);
  flag(g, "rename");
  recalc(g);
  const old = Object.keys(g.awards);
  expect(reset(g, false)).toBe(true);
  expect(g.perks).toContain(twin);
  expect(g.owned[0]).toBe(1);
  expect(sell(g, 0)).toBe(false);
  expect(g.activities).toMatchObject({
    crystals: 42,
    age: 12345,
    garden: { known: [0, 1] },
  });
  expect(g.events).toMatchObject({
    rank: 0,
    stock: [0, 0, 0],
    learned: [0],
    claims: { daily: "2026-06-01" },
  });
  expect(g.events.postcards[0]).toBe(2);
  expect(g.settings.lang).toBe("es");
  expect(g.buffs).toEqual([]);
  expect(g.researchEnd).toBe(0);
  expect(g.run.produced).toBe("0");
  expect(g.life.produced).toBe("100000000000000000000");
  expect(old.every((k) => g.awards[k])).toBe(true);
  expect(reset(g, true, true)).toBe(true);
  expect(g.perks).toEqual([]);
  expect(g.click).toBe("1");
  expect(g.owned.every((n) => n === 0)).toBe(true);
  expect(g.levels[0]).toBe(2);
  expect(reset(g, false, true)).toBe(true);
  expect(g.click).toBe("2");
  expect(g.life.prestigeResets).toBe("1");
});
test("safe import rejects invalid amounts, IDs, arrays, unsupported versions and invalid addons", () => {
  const g = fresh();
  for (const bad of [
    { bank: "-1" },
    { bank: "Infinity" },
    { bank: "1e9999" },
    { bank: "NaN" },
    { owned: [-1] },
    { ever: ["perk.x"] },
    { awards: { oops: now } },
    {
      addons: [
        { id: "x.y", enabled: true, color: "url(https://example.invalid)" },
      ],
    },
  ])
    expect(() => decode(encode({ ...g, ...bad } as typeof g))).toThrow();
  expect(() =>
    decode(encode(g).replace('"version":2', '"version":3')),
  ).toThrow();
  expect(() => decode("a".repeat(5000000))).toThrow();
  expect(decode(encode(g).replace('"version":2', '"version":1')).name).toBe(
    g.name,
  );
});
test("previous good snapshot survives corruption and quota failure does not replace state", () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k),
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  const g = fresh();
  storage.writer = true;
  click(g);
  expect(save(g)).toBe(true);
  click(g);
  expect(save(g)).toBe(true);
  data.set("candy.clicker", "corrupt");
  expect(load(now).bank).toBe("1");
  expect(storage.recovered).toBe(true);
  vi.stubGlobal("localStorage", {
    setItem: () => {
      throw Error("quota");
    },
  });
  expect(replaceGame(g, fresh())).toBe(false);
  expect(g.bank).toBe("2");
  expect(storage.error).toBe(true);
});
test("deterministic independent RNG streams, repeatable production and no unearned challenge credit", () => {
  const a = fresh(),
    b = fresh();
  random(a, "cosmetic");
  expect(random(a, "sun")).toBe(random(b, "sun"));
  for (const g of [a, b]) {
    for (let i = 0; i < 115; i++) click(g);
    buy(g, 0);
    purchase(g, twin);
    advance(g, 500000);
    expect(buy(g, 1)).toBe(true);
    advance(g, 920000);
    expect(buy(g, 2)).toBe(true);
    advance(g, 120000);
    expect(new D(g.run.produced).gt(2000)).toBe(true);
    expect(g.flags.nohand).toBeFalsy();
    expect(g.flags.sparse).toBeFalsy();
  }
  expect(a.bank).toBe(b.bank);
  expect(breakdown(a).raw.toNumber()).toBe(10.2);
});
test("mid and late bench: all twenty machines contribute, output increments, highest raw milestone is reachable", () => {
  const g = fresh();
  earn(g, "1e75");
  for (let i = 0; i < 20; i++) expect(buy(g, i, 400)).toBe(true);
  for (const p of perks.filter((p) =>
    ["machine", "mix", "apprentice", "batching", "partner", "cream"].includes(
      p.family,
    ),
  )) {
    if (unlocked(g, p) && new D(g.bank).gte(p.price)) purchase(g, p.id);
  }
  expect(breakdown(g).rates.every((r) => r.gt(0))).toBe(true);
  expect(new D(g.raw).gt("1e35")).toBe(true);
  advance(g, 1000);
  expect(g.life["p20.produced"]).toBeTruthy();
  expect(decode(encode(g)).raw).toBe(g.raw);
}, 30000);
