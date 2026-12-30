import D from "decimal.js";
import {
  type Game,
  type Buff,
  producers,
  spend,
  earn,
  add,
  sky,
  count,
  flag,
  initial,
  t,
  notify,
  fmt,
} from "./state";
import { evaluate, perks, unlocked, perkMods } from "./catalog";
import {
  tickActivities,
  activityBoundary,
  activityMods,
  resetActivities,
} from "./activities";
import {
  syncSeason,
  eventMods,
  escrow,
  tickEvents,
  eventBoundary,
  resetEvents,
} from "./events";
const factor = (g: Game, kind: Buff["kind"]) =>
  g.buffs.reduce(
    (v, b) => (b.kind === kind && b.end > g.now ? v.mul(b.factor) : v),
    new D(1),
  );
export const discount = (g: Game) =>
  D.max(
    0.05,
    factor(g, "discount")
      .mul(activityMods(g).discount)
      .mul(eventMods(g).discount),
  );
const growth = new D("1.15");
function marginal(i: number, n: number) {
  return growth.pow(n).times(producers[i].basePrice);
}
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
export function quote(g: Game, i: number, q = 1) {
  if (!positive(q) || q > 16384 || !Number.isInteger(i) || !producers[i])
    return new D(Infinity);
  return marginal(i, g.paid[i].length)
    .times(growth.pow(q).minus(1))
    .div(".15")
    .times(discount(g))
    .ceil();
}
export function maxBuy(g: Game, i: number) {
  if (!Number.isInteger(i) || !producers[i]) return 0;
  let lo = 0,
    hi = 1;
  while (hi <= 10000 && quote(g, i, hi).lte(g.bank)) {
    lo = hi;
    hi *= 2;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((hi + lo) / 2);
    if (quote(g, i, mid).lte(g.bank)) lo = mid;
    else hi = mid;
  }
  return Math.min(lo, 10000 - g.paid[i].length);
}
function bought(g: Game) {
  g.purchases++;
  if (new D(g.bank).eq(100)) flag(g, "receipt");
}
export function buy(g: Game, i: number, q = 1) {
  if (
    !Number.isInteger(i) ||
    !producers[i] ||
    !positive(q) ||
    g.paid[i].length + q > 10000 ||
    !revealed(g, i)
  )
    return false;
  const cost = quote(g, i, q),
    unit = marginal(i, g.paid[i].length).times(discount(g));
  if (!spend(g, cost)) return false;
  let subtotal = new D(0),
    last = new D(0),
    price = unit;
  for (let j = 0; j < q; j++) {
    subtotal = subtotal.add(price);
    const next = j === q - 1 ? cost : subtotal.ceil();
    g.paid[i].push(next.minus(last).toString());
    last = next;
    price = price.times(growth);
  }
  g.owned[i] += q;
  bought(g);
  recalc(g);
  return true;
}
export function refund(g: Game, i: number, q = 1) {
  let sum = new D(0);
  if (
    !positive(q) ||
    !Number.isInteger(i) ||
    !producers[i] ||
    q > g.paid[i].length
  )
    return sum;
  let next = marginal(i, g.paid[i].length);
  for (let j = 1; j <= q; j++) {
    const actual = new D(g.paid[i].at(-j)!);
    sum = sum.add(
      D.max(1, D.min(next.ceil().div(4).floor(), actual.div(4).round())),
    );
    next = next.div(growth);
  }
  return sum;
}
export function sell(g: Game, i: number, q = 1) {
  const amount = refund(g, i, q);
  if (!amount.gt(0)) return false;
  g.paid[i].splice(-q);
  g.owned[i] -= q;
  g.bank = amount.plus(g.bank).toString();
  for (const r of [g.run, g.life]) add(r, "refunded", amount);
  if (i === 1) flag(g, "resell");
  recalc(g);
  return true;
}
// The explicit 55-baked fixture overrides half-price discovery for the Puller.
export const revealAt = (i: number) =>
  i === 1 ? new D(60) : new D(producers[i].basePrice).div(2);
export function revealed(g: Game, i: number) {
  return g.owned[i] > 0 || new D(g.run.produced).gte(revealAt(i));
}
export function purchase(g: Game, id: string) {
  const p = perks.find((p) => p.id === id);
  if (!p || g.perks.includes(id) || !unlocked(g, p)) return false;
  if (p.family === "sky") {
    if (g.fresh || new D(g.stars).lt(p.price)) return false;
    g.stars = (BigInt(g.stars) - BigInt(p.price)).toString();
  } else {
    if (!spend(g, p.price)) return false;
    bought(g);
    g.bought.push(id);
  }
  if (p.family === "study") g.researchEnd = g.now + 60000 * p.tier;
  g.perks.push(id);
  if (!g.ever.includes(id)) g.ever.push(id);
  recalc(g);
  return true;
}
export function click(g: Game) {
  if (g.shield) return "0";
  const amount = g.click;
  earn(g, amount, "handmade");
  for (const r of [g.run, g.life]) add(r, "manualClicks", 1);
  g.rapid = g.rapid.filter((v) => g.now - v < 1000).slice(-9);
  g.rapid.push(g.now);
  if (g.rapid.length >= 10 && g.rapid[0] < g.now) flag(g, "rapid");
  recalc(g);
  return amount;
}
export function rename(g: Game, name: string) {
  name = Array.from(name.normalize("NFC").trim().replace(/\s+/g, " "))
    .slice(0, 32)
    .join("");
  if (!name || name === g.name) return false;
  g.name = name;
  flag(g, "rename");
  if (name.toLowerCase() === "pixie's pantry") flag(g, "alias");
  if (name.toLowerCase() === "midnight marzipan") flag(g, "secretName");
  return true;
}
export const morale = (g: Game) => Math.min(20, count(g, "apprentice"));
export function breakdown(g: Game) {
  const p = perkMods(g),
    a = activityMods(g),
    e = eventMods(g);
  const prestige = g.fresh
    ? 1
    : 1 + 0.01 * Math.min(1000, Number(g.life.prestigeTotal || 0));
  const modes =
    (g.quiet ? 1 + 0.25 * sky(g, 71, 72) : 1) *
    (g.shield ? 1 + 0.4 * sky(g, 73, 74) : 1);
  const global = new D(p.rate)
    .mul(prestige)
    .mul(a.rate)
    .mul(e.rate)
    .mul(modes)
    .mul(1 + morale(g) / 100);
  const units = producers.map((m, i) =>
    new D(m.baseRate)
      .mul(p.local[i])
      .mul(g.fresh ? 1 : 1 + g.levels[i] / 100)
      .mul(global),
  );
  const rates = units.map((v, i) => v.mul(g.owned[i]));
  const raw = D.sum(...rates),
    temporary = factor(g, "rate"),
    gross = raw.mul(temporary),
    effective = gross.mul(new D(1).minus(e.drain));
  const tap = raw
    .times(p.fraction)
    .plus(new D(p.flat).plus(1).times(p.tap))
    .times(a.tap)
    .times(e.tap)
    .times(factor(g, "tap"));
  return {
    raw,
    effective,
    gross,
    tap,
    rates,
    units,
    global,
    prestige,
    temporary,
    modes,
    p,
    a,
    e,
  };
}
export function recalc(g: Game) {
  syncSeason(g);
  g.maxOwned = Math.max(
    g.maxOwned,
    g.owned.reduce((a, b) => a + b, 0),
  );
  g.owned.forEach((n, i) => {
    if (n && !g.used.includes(i)) g.used.push(i);
    if (!g.known.includes(i) && revealed(g, i)) g.known.push(i);
  });
  for (let pass = 0; pass < 4; pass++) {
    const b = breakdown(g);
    g.raw = b.raw.toString();
    g.effective = b.effective.toString();
    g.click = b.tap.toString();
    for (const r of [g.run, g.life])
      r.peakRawCps = D.max(r.peakRawCps, b.raw).toString();
    const old = g.seq;
    evaluate(g);
    if (g.seq === old) break;
  }
  const seen = new Set(g.seen);
  for (const p of perks)
    if (!seen.has(p.id) && unlocked(g, p)) g.seen.push(p.id);
}
export function snapshot(g: Game) {
  return Object.freeze({
    bank: g.bank,
    raw: g.raw,
    effective: g.effective,
    click: g.click,
    owned: Object.freeze([...g.owned]),
  });
}
export function awayPolicy(g: Game) {
  const n = sky(g, 13, 22);
  return {
    n,
    cap: (6 + n) * 86400000,
    window: n * 3600000,
    first: n * 0.05,
    rest: n * 0.005,
  };
}
function produce(
  g: Game,
  b: ReturnType<typeof breakdown>,
  seconds: D,
  offline: boolean,
) {
  if (!seconds.gt(0) || b.raw.isZero()) return;
  const multiplier = offline
    ? seconds
    : seconds.mul(b.temporary).mul(new D(1).minus(b.e.drain));
  earn(g, b.raw.mul(multiplier), "passive");
  if (!offline && b.e.drain)
    escrow(g, b.gross.mul(seconds).mul(b.e.drain).toString());
  b.rates.forEach((v, i) => {
    if (v.gt(0))
      for (const r of [g.life, g.run])
        add(r, producers[i].id + ".produced", v.mul(multiplier));
  });
}
export function advance(g: Game, ms: number, offline = false, blocked = false) {
  if (!Number.isFinite(ms) || ms <= 0) return;
  if (offline) {
    const policy = awayPolicy(g),
      elapsed = Math.min(ms, policy.cap);
    const seconds = new D(Math.min(elapsed, policy.window))
      .times(policy.n)
      .times(".05")
      .plus(
        new D(Math.max(0, elapsed - policy.window))
          .times(policy.n)
          .times(".005"),
      )
      .div(1000);
    const b = breakdown(g);
    produce(g, b, seconds, true);
    g.now += ms;
    g.buffs = g.buffs.filter((b) => b.end > g.now);
    tickActivities(g, ms, true);
    tickEvents(g, ms, true, blocked);
    if (ms >= 60000 || (seconds.gt(0) && ms >= 1000))
      notify(
        g,
        t(g, "Welcome back", "De vuelta"),
        Math.floor(ms / 60000) +
          " min " +
          Math.floor((ms % 60000) / 1000) +
          " s · +" +
          b.raw.mul(seconds).toString() +
          " · " +
          (policy.n
            ? policy.cap / 86400000 + " d " + t(g, "limit", "límite")
            : t(
                g,
                "Unlock away income in Legacy",
                "Activa ingresos en Legado",
              )),
      );
    recalc(g);
    return;
  }
  // Keep the fractional remainder in Decimal: random event boundaries are
  // non-integral milliseconds; floating subtraction otherwise loses whole
  // candies at exact affordability thresholds.
  let remaining = new D(ms);
  while (remaining.gt(0)) {
    const step = D.min(
      remaining,
      Math.max(
        0.001,
        Math.min(
          ...g.buffs.map((b) => b.end - g.now),
          activityBoundary(g),
          eventBoundary(g, blocked),
        ),
      ),
    );
    const dt = step.toNumber();
    const b = breakdown(g);
    produce(g, b, step.div(1000), false);
    g.now += dt;
    g.active += dt;
    remaining = remaining.minus(step);
    g.buffs = g.buffs.filter((b) => b.end > g.now);
    tickActivities(g, dt, false);
    tickEvents(g, dt, false, blocked);
    recalc(g);
  }
}
export function threshold(n: bigint) {
  return 500000000000n * n * (n + 1n);
}
export function legacy(g: Game) {
  const earned = BigInt(new D(g.life.produced).floor().toFixed(0));
  let lo = 0n,
    hi = 1n;
  while (threshold(hi) <= earned) hi *= 2n;
  while (hi - lo > 1n) {
    const m = (hi + lo) / 2n;
    if (threshold(m) <= earned) lo = m;
    else hi = m;
  }
  const gain = lo - BigInt(g.life.prestigeTotal || "0");
  return { gain: gain > 0n ? gain : 0n, next: threshold(lo + 1n), level: lo };
}
export function reset(g: Game, fresh: boolean, challenge = false) {
  const { gain } = legacy(g);
  if (
    (fresh && !challenge) ||
    (!challenge && !gain) ||
    (challenge && fresh === g.fresh)
  )
    return false;
  if (!challenge) {
    g.stars = (BigInt(g.stars) + gain).toString();
    g.life.prestigeTotal = (
      BigInt(g.life.prestigeTotal || 0) + gain
    ).toString();
    add(g.life, "prestigeResets", 1);
  }
  const keep = [
    "born",
    "name",
    "life",
    "ever",
    "seen",
    "known",
    "pins",
    "awards",
    "stars",
    "settings",
    "events",
    "activities",
    "fortunes",
    "flags",
    "levels",
    "streams",
    "seed",
    "active",
    "flavors",
    "portrait",
    "addons",
    "lastBackup",
    "reminded",
    "notes",
    "seq",
  ] as const;
  const clean = initial(g.now);
  for (const k of keep) Object.assign(clean, { [k]: g[k] });
  Object.assign(g, clean);
  g.fresh = fresh;
  g.clean = fresh;
  g.perks = fresh
    ? []
    : [
        ...new Set([
          ...g.ever.filter((id) => id.startsWith("perk.sky.")),
          ...g.pins,
        ]),
      ];
  resetActivities(g);
  resetEvents(g);
  for (let i = 0; i < 6; i++) if (sky(g, i + 28)) g.owned[i]++;
  recalc(g);
  notify(
    g,
    t(g, "New batch", "Nuevo lote"),
    fmt(challenge ? 0 : gain.toString()) + " ★",
  );
  return true;
}
