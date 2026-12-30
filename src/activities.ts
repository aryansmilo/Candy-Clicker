import Decimal from "decimal.js";
import type { Game } from "./state";
import { add, buff, earn, flag, notify, random, sky, spend, t } from "./state";
import { eventMods, festivalHarvest, spawnSun, tartHarvest } from "./events";

/** Each seed is a child of two earlier entries. Starter + starter is a valid cross. */
export const seeds = [
  ["Mallow", "Malva"],
  ["Sugar pea", "Guisante dulce"],
  ["Jelly fern", "Helecho de jalea"],
  ["Honey thyme", "Tomillo de miel"],
  ["Cherry cane", "Caña de cereza"],
  ["Carob", "Algarrobo"],
  ["Dew melon", "Melón de rocío"],
  ["Truffle oak", "Roble de trufa"],
  ["Nougat nut", "Nuez de turrón"],
  ["Peach plume", "Pluma de durazno"],
  ["Caramel rose", "Rosa de caramelo"],
  ["Bonbon lily", "Lirio de bombón"],
  ["Mint palm", "Palmera de menta"],
  ["Frost pine", "Pino helado"],
  ["Marzipan moss", "Musgo de mazapán"],
  ["Pearl plum", "Ciruela perlada"],
  ["Candyfloss", "Algodón dulce"],
  ["Poppy crunch", "Amapola crujiente"],
  ["Toffee fig", "Higo de tofe"],
  ["Twilight pear", "Pera del ocaso"],
  ["Syrup star", "Estrella de sirope"],
  ["Velvet apple", "Manzana de terciopelo"],
  ["Diamond iris", "Iris de diamante"],
  ["Eternal bloom", "Flor eterna"],
].map(([en, es], i) => ({
  en,
  es,
  parents: i ? [i - 1, Math.floor((i - 1) / 2)] : [],
  maturity: 3 + (i % 5),
  death: 13 + (i % 5),
  value: 10 + i * 4,
  bonus: 1 + (i % 4),
  hue: (i * 137 + 95) % 360,
}));

export const commodities = [
  ["Fudge", "Dulce de leche"],
  ["Nibs", "Cacao"],
  ["Floss", "Algodón"],
  ["Gumdrops", "Gominolas"],
  ["Dragees", "Grageas"],
  ["Brittle", "Crocante"],
  ["Sprinkles", "Fideos"],
  ["Honeycomb", "Panal"],
].map(([en, es], i) => ({ en, es, base: 12 + 9 * i }));

export const spirits = [
  ["Cinnamon", "Canela"],
  ["Lilac", "Lila"],
  ["Clove", "Clavo"],
  ["Citron", "Cidra"],
  ["Coconut", "Coco"],
  ["Peony", "Peonía"],
  ["Hazelnut", "Avellana"],
  ["Sage", "Salvia"],
  ["Juniper", "Enebro"],
].map(([en, es], i) => ({
  en,
  es,
  rate: [20, -8, 12, -5, 8, -12, 17, -6, 13][i],
  tap: [-10, 28, -5, 18, -3, 42, -7, 24, -4][i],
}));

export const spells = [
  [
    "Fondant fountain",
    "Fuente de fondant",
    "Gain 90 s of raw output",
    "Gana 90 s de producción base",
  ],
  ["Daybreak", "Amanecer", "Summon a sun drop", "Invoca una gota solar"],
  [
    "Coupon curl",
    "Cupón curvo",
    "Machines −12% for 2 min",
    "Máquinas −12% durante 2 min",
  ],
  [
    "Copper choir",
    "Coro de cobre",
    "Triple production for 40 s",
    "Triple producción durante 40 s",
  ],
  [
    "Spare parts",
    "Repuestos",
    "Gift a random owned machine",
    "Regala una máquina que ya posees al azar",
  ],
  [
    "Warm rain",
    "Lluvia cálida",
    "Advance garden by 3 ticks",
    "Avanza el jardín 3 ciclos",
  ],
  [
    "Safety goggles",
    "Gafas de seguridad",
    "Reduce backfire risk by 80% for 3 min",
    "Reduce el riesgo de fallo un 80% durante 3 min",
  ],
  [
    "Lucky ladle",
    "Cucharón de la suerte",
    "Random available effect above",
    "Efecto disponible al azar de los anteriores",
  ],
].map(([en, es, info, detalle], i) => ({
  en,
  es,
  info,
  detalle,
  cost: [10, 18, 14, 22, 30, 12, 15, 16][i],
  risk: [0.1, 0.18, 0.12, 0.22, 0.3, 0.1, 0.1, 0.15][i],
  cooldown: [30, 90, 120, 90, 300, 30, 180, 60][i],
}));

export const crystalKinds = [
  ["Plain", "Simple", "1 crystal", "1 cristal"],
  ["Twin", "Gemelo", "1 or 2 crystals", "1 o 2 cristales"],
  [
    "Golden",
    "Dorado",
    "3 crystals and double output for 2 min",
    "3 cristales y doble producción durante 2 min",
  ],
  [
    "Tart",
    "Ácido",
    "1–3 crystals and sour weather",
    "1–3 cristales y tiempo ácido",
  ],
  [
    "Caramel",
    "Caramelo",
    "1 crystal and refill magic and swaps",
    "1 cristal y recarga magia e intercambios",
  ],
] as const;

export const loans = [
  { rate: 1.5, seconds: 60, penalty: 0.7, repay: 180 },
  { rate: 2, seconds: 180, penalty: 0.6, repay: 600 },
  { rate: 3, seconds: 300, penalty: 0.5, repay: 1800 },
];

type Plant = { seed: number; age: number };
type Lot = { qty: number; conversion: string; unitCost: string };
type Loan = { index: number; remaining: number };
const hour = 3600000;
const day = 24 * hour;
const emptyPlots = () => Array<Plant | null>(36).fill(null);
const initialMarket = () => ({
  clock: 0,
  brokers: 0,
  office: 0,
  net: "0",
  loan: null as Loan | null,
  stocks: commodities.map(({ base }) => ({
    price: base,
    trend: 0,
    history: [base],
    lots: [] as Lot[],
  })),
});
export function initialActivities() {
  return {
    crystals: 0,
    age: 0,
    variant: -1,
    found: [] as number[],
    crystalLog: [] as string[],
    refillAt: 0,
    garden: {
      known: [0],
      plots: emptyPlots(),
      soil: 0,
      paused: false,
      clock: 0,
      books: 0,
    },
    market: initialMarket(),
    aroma: {
      slots: [-1, -1, -1],
      charges: 3,
      clock: 0,
      used: [] as number[],
      trios: [] as string[],
    },
    lab: {
      magic: 0,
      ready: spells.map(() => 0),
      safeUntil: 0,
      streak: 0,
      log: [] as string[],
    },
  };
}
export type Activities = ReturnType<typeof initialActivities>;
export function resetActivities(g: Game) {
  const { garden, aroma } = g.activities;
  g.activities = {
    ...g.activities,
    garden: {
      ...initialActivities().garden,
      known: garden.known,
      books: garden.books,
    },
    market: initialMarket(),
    aroma: {
      ...initialActivities().aroma,
      used: aroma.used,
      trios: aroma.trios,
    },
    lab: initialActivities().lab,
  };
}
const validIndex = (i: number, n: number) =>
  Number.isInteger(i) && i >= 0 && i < n;
const active = (g: Game, i: number) =>
  !g.fresh && g.levels[i] > 0 && g.owned[i] > 0;
export const activityPage = (i: number) =>
  (
    ({ 2: "garden", 5: "market", 6: "aroma", 7: "lab" }) as Record<
      number,
      string
    >
  )[i] ?? "";
export const crystalsUnlocked = (g: Game) =>
  new Decimal(g.life.produced ?? 0).gte("1e9");
export const activitySpeed = (g: Game) => 1 + sky(g, 56, 63) * 0.03;
export const magicMax = (g: Game) =>
  40 + 4 * g.levels[7] + Math.floor(2 * Math.sqrt(g.owned[7]));
export const magicSpeed = (g: Game) => 0.6 * activitySpeed(g);
export const plotSize = (g: Game) =>
  Math.min(6, 2 + Math.floor(Math.max(0, g.levels[2] - 1) / 2));
export const plotIndices = (g: Game) =>
  Array.from({ length: 36 }, (_, i) => i).filter(
    (i) => i % 6 < plotSize(g) && Math.floor(i / 6) < plotSize(g),
  );
export const gardenTick = (g: Game) =>
  [15000, 9000, 24000][g.activities.garden.soil] /
  (activitySpeed(g) * eventMods(g).garden);
export const mature = (p: Plant | null) =>
  p !== null && p.age >= seeds[p.seed].maturity;
export const blend = (slots: number[]) =>
  slots.reduce(
    ({ rate, tap }, i, j) => {
      const power = [1, 0.6, 0.3][j];
      return i === -1
        ? { rate, tap }
        : {
            rate: rate * (1 + (power * spirits[i].rate) / 100),
            tap: tap * (1 + (power * spirits[i].tap) / 100),
          };
    },
    { rate: 1, tap: 1 },
  );
export function activityMods(g: Game) {
  const { garden, aroma } = g.activities;
  const { rate, tap } = active(g, 6) ? blend(aroma.slots) : { rate: 1, tap: 1 };
  const crop =
    active(g, 2) && !garden.paused
      ? garden.plots.reduce(
          (n, p) => (p && mature(p) ? n + seeds[p.seed].bonus : n),
          0,
        )
      : 0;
  return {
    rate: rate * (1 + crop / 100),
    tap,
    discount: 1,
    drop: 1,
    garden: 1,
    drain: 0,
  };
}
export function duration(ms: number) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function crystalSummary(g: Game) {
  const a = g.activities;
  return (
    a.crystals +
    " ◆ · " +
    (a.age < 23 * hour
      ? duration((23 * hour - a.age) / activitySpeed(g))
      : t(g, "ripe", "maduro"))
  );
}
export function activitySummary(g: Game, i: number) {
  const { garden, market, aroma, lab } = g.activities;
  if (!active(g, i)) return "";
  switch (i) {
    case 2:
      return garden.paused
        ? t(g, "Paused", "En pausa")
        : garden.plots.filter(mature).length + t(g, " mature", " maduras");
    case 5:
      return (
        market.stocks.reduce((n, s) => n + holding(s), 0) +
        t(g, " held", " unidades")
      );
    case 6:
      return aroma.charges + t(g, " swaps", " cambios");
    case 7:
      return (
        Math.floor(lab.magic) + "/" + magicMax(g) + t(g, " magic", " magia")
      );
    default:
      return "";
  }
}

// Sugar crystals use effective age. A resolved variant remains on disk for the full cycle.
function nextVariant(g: Game) {
  const r = random(g, "crystal");
  return r < 0.62 ? 0 : r < 0.8 ? 1 : r < 0.86 ? 2 : r < 0.94 ? 3 : 4;
}
function refillAll(g: Game) {
  Object.assign(g.activities.aroma, { charges: 3, clock: 0 });
  g.activities.lab.magic = magicMax(g);
}
function resolveCrystal(
  g: Game,
  manual: boolean,
  offline: boolean,
  remaining: number,
) {
  const a = g.activities,
    v = a.variant;
  const ok = !manual || a.age >= 23 * hour || random(g, "crystal") < 0.5;
  const qty = !ok
    ? 0
    : v === 1
      ? 1 + Math.floor(2 * random(g, "crystal"))
      : v === 2
        ? 3
        : v === 3
          ? 1 + Math.floor(3 * random(g, "crystal"))
          : 1;
  if (ok) {
    a.crystals += qty;
    if (!a.found.includes(v)) a.found.push(v);
    if (a.found.length === 5) flag(g, "rainbow");
    add(g.life, "crystalsHarvested", qty);
    if (!g.fresh) {
      if (v === 2 && remaining < 120000)
        buff(
          g,
          "goldenCrystal",
          t(g, "Golden crystal", "Cristal dorado"),
          "rate",
          2,
          120 - remaining / 1000,
        );
      if (v === 3 && !offline) tartHarvest(g);
      if (v === 4) refillAll(g);
    }
  }
  const [en, es] = crystalKinds[v];
  const result = t(g, en, es) + (ok ? " +" + qty : t(g, " shattered", " roto"));
  a.crystalLog = [result, ...a.crystalLog].slice(0, 12);
  if (!offline) notify(g, t(g, "Sugar crystal", "Cristal de azúcar"), result);
  a.variant = nextVariant(g);
  a.age = manual ? 0 : a.age - day;
}
export function harvestCrystal(g: Game) {
  if (
    !crystalsUnlocked(g) ||
    g.activities.variant < 0 ||
    g.activities.age < 20 * hour
  )
    return false;
  resolveCrystal(g, true, false, 0);
  return true;
}
export function levelUp(g: Game, i: number) {
  if (
    !validIndex(i, 20) ||
    g.fresh ||
    !g.owned[i] ||
    !crystalsUnlocked(g) ||
    g.activities.crystals < g.levels[i] + 1
  )
    return false;
  g.activities.crystals -= g.levels[i] + 1;
  g.clean = false;
  g.levels[i]++;
  if (i === 7 && g.levels[i] === 1) g.activities.lab.magic = magicMax(g);
  g.life["p" + String(i + 1).padStart(2, "0") + ".level"] = String(g.levels[i]);
  return true;
}
export function spendCrystal(g: Game, mode: "refill" | "burst") {
  const a = g.activities;
  if (!crystalsUnlocked(g) || g.fresh || a.crystals < 1 || a.refillAt > g.now)
    return false;
  if (mode === "burst" && g.levels.some((n) => n >= 10))
    buff(
      g,
      "crystalBurst",
      t(g, "Crystal burst", "Estallido de cristal"),
      "rate",
      12,
      90,
    );
  else if (
    mode === "refill" &&
    ((active(g, 7) && a.lab.magic < magicMax(g)) ||
      (active(g, 6) && a.aroma.charges < 3))
  )
    refillAll(g);
  else return false;
  a.crystals--;
  g.clean = false;
  a.refillAt = g.now + hour;
  return true;
}

// Patchwork Garden. The stride is fixed so expanding the plot never moves a plant.
export const seedCost = (g: Game, i: number) =>
  Decimal.max(1, g.raw)
    .mul(2 + i)
    .ceil();
export function plant(g: Game, plot: number, i: number) {
  const garden = g.activities.garden;
  if (
    !active(g, 2) ||
    garden.paused ||
    !plotIndices(g).includes(plot) ||
    garden.plots[plot] ||
    !garden.known.includes(i) ||
    !spend(g, seedCost(g, i))
  )
    return false;
  garden.plots[plot] = { seed: i, age: 0 };
  return true;
}
export function harvest(g: Game, plot: number, uproot = false) {
  const garden = g.activities.garden,
    p = garden.plots[plot];
  if (
    !active(g, 2) ||
    garden.paused ||
    !plotIndices(g).includes(plot) ||
    !p ||
    (!uproot && !mature(p))
  )
    return false;
  garden.plots[plot] = null;
  if (!uproot) {
    if (!garden.known.includes(p.seed)) {
      garden.known.push(p.seed);
      notify(
        g,
        t(g, "New seed", "Nueva semilla"),
        t(g, seeds[p.seed].en, seeds[p.seed].es),
      );
    }
    g.life.seedsKnown = Decimal.max(
      g.life.seedsKnown ?? 0,
      garden.known.length,
    ).toString();
    add(g.life, "matureHarvests", 1);
    earn(g, new Decimal(g.raw).mul(seeds[p.seed].value), "special");
    festivalHarvest(g);
  }
  return true;
}
export function harvestAll(g: Game, includeYoung: boolean) {
  for (const i of plotIndices(g))
    harvest(g, i, includeYoung && !mature(g.activities.garden.plots[i]));
}
export function gardenBook(g: Game) {
  const garden = g.activities.garden;
  if (!active(g, 2) || garden.known.length !== seeds.length) return false;
  garden.known = [0];
  garden.plots = emptyPlots();
  garden.books++;
  g.activities.crystals += 10;
  if (garden.books >= 2) flag(g, "gardenReset");
  return true;
}
export function soil(g: Game, value: number) {
  if (!active(g, 2) || !validIndex(value, 3)) return false;
  const garden = g.activities.garden;
  garden.soil = value;
  garden.clock = 0;
  return true;
}
export function pauseGarden(g: Game) {
  if (active(g, 2)) g.activities.garden.paused = !g.activities.garden.paused;
}
function grow(g: Game) {
  const garden = g.activities.garden;
  const cells = plotIndices(g);
  for (const i of cells) {
    const p = garden.plots[i];
    if (p && ++p.age >= seeds[p.seed].death) garden.plots[i] = null;
  }
  for (const i of cells) {
    if (garden.plots[i]) continue;
    const nearby = cells
      .filter(
        (j) =>
          Math.abs((j % 6) - (i % 6)) <= 1 &&
          Math.abs(Math.floor(i / 6) - Math.floor(j / 6)) <= 1,
      )
      .map((j) => garden.plots[j])
      .filter((p): p is Plant => mature(p))
      .map((p) => p.seed);
    if (nearby.length < 2) continue;
    const candidates = seeds
      .map((_, id) => id)
      .filter((id) => {
        const [a, b] = seeds[id].parents;
        return (
          nearby.includes(a) &&
          nearby.includes(b) &&
          (a !== b || nearby.indexOf(a) !== nearby.lastIndexOf(a))
        );
      });
    const preferred = candidates.filter((id) => !garden.known.includes(id));
    const pool = preferred.length ? preferred : candidates;
    if (pool.length && random(g, "garden") < [0.25, 0.12, 0.55][garden.soil]) {
      garden.plots[i] = {
        seed: pool[Math.floor(random(g, "garden") * pool.length)],
        age: 0,
      };
      add(g.life, "crossbreeds", 1);
    }
  }
}

// Praline Exchange. FIFO lots remember the unit conversion at entry. Selling
// returns principal plus realized movement, never an increase in the exchange rate.
type Stock = Activities["market"]["stocks"][number];
export const holding = (stock: Stock) =>
  stock.lots.reduce((n, l) => n + l.qty, 0);
export const conversion = (g: Game) => Decimal.max(1, g.run.peakRawCps ?? 0);
export const fee = (g: Game) => 0.05 - 0.004 * g.activities.market.brokers;
export const capacity = (g: Game) => 100 + g.activities.market.office * 100;
export const officeCost = (g: Game) =>
  conversion(g)
    .mul(200 * (g.activities.market.office + 1) ** 2)
    .ceil();
export const brokerCost = (g: Game) =>
  conversion(g)
    .mul(50 * (g.activities.market.brokers + 1) ** 2)
    .ceil();
export function improveMarket(g: Game, kind: "office" | "brokers") {
  if (!active(g, 5)) return false;
  const m = g.activities.market;
  if (kind === "office" && m.office < 5 && spend(g, officeCost(g))) {
    m.office++;
    g.life.officeTier = Decimal.max(
      g.life.officeTier ?? 0,
      m.office,
    ).toString();
    return true;
  }
  if (kind === "brokers" && m.brokers < 10 && spend(g, brokerCost(g))) {
    m.brokers++;
    return true;
  }
  return false;
}
export type TradeQty = 1 | 10 | 100 | "max";
export function tradeQuote(g: Game, i: number, q: TradeQty, sell: boolean) {
  const stock = g.activities.market.stocks[i];
  const units = new Decimal(stock.price).mul(
    new Decimal(1).plus(sell ? -fee(g) : fee(g)),
  );
  const unitValue = conversion(g);
  const held = holding(stock);
  const limit = sell
    ? held
    : Math.min(
        capacity(g) - held,
        new Decimal(g.bank).div(unitValue.mul(units)).floor().toNumber(),
      );
  const qty = q === "max" ? limit : q;
  let candy = new Decimal(0),
    profit = new Decimal(0);
  if (sell) {
    let remaining = qty;
    for (const lot of stock.lots) {
      const n = Math.min(remaining, lot.qty);
      candy = candy.plus(units.mul(n).mul(lot.conversion));
      profit = profit.plus(units.minus(lot.unitCost).mul(n));
      remaining -= n;
      if (!remaining) break;
    }
  } else candy = unitValue.mul(units).mul(qty);
  return {
    valid: qty > 0 && qty <= limit,
    candy,
    profit,
    units,
    qty,
    unitValue,
  };
}
export function trade(g: Game, i: number, q: TradeQty, sell: boolean) {
  if (
    !active(g, 5) ||
    !validIndex(i, commodities.length) ||
    ![1, 10, 100, "max"].includes(q) ||
    typeof sell !== "boolean"
  )
    return false;
  const { valid, candy, profit, qty, units, unitValue } = tradeQuote(
    g,
    i,
    q,
    sell,
  );
  if (!valid) return false;
  const m = g.activities.market;
  const stock = m.stocks[i];
  if (!sell) {
    if (!spend(g, candy)) return false;
    const last = stock.lots.at(-1);
    if (last && unitValue.eq(last.conversion) && units.eq(last.unitCost))
      last.qty += qty;
    else
      stock.lots.push({
        qty,
        conversion: unitValue.toString(),
        unitCost: units.toString(),
      });
  } else {
    let n = qty;
    while (n > 0) {
      const lot = stock.lots[0],
        used = Math.min(n, lot.qty);
      lot.qty -= used;
      n -= used;
      if (lot.qty === 0) stock.lots.shift();
    }
    g.bank = new Decimal(g.bank).plus(candy).toString();
    for (const ledger of [g.life, g.run]) add(ledger, "refunded", candy);
    m.net = new Decimal(m.net).plus(profit).toString();
    if (profit.gt(0)) add(g.life, "profitableSales", 1);
    g.life.bestNetProfitUnits = Decimal.max(
      g.life.bestNetProfitUnits ?? 0,
      m.net,
    ).toString();
    if (new Decimal(m.net).gte(1e6)) flag(g, "trade");
  }
  return true;
}
export function takeLoan(g: Game, index: number) {
  if (
    !active(g, 5) ||
    !validIndex(index, loans.length) ||
    g.activities.market.loan
  )
    return false;
  const { rate, seconds, repay } = loans[index];
  g.activities.market.loan = { index, remaining: (seconds + repay) * 1000 };
  g.clean = false;
  buff(
    g,
    "pralineAdvance",
    t(g, "Praline advance", "Anticipo de praliné"),
    "rate",
    rate,
    seconds,
  );
  return true;
}
function moveMarket(g: Game) {
  g.activities.market.stocks.forEach((s, i) => {
    const { base } = commodities[i];
    const shock =
      random(g, "market") < 0.06 ? (random(g, "market") - 0.5) * base : 0;
    s.trend = Math.max(
      -3,
      Math.min(3, s.trend * 0.8 + (random(g, "market") - 0.5) * 2),
    );
    const delta =
      s.trend +
      (base - s.price) * 0.07 +
      shock +
      (random(g, "market") - 0.5) * 4;
    s.price =
      Math.round(Math.max(2, Math.min(2 * base + 10, s.price + delta)) * 100) /
      100;
    s.history = [...s.history.slice(-35), s.price];
  });
}

// Scent spirits. Removing or swapping consumes one of three regenerating charges.
export function equipSpirit(g: Game, slot: number, i: number) {
  const a = g.activities.aroma;
  if (
    !active(g, 6) ||
    !validIndex(slot, 3) ||
    !validIndex(i + 1, spirits.length + 1) ||
    !a.charges ||
    a.slots[slot] === i ||
    (i !== -1 && a.slots.includes(i))
  )
    return false;
  a.slots[slot] = i;
  a.charges--;
  if (i >= 0 && !a.used.includes(i)) a.used.push(i);
  g.life.distinctAromasUsed = String(a.used.length);
  if (!a.slots.includes(-1)) {
    const key = [...a.slots].sort().join("");
    if (!a.trios.includes(key)) a.trios.push(key);
    g.life.distinctTrios = String(a.trios.length);
  }
  return true;
}

export const risk = (g: Game, i: number) =>
  spells[i].risk * (g.activities.lab.safeUntil > g.now ? 0.2 : 1);
export function spellAllowed(g: Game, i: number) {
  if (!active(g, 7) || !validIndex(i, spells.length)) return false;
  if (i === 1) return !g.quiet && g.events.drops.length < 12;
  if (i === 5)
    return (
      active(g, 2) &&
      !g.activities.garden.paused &&
      g.activities.garden.plots.some(Boolean)
    );
  return true;
}
export function cast(g: Game, i: number) {
  if (!spellAllowed(g, i)) return false;
  const { lab } = g.activities;
  const spell = spells[i];
  if (lab.magic < spell.cost || lab.ready[i] > g.now) return false;
  lab.magic -= spell.cost;
  lab.ready[i] = g.now + spell.cooldown * 1000;
  add(g.life, "casts", 1);
  add(g.run, "casts", 1);
  const success = random(g, "magic") >= risk(g, i);
  let result = "";
  if (!success) {
    lab.streak = 0;
    add(g.life, "backfires", 1);
    result = t(
      g,
      "Backfire: −25% production for 30 s",
      "Fallo: −25% de producción por 30 s",
    );
    buff(
      g,
      "labSmoke",
      t(g, "Lab smoke", "Humo de laboratorio"),
      "rate",
      0.75,
      30,
    );
  } else {
    add(g.life, "successes", 1);
    lab.streak++;
    if (lab.streak >= 25) flag(g, "perfect");
    const choices = [0, 1, 2, 3, 4, 5, 6].filter((n) => spellAllowed(g, n));
    const effect =
      i === 7 ? choices[Math.floor(random(g, "magic") * choices.length)] : i;
    const chosen = spells[effect];
    const name = t(g, chosen.en, chosen.es);
    result = t(g, chosen.info, chosen.detalle);
    switch (effect) {
      case 0:
        earn(g, new Decimal(g.raw).mul(90), "special");
        break;
      case 1:
        spawnSun(g);
        break;
      case 2:
        buff(g, "labCoupon", name, "discount", 0.88, 120);
        break;
      case 3:
        buff(g, "labSurge", name, "rate", 3, 40);
        break;
      case 4: {
        const owned = g.owned
          .map((n, j) => (n ? j : -1))
          .filter((j) => j !== -1);
        g.clean = false;
        g.owned[owned[Math.floor(random(g, "magic") * owned.length)]]++;
        break;
      }
      case 5:
        for (let j = 0; j < 3; j++) grow(g);
        break;
      case 6:
        lab.safeUntil = g.now + 180000;
        break;
    }
  }
  const title = t(g, spell.en, spell.es);
  lab.log = [title + " · " + result, ...lab.log].slice(0, 10);
  notify(g, title, result);
  return true;
}

export function activityBoundary(g: Game) {
  const a = g.activities,
    loan = a.market.loan;
  const bounds = [Infinity];
  if (crystalsUnlocked(g)) bounds.push((day - a.age) / activitySpeed(g));
  if (active(g, 2) && !a.garden.paused && a.garden.plots.some(Boolean))
    bounds.push(gardenTick(g) - a.garden.clock);
  if (loan) {
    const repay = loans[loan.index].repay * 1000;
    bounds.push(
      loan.remaining > repay ? loan.remaining - repay : loan.remaining,
    );
  }
  return Math.max(0.001, Math.min(...bounds));
}
export function tickActivities(g: Game, ms: number, offline = false) {
  if (!Number.isFinite(ms) || ms < 0) return;
  const a = g.activities,
    { aroma, market, garden, lab } = a;
  if (crystalsUnlocked(g)) {
    if (a.variant < 0) a.variant = nextVariant(g);
    const speed = activitySpeed(g);
    a.age += ms * speed;
    while (a.age >= day)
      resolveCrystal(g, false, offline, (a.age - day) / speed);
  }
  if (market.loan) {
    const loan = market.loan;
    const { repay, penalty } = loans[loan.index];
    const before = loan.remaining;
    loan.remaining -= ms;
    if (loan.remaining <= 0) market.loan = null;
    else if (before > repay * 1000 && loan.remaining <= repay * 1000)
      buff(
        g,
        "pralineRepay",
        t(g, "Repayment", "Reembolso"),
        "rate",
        penalty,
        loan.remaining / 1000,
      );
  }
  if (active(g, 6)) {
    if (aroma.charges < 3) {
      aroma.clock += ms;
      const restored = Math.floor(aroma.clock / 60000);
      aroma.charges = Math.min(3, aroma.charges + restored);
      aroma.clock = aroma.charges === 3 ? 0 : aroma.clock % 60000;
    }
    if (!offline && !aroma.slots.includes(-1))
      add(g.life, "activeMinutesWithTrio", new Decimal(ms).div(60000));
  }
  if (active(g, 7))
    lab.magic = Math.min(magicMax(g), lab.magic + (magicSpeed(g) * ms) / 1000);
  if (offline) return;
  if (active(g, 5)) {
    market.clock += ms;
    while (market.clock >= 30000) {
      market.clock -= 30000;
      moveMarket(g);
    }
  }
  if (active(g, 2) && !garden.paused) {
    garden.clock += ms;
    const interval = gardenTick(g);
    while (garden.clock >= interval && garden.plots.some(Boolean)) {
      garden.clock -= interval;
      grow(g);
    }
    garden.clock %= interval;
  }
}

// Validate every nested array before an import becomes a live game. The market's
// net result is the one field in this module which may legitimately be negative.
export function validateActivities(a: Activities) {
  try {
    const { garden: b, market: m, aroma: r, lab: l } = a;
    const finite = (n: number, max = Number.MAX_SAFE_INTEGER) =>
      Number.isFinite(n) && n >= 0 && n <= max;
    const int = (n: number, max = Number.MAX_SAFE_INTEGER) =>
      Number.isSafeInteger(n) && finite(n, max);
    const array = (v: unknown, max: number) =>
      Array.isArray(v) && v.length <= max;
    const ids = (v: number[], max: number) =>
      array(v, max) &&
      new Set(v).size === v.length &&
      v.every((i) => validIndex(i, max));
    const log = (v: string[], max: number) =>
      array(v, max) && v.every((s) => typeof s === "string" && s.length < 256);
    const money = (s: string, min = 0) =>
      typeof s === "string" &&
      s.length <= 160 &&
      new Decimal(s).isFinite() &&
      new Decimal(s).gte(min) &&
      new Decimal(s).e < 100000;
    if (
      !int(a.crystals) ||
      !finite(a.age, day) ||
      !validIndex(a.variant + 1, 6) ||
      !ids(a.found, 5) ||
      !log(a.crystalLog, 12) ||
      !finite(a.refillAt)
    )
      return false;
    if (
      !ids(b.known, seeds.length) ||
      !b.known.includes(0) ||
      !int(b.soil, 2) ||
      !int(b.books) ||
      typeof b.paused !== "boolean" ||
      !finite(b.clock, 24000) ||
      !array(b.plots, 36) ||
      b.plots.length !== 36 ||
      !b.plots.every(
        (p) =>
          p === null ||
          (validIndex(p.seed, seeds.length) &&
            validIndex(p.age, seeds[p.seed].death)),
      )
    )
      return false;
    if (
      !int(m.brokers, 10) ||
      !int(m.office, 5) ||
      !finite(m.clock, 30000) ||
      !money(m.net, -1e25) ||
      !array(m.stocks, 8) ||
      m.stocks.length !== 8 ||
      (m.loan !== null &&
        (!validIndex(m.loan.index, loans.length) ||
          !finite(m.loan.remaining, 2100000)))
    )
      return false;
    if (
      !m.stocks.every((s, i) => {
        const price = (n: number) =>
          n >= 2 && finite(n, commodities[i].base * 2 + 10);
        return (
          price(s.price) &&
          finite(Math.abs(s.trend), 3) &&
          array(s.history, 36) &&
          s.history.length >= 1 &&
          s.history.every(price) &&
          array(s.lots, 600) &&
          s.lots.every(
            (lot) =>
              int(lot.qty, 600) &&
              lot.qty >= 1 &&
              money(lot.conversion, 1) &&
              money(lot.unitCost, 1) &&
              new Decimal(lot.unitCost).lte(200),
          ) &&
          holding(s) <= 100 + m.office * 100
        );
      })
    )
      return false;
    if (
      !ids(r.used, 9) ||
      !int(r.charges, 3) ||
      !finite(r.clock, 60000) ||
      !array(r.slots, 3) ||
      r.slots.length !== 3 ||
      !ids(
        r.slots.filter((i) => i !== -1),
        9,
      ) ||
      !log(r.trios, 84) ||
      new Set(r.trios).size !== r.trios.length ||
      !r.trios.every((k) => /^[0-8]{3}$/.test(k) && k[0] < k[1] && k[1] < k[2])
    )
      return false;
    return (
      finite(l.magic) &&
      finite(l.safeUntil) &&
      int(l.streak) &&
      log(l.log, 10) &&
      array(l.ready, 8) &&
      l.ready.length === 8 &&
      l.ready.every((n) => finite(n))
    );
  } catch {
    return false;
  }
}
