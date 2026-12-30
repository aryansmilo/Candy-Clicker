import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { initial, earn, type Game } from "../src/state";
import { advance, recalc, reset } from "../src/engine";
import * as A from "../src/activities";

const hour = 3600000;
function shop() {
  const g = initial(Date.UTC(2026, 5, 1));
  earn(g, "1e22");
  for (const i of [2, 5, 6, 7]) {
    g.owned[i] = 1;
    g.levels[i] = 1;
  }
  recalc(g);
  A.tickActivities(g, 0);
  return g;
}
function tick(g: Game, ms: number, away = false) {
  g.now += ms;
  A.tickActivities(g, ms, away);
}
describe("Crystals & activity resets", () => {
  it("has an independent real-time clock and exact unlock gate", () => {
    const g = initial(100);
    earn(g, 999999999);
    tick(g, 20 * hour, true);
    expect(g.activities.variant).toBe(-1);
    earn(g, 1);
    const before = g.bank;
    advance(g, 48 * hour + 600, true);
    expect(g.bank).toBe(before);
    expect(g.activities.age).toBe(600);
    expect(g.activities.crystalLog).toHaveLength(2);
    expect(g.activities.crystals).toBeGreaterThanOrEqual(2);
    expect(g.life.crystalsHarvested).toBe(String(g.activities.crystals));
  });
  it("blocks premature harvest, stores early results, gives all five variants and carries age", () => {
    const g = shop();
    tick(g, 20 * hour - 1, true);
    expect(A.harvestCrystal(g)).toBe(false);
    tick(g, 1, true);
    const clone = structuredClone(g);
    expect(A.harvestCrystal(g)).toBe(true);
    expect(A.harvestCrystal(clone)).toBe(true);
    expect(clone.activities).toEqual(g.activities);
    expect(g.activities.age).toBe(0);
    for (let i = 0; i < 5; i++) {
      g.activities.variant = i;
      tick(g, 23 * hour, true);
      const before = g.activities.crystals;
      expect(A.harvestCrystal(g)).toBe(true);
      expect(g.activities.crystals).toBeGreaterThan(before);
      if (i === 2)
        expect(g.buffs.some((b) => b.id === "goldenCrystal")).toBe(true);
      if (i === 3) expect(g.events.puffs.length).toBe(1);
      if (i === 4) expect(g.activities.lab.magic).toBe(A.magicMax(g));
    }
    expect(g.flags.rainbow).toBe(true);
    const a = shop();
    a.activities.variant = 2;
    tick(a, 24 * hour + 10000, true);
    expect(a.buffs[0].end - a.now).toBe(110000);
  });
  it("charges n+1, shares the refill/burst timer, retains permanent state only", () => {
    const g = shop();
    g.activities.crystals = 57;
    for (let i = 2; i <= 10; i++) expect(A.levelUp(g, 2)).toBe(true);
    expect(g.activities.crystals).toBe(3);
    expect(A.levelUp(g, 2)).toBe(false);
    expect(A.levelUp(g, -1)).toBe(false);
    expect(A.spendCrystal(g, "refill")).toBe(true);
    expect(A.spendCrystal(g, "burst")).toBe(false);
    tick(g, hour, true);
    expect(A.spendCrystal(g, "burst")).toBe(true);
    A.plant(g, 0, 0);
    g.activities.garden.known.push(1);
    A.trade(g, 0, 10, false);
    A.takeLoan(g, 2);
    A.equipSpirit(g, 0, 5);
    expect(reset(g, false)).toBe(true);
    const a = g.activities;
    expect(a.age).toBe(hour);
    expect(g.levels[2]).toBe(10);
    expect(a.crystals).toBe(1);
    expect(a.garden.known).toEqual([0, 1]);
    expect(a.garden.plots.every((p) => p === null)).toBe(true);
    expect(a.market.loan).toBe(null);
    expect(A.holding(a.market.stocks[0])).toBe(0);
    expect(a.aroma.slots).toEqual([-1, -1, -1]);
    expect(a.aroma.used).toEqual([5]);
    expect(a.lab.magic).toBe(0);
    expect(g.buffs).toEqual([]);
    expect(A.validateActivities(a)).toBe(true);
  });
});
describe("Patchwork Garden", () => {
  it("has an acyclic attainable seed chart and expands with machine level", () => {
    expect(A.seeds).toHaveLength(24);
    for (const [i, seed] of A.seeds.entries())
      expect(seed.parents.every((p) => p < i)).toBe(true);
    const g = shop();
    for (let l = 1; l <= 9; l += 2) {
      g.levels[2] = l;
      expect(A.plotIndices(g)).toHaveLength((2 + (l - 1) / 2) ** 2);
    }
  });
  it("keeps empty neighbors for actual crossbreeds; supports pause, mature harvest and death", () => {
    const g = shop(),
      b = g.activities.garden;
    expect(A.plant(g, 2, 0)).toBe(false);
    expect(A.plant(g, 0, 1)).toBe(false);
    A.soil(g, 2);
    A.plant(g, 0, 0);
    A.plant(g, 1, 0);
    expect(A.harvest(g, 0)).toBe(false);
    A.pauseGarden(g);
    tick(g, 100000);
    expect(b.plots[0]?.age).toBe(0);
    A.pauseGarden(g);
    tick(g, A.gardenTick(g) * 3);
    expect(A.activityMods(g).rate).toBeGreaterThan(1);
    tick(g, A.gardenTick(g) * 8);
    expect(Number(g.life.crossbreeds)).toBeGreaterThan(0);
    A.harvestAll(g, false);
    expect(b.known).toContain(1);
    expect(Number(g.life.matureHarvests)).toBeGreaterThan(2);
    A.harvestAll(g, true);
    A.plant(g, 0, 1);
    tick(g, A.gardenTick(g) * 20);
    expect(b.plots[0]).toBeNull();
  });
  it("can trade two full books and never grants repeated payout for the same book", () => {
    const g = shop();
    for (let run = 1; run <= 2; run++) {
      g.activities.garden.known = A.seeds.map((_, i) => i);
      expect(A.gardenBook(g)).toBe(true);
      expect(A.gardenBook(g)).toBe(false);
      expect(g.activities.garden.known).toEqual([0]);
      expect(g.activities.crystals).toBe(10 * run);
    }
    expect(g.flags.gardenReset).toBe(true);
  });
});
describe("Praline Exchange", () => {
  it("locks FIFO conversion, cannot print candy by changing peak, separates profit and principal", () => {
    const g = shop(),
      m = g.activities.market;
    const bank = g.bank,
      produced = g.life.produced;
    g.run.peakRawCps = "100";
    expect(A.trade(g, 0, 100, false)).toBe(true);
    expect(A.trade(g, 0, 1, false)).toBe(false);
    g.run.peakRawCps = "1e12";
    expect(A.trade(g, 0, "max", true)).toBe(true);
    expect(new Decimal(bank).minus(g.bank).toString()).toBe("12000");
    expect(m.net).toBe("-120");
    expect(g.life.produced).toBe(produced);
    expect(g.life.profitableSales).toBeUndefined();
    expect(A.trade(g, 0, 1, true)).toBe(false);
    expect(A.improveMarket(g, "office")).toBe(true);
    A.improveMarket(g, "brokers");
    expect(A.capacity(g)).toBe(200);
    expect(A.fee(g)).toBeLessThan(0.05);
    expect(A.trade(g, 0, "max", false)).toBe(true);
    m.stocks[0].price = 22;
    m.net = "999999";
    expect(A.trade(g, 0, 10, true)).toBe(true);
    expect(g.life.profitableSales).toBe("1");
    expect(g.flags.trade).toBe(true);
    expect(g.life.produced).toBe(produced);
  });
  it("moves bounded seeded prices and caps chart history", () => {
    const g = shop(),
      clone = structuredClone(g);
    tick(g, 2000000);
    tick(clone, 2000000);
    expect(g.activities.market).toEqual(clone.activities.market);
    expect(g.activities.market.stocks).toHaveLength(8);
    for (const s of g.activities.market.stocks) {
      expect(s.history).toHaveLength(36);
      expect(new Set(s.history).size).toBeGreaterThan(3);
    }
    expect(A.validateActivities(g.activities)).toBe(true);
  });
  it.each([0, 1, 2])(
    "gives a single advance %s then charges the promised penalty",
    (i) => {
      const g = shop(),
        loan = A.loans[i],
        before = g.bank;
      expect(A.takeLoan(g, i)).toBe(true);
      expect(A.takeLoan(g, 0)).toBe(false);
      expect(g.bank).toBe(before);
      expect(g.buffs[0].factor).toBe(loan.rate);
      advance(g, loan.seconds * 1000);
      expect(g.buffs.find((b) => b.id === "pralineRepay")?.factor).toBe(
        loan.penalty,
      );
      expect(A.takeLoan(g, 0)).toBe(false);
      advance(g, loan.repay * 1000, true);
      expect(g.activities.market.loan).toBeNull();
      expect(A.takeLoan(g, 0)).toBe(true);
    },
  );
});
describe("Blending Room and Spellbook", () => {
  it("enforces slot uniqueness, finite charges, active-only trio time and canonical sets", () => {
    const g = shop();
    expect(A.spirits.length).toBeGreaterThanOrEqual(9);
    expect(A.equipSpirit(g, 0, 0)).toBe(true);
    expect(A.equipSpirit(g, 1, 0)).toBe(false);
    expect(A.equipSpirit(g, 1, 1)).toBe(true);
    expect(A.equipSpirit(g, 2, 2)).toBe(true);
    const before = A.activityMods(g);
    expect(A.equipSpirit(g, 1, 3)).toBe(false);
    tick(g, 180000, true);
    expect(g.life.activeMinutesWithTrio).toBeUndefined();
    tick(g, 60000);
    expect(g.life.activeMinutesWithTrio).toBe("1");
    A.equipSpirit(g, 0, -1);
    A.equipSpirit(g, 1, 0);
    A.equipSpirit(g, 0, 1);
    expect(g.life.distinctTrios).toBe("1");
    expect(A.activityMods(g)).not.toEqual(before);
  });
  it.each([0, 1, 2, 3, 4, 5, 6, 7])(
    "resolves spell %s once with seeded effects and cooldown",
    (i) => {
      const g = shop(),
        lab = g.activities.lab;
      lab.magic = A.magicMax(g);
      g.streams.magic = 123456;
      A.plant(g, 0, 0);
      const bank = g.bank;
      expect(A.cast(g, i)).toBe(true);
      expect(A.cast(g, i)).toBe(false);
      expect(g.run.casts).toBe("1");
      expect(lab.magic).toBe(A.magicMax(g) - A.spells[i].cost);
      expect(lab.log).toHaveLength(1);
      expect(lab.streak).toBe(1);
      if (i === 0) expect(new Decimal(g.bank).gt(bank)).toBe(true);
      if (i === 1) expect(g.events.drops.length).toBe(1);
      if (i === 2) expect(g.buffs[0].factor).toBe(0.88);
      if (i === 3) expect(g.buffs[0].factor).toBe(3);
      if (i === 4) expect(g.owned.reduce((n, x) => n + x, 0)).toBe(5);
      if (i === 5) expect(g.activities.garden.plots[0]?.age).toBe(3);
      if (i === 6) expect(A.risk(g, 0)).toBeCloseTo(0.02);
      tick(g, 300000);
      expect(lab.magic).toBe(A.magicMax(g));
    },
  );
  it("triggers the perfect streak, resets it on backfire and enforces Fresh Batch restrictions", () => {
    const g = shop(),
      lab = g.activities.lab;
    lab.streak = 24;
    lab.magic = A.magicMax(g);
    g.streams.magic = 123456;
    A.cast(g, 0);
    expect(g.flags.perfect).toBe(true);
    g.streams.magic = 1;
    A.cast(g, 1);
    expect(g.life.backfires).toBe("1");
    expect(lab.streak).toBe(0);
    g.fresh = true;
    expect(A.cast(g, 2)).toBe(false);
    expect(A.takeLoan(g, 1)).toBe(false);
    expect(A.plant(g, 0, 0)).toBe(false);
    expect(A.equipSpirit(g, 0, 1)).toBe(false);
  });
  it("rejects corrupted nested state", () => {
    const g = shop(),
      a = g.activities;
    expect(A.validateActivities(a)).toBe(true);
    for (const mutate of [
      (v: A.Activities) => (v.garden.plots[0] = { age: 1, seed: 24 }),
      (v: A.Activities) =>
        v.market.stocks[1].lots.push({
          qty: 500,
          unitCost: "NaN",
          conversion: "Infinity",
        }),
      (v: A.Activities) => (v.lab.magic = -1),
      (v: A.Activities) => (v.aroma.slots = [0, 0, 2]),
      (v: A.Activities) => (v.crystals = Infinity),
    ]) {
      const v = structuredClone(a);
      mutate(v);
      expect(A.validateActivities(v)).toBe(false);
    }
  });
});
