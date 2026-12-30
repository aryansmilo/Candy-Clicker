import { expect, it } from "vitest";
import { initial, earn, random, type Game } from "../src/state";
import { advance, buy, recalc, reset } from "../src/engine";
import { decode, encode } from "../src/save";
import * as ev from "../src/events";

const start = new Date(2026, 0, 4, 12).getTime();
function batch() {
  const g = initial(start);
  recalc(g);
  return g;
}
function unlock(g: Game, family: string, tier: number) {
  const id = "perk." + family + "." + String(tier).padStart(2, "0");
  g.perks.push(id);
  g.ever.push(id);
}
function forceRoll(g: Game, key: string, lo: number, hi: number) {
  for (let i = 0; i < 5000; i++) {
    const prior = g.streams[key];
    const roll = random(g, key);
    if (roll >= lo && roll < hi) {
      if (prior === undefined) delete g.streams[key];
      else g.streams[key] = prior;
      return;
    }
  }
  throw Error("RNG fixture failed");
}
function catchSun(g: Game, lo: number, hi: number) {
  forceRoll(g, "sunReward", lo, hi);
  expect(ev.spawnSun(g)).toBe(true);
  const drop = g.events.drops.at(-1)!;
  expect(ev.catchDrop(g, drop.id)).toBe(true);
  expect(ev.catchDrop(g, drop.id)).toBe(false);
  return drop;
}
it("provides a natural zero-click start, pauses behind a dialog, never pays an expired drop", () => {
  const g = batch();
  advance(g, 1);
  const first = g.events.sunIn;
  expect(first).toBeGreaterThanOrEqual(59999);
  expect(first).toBeLessThanOrEqual(149999);
  advance(g, first);
  const d = g.events.drops[0];
  expect(d.left).toBe(12000);
  advance(g, 14000, false, true);
  expect(d.left).toBe(12000);
  advance(g, 11000);
  expect(ev.catchDrop(g, d.id)).toBe(true);
  expect(g.flags.empty).toBe(true);
  expect(g.bank).toBe("15");
  expect(buy(g, 0, 1)).toBe(true);
  expect(g.run.manualClicks).toBe("0");
  ev.spawnSun(g);
  const other = g.events.drops[0];
  advance(g, 12000);
  expect(ev.catchDrop(g, other.id)).toBe(false);
  expect(g.life.sunDropsClicked).toBe("1");
});
it("caps repeated rushes, multiplies compatible buffs, awards clean storm / link chains", () => {
  const g = batch();
  g.owned[0] = 10;
  recalc(g);
  for (let i = 0; i < 4; i++) catchSun(g, 0.35, 0.65);
  expect(g.buffs[0].end - g.now).toBe(231000);
  catchSun(g, 0.65, 0.73);
  recalc(g);
  expect(g.raw).toBe("1");
  expect(g.effective).toBe("7");
  expect(g.click).toBe("777");
  expect(g.flags.overlap).toBe(true);
  advance(g, 13000);
  expect(g.click).toBe("1");
  catchSun(g, 0.83, 0.89);
  expect(g.events.drops).toHaveLength(10);
  expect(g.flags.swarm).toBe(true);
  for (const d of [...g.events.drops]) ev.catchDrop(g, d.id);
  expect(g.flags.burst).toBe(true);
  expect(g.events.drops).toHaveLength(0);
  catchSun(g, 0.89, 0.95);
  for (let i = 1; i <= 7; i++) {
    expect(g.events.drops[0].index).toBe(i);
    ev.catchDrop(g, g.events.drops[0].id);
  }
  expect(g.flags.links).toBe(true);
  expect(g.events.drops).toHaveLength(0);
});
it("sour puffs escrow exactly once, pity pearl and full invasion, truce and ceasefire", () => {
  const g = batch();
  for (let i = 1; i <= 5; i++) unlock(g, "study", i);
  g.owned[1] = 10;
  g.events.pearlMisses = 49;
  advance(g, 45000);
  expect(g.events.puffs.length).toBe(1);
  const puff = g.events.puffs[0];
  expect(puff.pearl).toBe(true);
  g.bank = g.run.produced = "0";
  advance(g, 1000);
  expect(Number(g.bank)).toBeCloseTo(Number(g.raw) * 0.98);
  expect(Number(puff.stored)).toBeCloseTo(Number(g.raw) * 0.02);
  for (let i = 0; i < 10; i++) ev.tartHarvest(g);
  expect(g.events.puffs.length).toBe(10);
  expect(g.flags.allPuffs).toBe(true);
  for (let i = 0; i < 3; i++) expect(ev.puffTap(g, puff.id)).toBe(true);
  expect(ev.puffTap(g, puff.id)).toBe(false);
  expect(Number(g.bank)).toBeCloseTo(Number(g.raw) * 1.02);
  expect(g.flags.rarePuff).toBe(true);
  expect(ev.peace(g, false)).toBe(false);
  earn(g, "1e6");
  expect(ev.peace(g, false)).toBe(true);
  expect(g.events.puffs).toHaveLength(0);
  ev.tartHarvest(g);
  expect(g.events.puffs).toHaveLength(0);
  expect(ev.peace(g, true)).toBe(true);
  expect(ev.peace(g, true)).toBe(true);
  ev.tartHarvest(g);
  expect(g.events.puffs).toHaveLength(1);
});
it("applies sour loss and burst, never runs the bank below zero", () => {
  const g = batch();
  for (let i = 1; i <= 15; i++) unlock(g, "study", i);
  earn(g, 100);
  for (const [lo, hi] of [
    [0.03, 0.38],
    [0, 0.03],
  ]) {
    forceRoll(g, "sourRoll", 0, 0.45);
    forceRoll(g, "sour", lo, hi);
    g.events.sunIn = 1;
    advance(g, 1);
    const d = g.events.drops[0];
    expect(d.kind).toBe("sour");
    ev.catchDrop(g, d.id);
  }
  expect(g.bank).toBe("95");
  expect(g.life.lost).toBe("5");
  expect(g.buffs.some((b) => b.factor === 666)).toBe(true);
  expect(g.life.sourDropsClicked).toBe("2");
});
it("rotates 50 localized lines and exposes all fortunes on natural rotation only", () => {
  const g = batch();
  const en = new Set<string>(),
    es = new Set<string>();
  for (const i of [0, 1, 4, 8, 15]) {
    g.owned[i] = 1;
    for (let n = 0; n < 10; n++) {
      g.settings.lang = "en";
      en.add(ev.headline(g));
      g.settings.lang = "es";
      es.add(ev.headline(g));
      ev.cycleNews(g);
    }
  }
  expect(en.size).toBe(50);
  expect(es.size).toBe(50);
  expect(g.flags.ticker).toBe(true);
  unlock(g, "sky", 34);
  for (let n = 0; n < 200; n++) ev.cycleNews(g);
  expect(g.fortunes).toBe(0);
  for (let n = 0; n < 160; n++) {
    ev.cycleNews(g, false);
    if (g.events.fortune) ev.cycleNews(g);
  }
  expect(g.fortunes).toBe(20);
});
it("dragon training, sacrifice validation, distinct aura selection, treats and reset", () => {
  const g = batch();
  earn(g, "1e24");
  expect(ev.trainDragon(g)).toBe(false);
  unlock(g, "sky", 48);
  for (let n = 0; n < 5; n++) expect(ev.trainDragon(g)).toBe(true);
  const before = g.bank;
  expect(ev.trainDragon(g)).toBe(false);
  expect(g.bank).toBe(before);
  for (let n = 0; n < 5; n++) {
    buy(g, n, 10);
    expect(ev.trainDragon(g)).toBe(true);
    expect(g.owned[n]).toBe(8 - n);
    expect(g.paid[n].length).toBe(8 - n);
    expect(ev.petDragon(g)).toBe(true);
    expect(ev.petDragon(g)).toBe(false);
    advance(g, 300000, true);
  }
  expect(g.events.treats).toHaveLength(5);
  ev.equipAura(g, 0);
  ev.equipAura(g, 1);
  ev.equipAura(g, 2);
  expect(g.events.auras).toEqual([1, 2]);
  expect(ev.eventMods(g)).toMatchObject({ tap: 1.25, garden: 1.2 });
  expect(reset(g, false)).toBe(true);
  expect(g.events.treats).toHaveLength(5);
  expect(g.events.rank).toBe(0);
});
it("calendar boundaries, manual season priority, one reward clock and single-activation egg collection", () => {
  const date = (m: number, d: number) => new Date(2026, m - 1, d).getTime();
  for (const [id, m, d, end, last] of [
    ["snow", 12, 15, 12, 31],
    ["masque", 3, 30, 4, 2],
    ["lantern", 10, 20, 10, 31],
    ["heart", 2, 7, 2, 15],
    ["bloom", 4, 5, 4, 20],
  ] as const) {
    expect(ev.calendar(date(m, d))).toBe(id);
    expect(ev.calendar(date(m, d) - 1)).toBe("");
    expect(ev.calendar(date(end, last + 1) - 1)).toBe(id);
    expect(ev.calendar(date(end, last + 1))).toBe("");
  }
  const g = initial(date(12, 29));
  recalc(g);
  unlock(g, "sky", 42);
  g.events.seasonIn = 1;
  advance(g, 1);
  expect(g.events.drops[0].kind).toBe("festival");
  expect(ev.switchSeason(g, "bloom")).toBe(true);
  expect(g.events.drops).toHaveLength(0);
  for (let i = 0; i < 10; i++) {
    g.events.seasonIn = 1;
    advance(g, 1);
    ev.catchDrop(g, g.events.drops[0].id);
  }
  expect(g.flags.egg).toBe(true);
  expect(g.life["bloom.drops"]).toBe("10");
  advance(g, 86400000, true);
  expect(g.season).toBe("snow");
  expect(g.events.collection).toHaveLength(0);
});
it("fulfills recipe orders, rotates tickets, grants distinct postcards, repeats all routes and retains the album", () => {
  let g = batch();
  earn(g, "1e14");
  expect(buy(g, 4, 1)).toBe(true);
  advance(g, 30000);
  expect(g.events.tickets).toHaveLength(3);
  expect(g.events.stock).toEqual([1, 1, 1]);
  expect(ev.craft(g, "000")).toBe(false);
  expect(ev.craft(g, "012")).toBe(true);
  expect(g.flags.special).toBe(true);
  expect(g.events.stock).toEqual([0, 0, 0]);
  expect(ev.deliver(g, 0)).toBe(false);
  const before = g.bank;
  ev.deliver(g, 0, true);
  expect(g.bank).toBe(before);
  g.events.stock = [5000, 5000, 5000];
  for (const [pattern] of ev.recipes) expect(ev.craft(g, pattern)).toBe(true);
  expect(g.events.learned.length).toBe(12);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 6; j++) {
      const ticket = g.events.tickets[0];
      ticket.route = i;
      const previous = Number(g.bank),
        amount = ev
          .orderReward(g, ticket.quantity)
          .minus(ev.orderCost(ticket.quantity));
      expect(ev.deliver(g, 0)).toBe(true);
      expect(Number(g.bank)).toBe(previous + amount.toNumber());
    }
  expect(g.life.ordersFilled).toBe("72");
  expect(g.life.routesCompleted).toBe("24");
  expect(g.life.postcards).toBe("12");
  expect(g.flags.postmark).toBe(true);
  g = decode(encode(g));
  expect(reset(g, false)).toBe(true);
  expect(g.events.learned).toHaveLength(12);
  expect(g.events.stock).toEqual([0, 0, 0]);
  expect(g.events.postcards).toEqual(Array(12).fill(2));
  expect(ev.eventMods(g).rate).toBe(1.12);
});
it("deduplicates present and task rewards across an import, clock rollback and calendar boundaries", () => {
  const g = batch(),
    older = batch();
  ev.updateMissions(g);
  g.life.manualClicks = "125";
  for (const slot of ["daily", "weekly", "present"] as const) {
    expect(ev.claimTask(g, slot)).toBe(true);
    expect(ev.claimTask(g, slot)).toBe(false);
    ev.mergeClaims(older, g);
    expect(ev.claimTask(older, slot)).toBe(false);
  }
  expect(g.life.dailyCompleted).toBe("1");
  expect(g.life.weeklyCompleted).toBe("1");
  g.now -= 86400000;
  expect(ev.claimTask(g, "present")).toBe(false);
  g.now += 2 * 86400000;
  expect(ev.claimTask(g, "present")).toBe(true);
  expect(ev.claimTask(g, "weekly")).toBe(false);
  expect(g.events.weekly.key).toBe("2026-01-05");
});
it("rejects invalid event imports without accepting unbounded values or unknown ids", () => {
  for (const patch of [
    { puffs: [{ id: 0, stored: "-10" }] },
    { rank: 11 },
    { stock: [1, 1] },
    { tickets: [{ recipe: 12, quantity: 1, route: 0 }] },
    { learned: [10, 10] },
    { manualSeason: "bad" },
    { drops: [{}] },
  ])
    expect(ev.validateEvents(Object.assign(ev.initialEvents(), patch))).toBe(
      false,
    );
  expect(ev.validateEvents(ev.initialEvents())).toBe(true);
});
