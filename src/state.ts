import Decimal from "decimal.js";
import producers from "../producers.json";
import { initialEvents } from "./events";
import { initialActivities } from "./activities";
export { producers };
Decimal.set({ precision: 120 });
export type Metrics = Record<string, string>;
export type Buff = {
  id: string;
  name: string;
  kind: "rate" | "tap" | "discount";
  factor: number;
  end: number;
};
export type Note = { title: string; body: string; time: number; id: number };
export const defaults = {
  lang: "en" as "en" | "es",
  volume: 35,
  mute: false,
  alternate: false,
  quality: true,
  filters: true,
  particles: true,
  numbers: true,
  glaze: true,
  cursors: true,
  squash: true,
  frames: true,
  font: false,
  compact: true,
  short: false,
  warn: false,
  extra: false,
  confirmCrystal: true,
  named: true,
  gentle: false,
  sleep: false,
  reader: false,
  reduced: false,
  contrast: false,
  reminders: true,
  theme: 0,
  wall: 0,
  skin: 0,
  flavor: 0,
};
export function initial(now = Date.now()) {
  const list = (): string[] => [],
    nums = (): number[] => [],
    metrics = (): Metrics => ({
      produced: "0",
      handmade: "0",
      manualClicks: "0",
      peakRawCps: "0",
      spent: "0",
      lost: "0",
      refunded: "0",
      sunDropsClicked: "0",
      special: "0",
    });
  return {
    now,
    active: 0,
    start: now,
    born: now,
    name: "Pixie's Candy Shop",
    bank: "0",
    run: metrics(),
    life: metrics(),
    flags: {} as Record<string, boolean>,
    owned: producers.map(() => 0),
    paid: producers.map(list),
    levels: producers.map(() => 0),
    perks: list(),
    ever: list(),
    seen: list(),
    known: nums(),
    pins: list(),
    awards: {} as Record<string, number>,
    stars: "0",
    fresh: false,
    clean: true,
    used: nums(),
    maxOwned: 0,
    purchases: 0,
    bought: list(),
    quiet: false,
    shield: false,
    settings: { ...defaults },
    events: initialEvents(),
    activities: initialActivities(),
    buffs: [] as Buff[],
    raw: "0",
    effective: "0",
    click: "1",
    season: "",
    fortunes: 0,
    researchEnd: 0,
    notes: [] as Note[],
    seq: 0,
    streams: {} as Record<string, number>,
    seed: now >>> 0 || 1,
    rapid: nums(),
    hidden: nums(),
    flavors: [0],
    portrait: [0, 0, 0],
    addons: [] as { id: string; color: string; enabled: boolean }[],
    lastBackup: now,
    reminded: now,
  };
}
export type Game = ReturnType<typeof initial>;
export type Props = {
  g: Game;
  act: (fn: () => void) => void;
  open: (page: string) => void;
};
export function add(record: Metrics, key: string, amount: Decimal.Value) {
  record[key] = new Decimal(record[key] || 0).plus(amount).toString();
}
export function earn(g: Game, amount: Decimal.Value, kind = "special") {
  const d = new Decimal(amount);
  if (!d.isFinite() || d.lte(0)) return;
  g.bank = d.plus(g.bank).toString();
  for (const r of [g.run, g.life]) {
    add(r, "produced", d);
    if (kind !== "produced") add(r, kind, d);
  }
}
export function spend(g: Game, amount: Decimal.Value) {
  const d = new Decimal(amount);
  if (!d.isFinite() || d.lt(0) || d.gt(g.bank)) return false;
  g.bank = new Decimal(g.bank).minus(d).toString();
  for (const r of [g.run, g.life]) add(r, "spent", d);
  return true;
}
export function flag(g: Game, key: string) {
  g.flags[key] = true;
}
export function buff(
  g: Game,
  id: string,
  name: string,
  kind: Buff["kind"],
  factor: number,
  seconds: number,
) {
  if (!(
    seconds > 0 &&
    factor > 0 &&
    Number.isFinite(seconds) &&
    Number.isFinite(factor)
  ))
    return;
  const old = g.buffs.find((b) => b.id === id);
  const end = Math.min(
    g.now + seconds * 3000,
    Math.max(g.now, old?.end || 0) + seconds * 1000,
  );
  if (old) Object.assign(old, { end, name, factor, kind });
  else g.buffs.push({ id, name, kind, factor, end });
  if (
    g.buffs.filter(
      (b) =>
        b.end > g.now && (b.kind === "discount" ? b.factor < 1 : b.factor > 1),
    ).length > 1
  )
    flag(g, "overlap");
}
export function random(g: Game, stream: string) {
  let n =
    g.streams[stream] ??
    [...stream].reduce(
      (a, b) => (Math.imul(a, 31) + b.charCodeAt(0)) | 0,
      g.seed,
    );
  n ^= n << 13;
  n ^= n >>> 17;
  n ^= n << 5;
  g.streams[stream] = n >>> 0;
  return (n >>> 0) / 4294967296;
}
export function sky(g: Game, lo: number, hi = lo) {
  let n = 0;
  if (!g.fresh)
    for (let i = lo; i <= hi; i++)
      if (g.perks.includes("perk.sky." + String(i).padStart(2, "0"))) n++;
  return n;
}
export function count(g: Game, family: string) {
  return g.perks.filter((id) => id.startsWith("perk." + family + ".")).length;
}
export function notify(g: Game, title: string, body: string) {
  g.notes.push({ title, body, time: g.now, id: ++g.seq });
  if (g.notes.length > 100) g.notes.shift();
}
export function fmt(value: Decimal.Value, lang = "en", compact = true) {
  let d = new Decimal(value);
  if (!d.isFinite()) return "—";
  if (d.abs().gte("1e18") || (d.abs().gt(0) && d.abs().lt(0.001)))
    return d.toExponential(3).replace(".", lang === "es" ? "," : ".");
  let unit = "";
  if (compact && d.abs().gte(1e6)) {
    const i = Math.floor(d.e / 3);
    unit = ["", "", "M", "B", "T", "Qa"][i];
    d = d.div(Decimal.pow(1000, i));
  }
  return (
    d
      .toDecimalPlaces(3, Decimal.ROUND_DOWN)
      .toNumber()
      .toLocaleString(lang === "es" ? "es-MX" : "en-US", {
        maximumFractionDigits: 3,
      }) + unit
  );
}
export function t(g: Game, en: string, es: string) {
  return g.settings.lang === "es" ? es : en;
}
