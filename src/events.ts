import { producerEs } from "./catalog";
import Decimal from "decimal.js";
import {
  add,
  buff,
  count,
  earn,
  flag,
  fmt,
  notify,
  producers,
  random,
  sky,
  spend,
  t,
  type Game,
} from "./state";
import { activityMods } from "./activities";

export const seasons = ["snow", "heart", "bloom", "masque", "lantern"] as const;
export const seasonTitles = [
  ["Snow Kitchen", "Cocina de nieve"],
  ["Heart Atelier", "Taller de corazones"],
  ["Bloom Hunt", "Caza de flores"],
  ["Masked Market", "Mercado de máscaras"],
  ["Lantern Night", "Noche de faroles"],
] as const;
export const souvenirs = [
  ["Sled parcel", "Paquete de trineo"],
  ["Sugar heart", "Corazón de azúcar"],
  ["Painted egg", "Huevo pintado"],
  ["Silk mask", "Máscara de seda"],
  ["Ghost lantern", "Farol fantasma"],
] as const;
export const recipes = [
  ["012", "Sunrise sherbet", "Sorbete del amanecer"],
  ["021", "Orchard ice", "Hielo del huerto"],
  ["102", "Frosted jam", "Mermelada glaseada"],
  ["120", "Glacier drops", "Gotas de glaciar"],
  ["201", "Lemon confetti", "Confeti de limón"],
  ["210", "Citron cloud", "Nube cítrica"],
  ["001", "Bramble braid", "Trenza de mora"],
  ["112", "Iceberg crisp", "Crujiente polar"],
  ["220", "Tangerine twist", "Espiral de mandarina"],
  ["010", "Rose ribbon", "Cinta de rosas"],
  ["121", "Snowbell", "Campana de nieve"],
  ["202", "Marigold ring", "Anillo de caléndula"],
] as const;
export const ingredients = [
  ["Berry", "Baya"],
  ["Mint", "Menta"],
  ["Citrus", "Cítrico"],
] as const;
export const routes = [
  [
    "Peach Pier",
    "Muelle Melocotón",
    "The gulls traded a pearl for one soft chew.",
    "Las gaviotas cambiaron una perla por un caramelo.",
  ],
  [
    "Ginger Hill",
    "Colina Jengibre",
    "We rode a lift made of cinnamon sticks.",
    "Subimos en un ascensor de canela.",
  ],
  [
    "Ripple Bay",
    "Bahía Ondas",
    "Every tide left a line of sugared shells.",
    "La marea dejó conchas azucaradas.",
  ],
  [
    "Jelly Pines",
    "Pinar de gelatina",
    "The pines hummed when we rang the bell.",
    "Los pinos cantaron al oír la campana.",
  ],
  [
    "Dawn Crater",
    "Cráter del alba",
    "A warm wind spun a ribbon of pink glass.",
    "El viento cálido hiló una cinta de cristal rosa.",
  ],
  [
    "Marzipan Vale",
    "Valle Mazapán",
    "The smallest bakery here has seven chimneys.",
    "La panadería más pequeña tiene siete chimeneas.",
  ],
  [
    "Velvet Dunes",
    "Dunas de terciopelo",
    "A cart on skis carried our parcels across.",
    "Un carro con esquís cruzó con nuestros paquetes.",
  ],
  [
    "Fennel Lake",
    "Lago Hinojo",
    "The last ferry always waits for a candy box.",
    "El último barco siempre espera una caja de dulces.",
  ],
  [
    "Nougat Ridge",
    "Sierra Turrón",
    "We saw the whole valley through a jelly lens.",
    "Vimos el valle con una lente de gelatina.",
  ],
  [
    "Satin Pass",
    "Paso Satén",
    "Silk flags mark the road through the fog.",
    "Banderas de seda señalan el camino en la niebla.",
  ],
  [
    "Plum Moon",
    "Luna Ciruela",
    "The stamp glows after midnight.",
    "El sello brilla después de medianoche.",
  ],
  [
    "Honey Cape",
    "Cabo Miel",
    "Home at last, with twelve new stories.",
    "Por fin en casa, con doce historias nuevas.",
  ],
] as const;

const headlines = [
  [
    "Your first batch of candy is ready!",
    "¡Tu primera tanda de dulces está lista!",
  ],
  ["A ribbon curls in the mixing bowl.", "Una cinta se riza en el tazón."],
  ["Pixie puts the kettle on.", "Pixie calienta la tetera."],
  ["A little pink light fills the window.", "Una luz rosa llena la ventana."],
  [
    "The first sprinkle lands just right.",
    "La primera chispa cae en su sitio.",
  ],
  ["A neighbor asks for the recipe.", "Un vecino pide la receta."],
  [
    "The tasting spoon is missing again.",
    "Ha vuelto a desaparecer la cuchara.",
  ],
  ["Pink wrappers catch the light.", "Los envoltorios rosas reflejan la luz."],
  ["Do you smell vanilla?", "¿Hueles la vainilla?"],
  ["The bell above the door rings.", "Suena la campana de la puerta."],
  ["Tiny hands fold tiny corners.", "Manitas doblan pequeñas esquinas."],
  ["It takes two to twist taffy.", "Hacen falta dos para estirar el caramelo."],
  [
    "One last taste before the next batch.",
    "Una última prueba antes de otra tanda.",
  ],
  ["The cellar smells like ripe berries.", "El sótano huele a bayas maduras."],
  ["A jar rolls gently to a stop.", "Un tarro rueda hasta detenerse."],
  ["Sugar dust settles on the windowsill.", "El azúcar se posa en la ventana."],
  ["The scales tip in your favor.", "La balanza se inclina a tu favor."],
  [
    "The baker whistles in three flavors.",
    "El panadero silba en tres sabores.",
  ],
  [
    "A postcard arrives with a sticky stamp.",
    "Llega una postal con un sello pegajoso.",
  ],
  ["The queue reaches the fountain.", "La cola llega hasta la fuente."],
  [
    "Presses print ribbons by the mile.",
    "Las prensas imprimen kilómetros de cintas.",
  ],
  ["Who packed the secret sandwich?", "¿Quién preparó el bocadillo secreto?"],
  ["The harbor sends for more sherbet.", "El puerto pide más sorbete."],
  ["An extra cart leaves before dawn.", "Sale otro carro antes del alba."],
  ["The market opens on a sweet note.", "El mercado abre con una nota dulce."],
  [
    "New perfume: a rainy day in June.",
    "Nuevo perfume: un día de lluvia en junio.",
  ],
  ["The clock chimes in caramel.", "El reloj da campanadas de caramelo."],
  ["Cocoa futures look delicious.", "Los futuros del cacao se ven deliciosos."],
  ["A parcel hums all the way home.", "Un paquete tararea hasta casa."],
  [
    "Every lane has its own candy cart.",
    "Cada calle tiene su carro de dulces.",
  ],
  [
    "The ferry sails on a sea of fudge.",
    "El barco navega por un mar de dulce de leche.",
  ],
  ["The north wind smells of nougat.", "El viento del norte huele a turrón."],
  [
    "The laboratory invents edible silence.",
    "El laboratorio inventa el silencio comestible.",
  ],
  [
    "A crystal reflects a second kitchen.",
    "Un cristal refleja una segunda cocina.",
  ],
  ["A clever kettle boils backwards.", "Una tetera ingeniosa hierve al revés."],
  [
    "Twilight brings the truffle train.",
    "Al anochecer llega el tren de trufas.",
  ],
  ["The clouds line up for seconds.", "Las nubes hacen cola para repetir."],
  ["A tiny dragon circles the chimney.", "Un dragoncito rodea la chimenea."],
  ["The whole hill glitters after dark.", "Toda la colina brilla de noche."],
  ["Candy echoes across the valley.", "Los dulces resuenan por el valle."],
  ["A constellation orders a sampler.", "Una constelación pide un surtido."],
  ["The moon has discovered mint.", "La luna ha descubierto la menta."],
  [
    "Orbiting bonbons return for repairs.",
    "Los bombones en órbita vuelven al taller.",
  ],
  [
    "Time unfolds like a paper wrapper.",
    "El tiempo se abre como un envoltorio.",
  ],
  [
    "A wish comes true in raspberry red.",
    "Un deseo se cumple en rojo frambuesa.",
  ],
  [
    "A spiral reaches the last star.",
    "Una espiral alcanza la última estrella.",
  ],
  [
    "The sky signs for a second delivery.",
    "El cielo firma una segunda entrega.",
  ],
  [
    "The universe fits in a candy jar.",
    "El universo cabe en un tarro de dulces.",
  ],
  [
    "Tomorrow tastes like today, only sweeter.",
    "Mañana sabe a hoy, pero más dulce.",
  ],
  [
    "Even dreams need a pinch of salt.",
    "Hasta los sueños necesitan una pizca de sal.",
  ],
] as const;

type Drop = {
  id: number;
  kind: "sun" | "storm" | "link" | "sour" | "festival";
  left: number;
  group: number;
  index: number;
};
type Puff = { id: number; pearl: boolean; hp: number; stored: string };
type Ticket = { recipe: number; quantity: number; route: number };
type Mission = { key: string; metric: string; base: string; goal: number };
const emptyMission = (): Mission => ({
  key: "",
  metric: "manualClicks",
  base: "0",
  goal: 0,
});
export function initialEvents() {
  return {
    seq: 0,
    sunIn: 0,
    seasonIn: 90000,
    puffIn: 45000,
    newsIn: 30000,
    news: 0,
    cycles: 0,
    fortune: false,
    pity: 0,
    drops: [] as Drop[],
    puffs: [] as Puff[],
    stormHits: {} as Record<string, number>,
    pearlMisses: 0,
    released: false,
    truceEnd: 0,
    ceasefire: false,
    manualSeason: "",
    seasonEnd: 0,
    activation: "",
    collection: [] as number[],
    sleigh: 0,
    rank: 0,
    auras: [] as number[],
    treats: [] as number[],
    petTime: 0,
    stock: [0, 0, 0],
    carries: [0, 0, 0],
    learned: [] as number[],
    tickets: [] as Ticket[],
    routeSteps: routes.map(() => 0),
    postcards: routes.map(() => 0),
    daily: emptyMission(),
    weekly: emptyMission(),
    claims: { daily: "", weekly: "", present: "" },
  };
}
export type Events = ReturnType<typeof initialEvents>;
export function resetEvents(g: Game) {
  const {
    treats,
    learned,
    postcards,
    routeSteps,
    claims,
    daily,
    weekly,
    petTime,
    manualSeason,
    seasonEnd,
    cycles,
    activation,
    collection,
    sleigh,
    pearlMisses,
  } = g.events;
  g.events = {
    ...initialEvents(),
    treats,
    learned,
    postcards,
    routeSteps,
    claims,
    daily,
    weekly,
    petTime,
    manualSeason,
    seasonEnd,
    cycles,
    activation,
    collection,
    sleigh,
    pearlMisses,
  };
  syncSeason(g);
}
function inc(g: Game, key: string, amount = 1) {
  add(g.life, key, amount);
  add(g.run, key, amount);
}
function payout(g: Game, amount: Decimal.Value, title: string) {
  const value = new Decimal(amount).floor();
  earn(g, value, "special");
  notify(
    g,
    title,
    "+" + fmt(value, g.settings.lang) + t(g, " candies", " dulces"),
  );
}
export function calendar(now: number): string {
  const date = new Date(now),
    n = (date.getMonth() + 1) * 100 + date.getDate();
  return n >= 1215
    ? "snow"
    : n >= 207 && n <= 215
      ? "heart"
      : n >= 405 && n <= 420
        ? "bloom"
        : n >= 330 && n <= 402
          ? "masque"
          : n >= 1020 && n <= 1031
            ? "lantern"
            : "";
}
function seasonId(id: string) {
  return seasons.findIndex((item) => item === id);
}
export function seasonName(g: Game, id = g.season) {
  const names = seasonTitles[seasonId(id)];
  return names ? t(g, names[0], names[1]) : t(g, "No festival", "Sin festival");
}
export function syncSeason(g: Game) {
  const e = g.events,
    manual = e.seasonEnd > g.now && !g.fresh,
    current = manual ? e.manualSeason : calendar(g.now);
  const activation =
    current + "-" + (manual ? e.seasonEnd : new Date(g.now).getFullYear());
  if (e.activation !== activation) {
    e.activation = activation;
    e.collection = [];
    e.seasonIn = 90000;
    e.drops = e.drops.filter((d) => d.kind !== "festival");
  }
  g.season = current;
}
export function switchSeason(g: Game, id: string) {
  if (!sky(g, 42) || seasonId(id) < 0 || g.season === id) return false;
  g.events.manualSeason = id;
  g.events.seasonEnd = g.now + 86400000;
  syncSeason(g);
  return true;
}
export function headline(g: Game) {
  if (g.events.fortune)
    return t(
      g,
      "Fortune! Catch a secret recipe",
      "¡Fortuna! Atrapa una receta secreta",
    );
  const stage = g.owned[15]
    ? 4
    : g.owned[8]
      ? 3
      : g.owned[4]
        ? 2
        : g.owned[1]
          ? 1
          : 0;
  const item = headlines[stage * 10 + g.events.news];
  return t(g, item[0], item[1]);
}
export function cycleNews(g: Game, manual = true) {
  const e = g.events;
  if (manual) {
    if (++e.cycles >= 20) flag(g, "ticker");
    if (e.fortune && sky(g, 34) && g.fortunes < 20) {
      g.fortunes++;
      notify(
        g,
        t(g, "Lucky recipe", "Receta de la suerte"),
        t(g, "New in the store: ", "Nuevo en la tienda: ") +
          t(g, producers[g.fortunes - 1].name, producerEs[g.fortunes - 1]),
      );
    }
  }
  e.news = (e.news + 1) % 10;
  e.newsIn = 30000;
  e.fortune = false;
  if (
    !manual &&
    sky(g, 34) &&
    g.fortunes < 20 &&
    (++e.pity >= 8 || random(g, "news") < 0.12)
  ) {
    e.fortune = true;
    e.pity = 0;
  }
}
function sun(g: Game, n: number) {
  return g.perks.filter(
    (id) =>
      id.startsWith("perk.sun.") && (Number(id.slice(-2)) - 1) % 5 === n - 1,
  ).length;
}
export function aura(g: Game, id: "passive" | "active" | "garden" | "drop") {
  const index = ["passive", "active", "garden", "drop"].indexOf(id);
  if (!sky(g, 48) || !g.events.auras.includes(index)) return 1;
  return 1 + [0.1, 0.25, 0.2, 0.15][index] * (1 + 0.1 * sky(g, 49, 55));
}
export function eventMods(g: Game) {
  const album = g.fresh ? 0 : g.events.postcards.filter(Boolean).length;
  return {
    rate: aura(g, "passive") * (1 + 0.01 * album),
    tap: aura(g, "active"),
    discount: 1,
    drop: aura(g, "drop") * (1 + 0.05 * (sky(g, 35, 41) + sun(g, 1))),
    garden: aura(g, "garden"),
    drain: g.events.puffs.length * 0.02,
  };
}

export function sourStage(g: Game) {
  return Math.floor(count(g, "study") / 5);
}
function atPeace(g: Game) {
  return g.events.ceasefire || g.events.truceEnd > g.now;
}
function addDrop(
  g: Game,
  kind: Drop["kind"],
  left: number,
  group = 0,
  index = 0,
) {
  const e = g.events;
  if (e.drops.length >= 12) return false;
  e.drops.push({ id: ++e.seq, kind, left, group, index });
  if (
    e.drops.filter((d) => d.kind !== "festival" && d.kind !== "sour").length >=
    4
  )
    flag(g, "swarm");
  return true;
}
export function spawnSun(g: Game) {
  return addDrop(g, "sun", 12000 * (1 + 0.1 * sun(g, 2)));
}
function growPuff(g: Game) {
  const e = g.events;
  if (e.puffs.length >= 10 || atPeace(g)) return false;
  const pearl = e.pearlMisses >= 49 || random(g, "pearl") < 0.025;
  if (pearl) e.pearlMisses = 0;
  else e.pearlMisses++;
  e.puffs.push({ id: ++e.seq, pearl, hp: 3, stored: "0" });
  if (e.puffs.length === 10 && !e.released) flag(g, "allPuffs");
  return true;
}
export function tartHarvest(g: Game) {
  if (!g.fresh) growPuff(g);
}
export function escrow(g: Game, amount: string) {
  const puffs = g.events.puffs;
  if (!puffs.length) return;
  const share = new Decimal(amount).div(puffs.length);
  puffs.forEach((p, i) => {
    p.stored = new Decimal(p.stored)
      .plus(
        i === 0
          ? new Decimal(amount).minus(share.mul(puffs.length - 1))
          : share,
      )
      .toString();
  });
}
export function puffTap(g: Game, id: number) {
  const e = g.events,
    p = e.puffs.find((p) => p.id === id);
  if (!p) return false;
  if (--p.hp > 0) return true;
  e.puffs = e.puffs.filter((p) => p.id !== id);
  e.released = true;
  inc(g, "sourPuffsPopped");
  if (p.pearl) flag(g, "rarePuff");
  const reward = new Decimal(p.stored).mul(p.pearl ? 2 : 1.1);
  earn(g, reward, "special");
  notify(
    g,
    t(g, "Puff released", "Nube liberada"),
    "+" + fmt(reward, g.settings.lang),
  );
  if (g.season === "bloom" || g.season === "lantern") festivalReward(g);
  return true;
}
export function peaceCost(g: Game, permanent: boolean) {
  return Decimal.max(100, new Decimal(g.raw).mul(permanent ? 600 : 60)).ceil();
}
export function peace(g: Game, permanent: boolean) {
  const e = g.events;
  if (permanent && e.ceasefire) {
    e.ceasefire = false;
    e.truceEnd = 0;
    e.released = false;
    return true;
  }
  if (
    !sourStage(g) ||
    e.ceasefire ||
    (!permanent && atPeace(g)) ||
    !spend(g, peaceCost(g, permanent))
  )
    return false;
  e.drops = e.drops.filter((d) => d.kind !== "sour");
  for (const p of e.puffs) earn(g, p.stored, "special");
  e.puffs = [];
  e.released = false;
  e.ceasefire = permanent;
  e.truceEnd = permanent ? 0 : g.now + 1800000;
  g.purchases++;
  return true;
}
function sunGift(g: Game, seconds: number, floor: number, limit = 1) {
  const amount = Decimal.max(
    floor,
    Decimal.min(
      new Decimal(g.raw).mul(seconds),
      new Decimal(g.bank).mul(limit).plus(floor),
    ),
  );
  return amount.mul(1 + 0.15 * sun(g, 3)).floor();
}
function sourReward(g: Game) {
  inc(g, "sourDropsClicked");
  const roll = random(g, "sour");
  if (roll < 0.03)
    buff(g, "redLightning", t(g, "Red lightning", "Rayo rojo"), "rate", 666, 6);
  else if (roll < 0.38) {
    const loss = Decimal.min(
      new Decimal(g.bank).mul(0.05),
      Decimal.max(15, new Decimal(g.raw).mul(600)),
    )
      .mul(1 - 0.1 * sun(g, 5))
      .floor();
    g.bank = new Decimal(g.bank).minus(loss).toString();
    for (const r of [g.run, g.life]) add(r, "lost", loss);
    notify(
      g,
      t(g, "Sour spill", "Derrame agrio"),
      "−" + fmt(loss, g.settings.lang),
    );
  } else if (roll < 0.7)
    buff(
      g,
      "sourWeather",
      t(g, "Sour weather", "Tiempo agrio"),
      "rate",
      0.5,
      66,
    );
  else
    buff(
      g,
      "gumJam",
      t(g, "Sticky machinery", "Máquinas pegajosas"),
      "rate",
      0.75,
      35,
    );
}
export function catchDrop(g: Game, id: number) {
  const e = g.events,
    d = e.drops.find((item) => item.id === id);
  if (!d || d.left <= 0) return false;
  e.drops = e.drops.filter((item) => item.id !== id);
  if (d.kind === "festival") {
    festivalReward(g);
    return true;
  }
  if (d.kind === "sour") {
    sourReward(g);
    return true;
  }
  if (d.left <= 1000) flag(g, "empty");
  inc(g, "sunDropsClicked");
  if (d.kind === "storm") {
    const hits = (e.stormHits[d.group] = (e.stormHits[d.group] || 0) + 1);
    if (hits >= 8) flag(g, "burst");
    earn(g, sunGift(g, 5, 2));
    if (hits === 8)
      notify(
        g,
        t(g, "Eight in a storm!", "¡Ocho en la tormenta!"),
        t(g, "Each piece pays separately.", "Cada pieza paga por separado."),
      );
    if (!e.drops.some((item) => item.group === d.group))
      delete e.stormHits[d.group];
  } else if (d.kind === "link") {
    if (d.index >= 5) flag(g, "links");
    payout(
      g,
      sunGift(g, d.index * 12, 5 * d.index),
      t(g, "Chain ", "Cadena ") + d.index + "/7",
    );
    if (d.index < 7)
      addDrop(g, "link", 1000 * (5 + sun(g, 4)), d.group, d.index + 1);
  } else {
    const r = random(g, "sunReward"),
      duration = 1 + 0.1 * sun(g, 2);
    const units = g.owned.reduce((a, b) => a + b, 0);
    if (!units || r < 0.35 || (r >= 0.95 && !g.events.rank))
      payout(g, sunGift(g, 900, 15, 0.15), t(g, "Sun parcel", "Paquete solar"));
    else if (r < 0.65)
      buff(
        g,
        "sunRush",
        t(g, "Sun rush", "Fiebre solar"),
        "rate",
        7,
        77 * duration,
      );
    else if (r < 0.73)
      buff(
        g,
        "tapRush",
        t(g, "Tap rush", "Toque veloz"),
        "tap",
        777,
        13 * duration,
      );
    else if (r < 0.83)
      buff(
        g,
        "assembly",
        t(g, "Full house", "Lleno total"),
        "rate",
        1 + Math.min(10, units * 0.1),
        45 * duration,
      );
    else if (r < 0.89) {
      e.stormHits[d.id] = 0;
      for (let i = 0; i < 10; i++)
        addDrop(g, "storm", 1000 * (10 + sun(g, 4)), d.id, i);
      notify(
        g,
        t(g, "Sugar storm", "Tormenta de azúcar"),
        t(
          g,
          "Catch eight! Tab through the drops.",
          "¡Atrapa ocho! Usa Tab para pasar de una a otra.",
        ),
      );
    } else if (r < 0.95) addDrop(g, "link", 1000 * (5 + sun(g, 4)), d.id, 1);
    else
      buff(
        g,
        "flight",
        t(g, "Dragon flight", "Vuelo del dragón"),
        "tap",
        30 + e.rank * 12,
        20 * duration,
      );
  }
  return true;
}
function festivalReward(g: Game) {
  const i = seasonId(g.season);
  if (i < 0) return;
  const e = g.events;
  inc(g, g.season + ".drops");
  const missing = Array.from({ length: 10 }, (_, i) => i).filter(
    (k) => !e.collection.includes(k),
  );
  if (missing.length)
    e.collection.push(
      missing[Math.floor(random(g, "season") * missing.length)],
    );
  if (g.season === "bloom" && e.collection.length === 10) flag(g, "egg");
  if (g.season === "masque")
    buff(
      g,
      "masque",
      t(g, "Market coupon", "Cupón de mercado"),
      "discount",
      0.9,
      35,
    );
  const bonus =
    g.season === "snow" && !g.fresh
      ? e.sleigh
      : g.season === "heart"
        ? e.collection.length
        : 0;
  const value = Decimal.max(5, new Decimal(g.raw).mul(20))
    .mul(1 + 0.2 * sky(g, 43 + i))
    .mul(1 + bonus * 0.1);
  payout(g, value, t(g, souvenirs[i][0], souvenirs[i][1]));
}
export function festivalHarvest(g: Game) {
  if (g.season === "bloom" && random(g, "egg") < 0.25) festivalReward(g);
}
export function sleighCost(g: Game) {
  return Decimal.pow(10, g.events.sleigh + 3);
}
export function upgradeSleigh(g: Game) {
  if (
    g.fresh ||
    g.season !== "snow" ||
    g.events.sleigh >= 10 ||
    !spend(g, sleighCost(g))
  )
    return false;
  g.events.sleigh++;
  g.purchases++;
  return true;
}
export function trainingCost(g: Game) {
  const rank = g.events.rank;
  return {
    candies: Decimal.pow(10, rank + 3),
    machine: rank >= 5 ? rank - 5 : -1,
    units: rank >= 5 ? rank - 3 : 0,
  };
}
export function trainDragon(g: Game) {
  const e = g.events,
    { candies, machine, units } = trainingCost(g);
  if (
    !sky(g, 48) ||
    e.rank >= 10 ||
    (machine >= 0 && g.owned[machine] < units) ||
    !spend(g, candies)
  )
    return false;
  if (machine >= 0) {
    g.owned[machine] -= units;
    g.paid[machine].splice(g.owned[machine]);
  }
  e.rank++;
  g.purchases++;
  g.life.dragonPeakRank = String(
    Math.max(e.rank, Number(g.life.dragonPeakRank || 0)),
  );
  notify(
    g,
    t(g, "Sugar dragon", "Dragón de azúcar"),
    t(g, "Rank ", "Rango ") + e.rank,
  );
  return true;
}
export function equipAura(g: Game, index: number) {
  const e = g.events;
  if (
    !sky(g, 48) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > 3 ||
    e.rank < index + 1
  )
    return false;
  if (e.auras.includes(index)) e.auras = e.auras.filter((id) => id !== index);
  else e.auras = [...e.auras, index].slice(e.rank === 10 ? -2 : -1);
  return true;
}
export const treats = [
  ["Comet crumb", "Miga de cometa"],
  ["Rain pudding", "Flan de lluvia"],
  ["Lime feather", "Pluma de lima"],
  ["Moon wafer", "Oblea lunar"],
  ["Star honey", "Miel estelar"],
] as const;
export function petDragon(g: Game) {
  const e = g.events;
  if (!sky(g, 48) || !e.rank || e.petTime > g.now) return false;
  e.petTime = g.now + 300000;
  const missing = treats.map((_, i) => i).filter((i) => !e.treats.includes(i));
  const treat = missing.length
    ? missing[Math.floor(random(g, "pet") * missing.length)]
    : -1;
  if (treat >= 0) e.treats.push(treat);
  g.life.dragonTreatsFound = String(e.treats.length);
  notify(
    g,
    t(g, "Purr, fizz, pop!", "¡Ronroneo y burbujas!"),
    treat < 0
      ? t(g, "Your dragon nuzzles your hand.", "Tu dragón te acaricia la mano.")
      : t(g, treats[treat][0], treats[treat][1]),
  );
  return true;
}

export function productionPeriods(g: Game) {
  return [0, 1, 2].map(
    (i) => 30000 / (1 + Math.min(4, g.owned[[2, 1, 3][i]] * 0.1)),
  );
}
function makeTicket(g: Game, old?: Ticket): Ticket {
  const pick = () => Math.floor(random(g, "ticket") * 12);
  const recipe = pick(),
    route = pick();
  return {
    recipe: recipe === old?.recipe ? (recipe + 1) % 12 : recipe,
    quantity: 1 + Math.floor(random(g, "ticket") * 3),
    route: route === old?.route ? (route + 1) % 12 : route,
  };
}
export function orderCost(q: number) {
  return new Decimal(1000).mul(q);
}
export function orderReward(g: Game, q: number) {
  return Decimal.max(5000, new Decimal(g.raw).mul(45))
    .mul(q)
    .mul(1 + 0.25 * sky(g, 75, 78))
    .floor();
}
export function needs(id: number, q = 1) {
  return ingredients
    .map((_, i) => recipes[id][0].split(String(i)).length - 1)
    .map((n) => n * q);
}
function sufficient(g: Game, id: number, q: number) {
  return !!g.owned[4] && needs(id, q).every((n, i) => n <= g.events.stock[i]);
}
function useIngredients(g: Game, id: number, q: number) {
  needs(id, q).forEach((n, k) => {
    g.events.stock[k] -= n;
  });
}
export function craft(g: Game, pattern: string) {
  const id = recipes.findIndex((r) => r[0] === pattern);
  if (id < 0 || !sufficient(g, id, 1)) return false;
  useIngredients(g, id, 1);
  if (!g.events.learned.includes(id)) g.events.learned.push(id);
  if (id === 0) flag(g, "special");
  inc(g, "recipesMade");
  notify(
    g,
    t(g, "Fresh recipe", "Receta fresca"),
    t(g, recipes[id][1], recipes[id][2]),
  );
  return true;
}
export function deliver(g: Game, index: number, reroll = false) {
  const e = g.events,
    ticket = e.tickets[index];
  if (!g.owned[4] || !ticket || !Number.isInteger(index)) return false;
  const { recipe, quantity: q, route } = ticket;
  if (!reroll) {
    if (
      !e.learned.includes(recipe) ||
      !sufficient(g, recipe, q) ||
      !spend(g, orderCost(q))
    )
      return false;
    useIngredients(g, recipe, q);
    g.purchases++;
    inc(g, "ordersFilled");
    e.routeSteps[route]++;
    if (e.routeSteps[route] === 3) {
      e.routeSteps[route] = 0;
      e.postcards[route]++;
      inc(g, "routesCompleted");
      g.life.postcards = String(e.postcards.filter(Boolean).length);
      if (e.postcards.every((n) => n >= 2)) flag(g, "postmark");
      notify(
        g,
        t(g, "New postcard", "Postal nueva"),
        t(g, routes[route][0], routes[route][1]),
      );
    }
    payout(g, orderReward(g, q), t(g, "Delivery fee", "Pago por entrega"));
  }
  e.tickets[index] = makeTicket(g, ticket);
  return true;
}
function dateKey(now: number, week = false) {
  const d = new Date(now);
  if (week) d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const missions = {
  manualClicks: ["Manual taps", "Toques manuales"],
  sunDropsClicked: ["Sun drops", "Gotas solares"],
  ordersFilled: ["Orders delivered", "Pedidos entregados"],
  matureHarvests: ["Mature harvests", "Cosechas maduras"],
  casts: ["Spells cast", "Hechizos lanzados"],
} as const;
type Claim = keyof Events["claims"];
export function updateMissions(g: Game) {
  const e = g.events;
  for (const slot of ["daily", "weekly"] as const) {
    const weekly = slot === "weekly",
      key = dateKey(g.now, weekly);
    if (key <= e[slot].key) continue;
    const choices: [keyof typeof missions, number][] = [["manualClicks", 25]];
    if (!g.quiet && g.owned[0]) choices.push(["sunDropsClicked", 2]);
    if (g.owned[4]) choices.push(["ordersFilled", 2]);
    if (g.owned[2] && g.levels[2] && !g.fresh)
      choices.push(["matureHarvests", 2]);
    if (g.owned[7] && g.levels[7] && !g.fresh) choices.push(["casts", 3]);
    const n = Number(key.replaceAll("-", "")) + (weekly ? 37 : 0),
      [metric, goal] = choices[n % choices.length];
    e[slot] = {
      key,
      metric,
      base: g.life[metric] || "0",
      goal: goal * (weekly ? 5 : 1),
    };
  }
}
export function mergeClaims(g: Game, other: Game) {
  for (const key of ["daily", "weekly", "present"] as const)
    if (other.events.claims[key] > g.events.claims[key])
      g.events.claims[key] = other.events.claims[key];
}
export function missionProgress(g: Game, m: Mission) {
  return Decimal.max(
    0,
    new Decimal(g.life[m.metric] || 0).minus(m.base),
  ).toNumber();
}
export function taskReward(g: Game, slot: Claim) {
  return Decimal.max(1, g.raw)
    .mul(slot === "weekly" ? 900 : slot === "daily" ? 120 : 30)
    .floor();
}
export function claimTask(g: Game, slot: Claim) {
  if (!["daily", "weekly", "present"].includes(slot) || g.fresh) return false;
  updateMissions(g);
  const e = g.events,
    key = dateKey(g.now, slot === "weekly");
  if (e.claims[slot] >= key) return false;
  if (slot !== "present") {
    if (e[slot].key !== key || missionProgress(g, e[slot]) < e[slot].goal)
      return false;
    inc(g, slot + "Completed");
  }
  e.claims[slot] = key;
  // Presents are outside help: first-run speed objectives must not use them.
  g.clean = false;
  payout(g, taskReward(g, slot), t(g, "Parcel claimed", "Paquete recibido"));
  return true;
}
export function eventBoundary(g: Game, blocked = false) {
  const e = g.events;
  return Math.min(
    blocked ? Infinity : e.newsIn,
    g.quiet ? Infinity : e.sunIn || 60000,
    g.season && !g.quiet ? e.seasonIn : Infinity,
    e.seasonEnd > g.now ? e.seasonEnd - g.now : Infinity,
    e.truceEnd > g.now ? e.truceEnd - g.now : Infinity,
    !g.quiet && sourStage(g) && !atPeace(g) && e.puffs.length < 10
      ? e.puffIn
      : Infinity,
    ...(blocked ? [] : e.drops.map((d) => d.left)),
  );
}
function nextSun(g: Game) {
  return Math.round(
    (60000 + 90000 * random(g, "sunInterval")) /
      (eventMods(g).drop * activityMods(g).drop),
  );
}
export function tickEvents(
  g: Game,
  ms: number,
  offline: boolean,
  blocked: boolean,
) {
  const e = g.events;
  syncSeason(g);
  updateMissions(g);
  if (offline) {
    e.drops = e.drops.filter((d) => (d.left -= ms) > 0);
    if (e.fortune && ms >= e.newsIn) e.fortune = false;
    return;
  }
  if (g.owned[4]) {
    while (e.tickets.length < 3) e.tickets.push(makeTicket(g));
    productionPeriods(g).forEach((period, i) => {
      e.carries[i] += ms / period;
      const quantity = Math.floor(e.carries[i]);
      e.stock[i] = Math.min(999999, e.stock[i] + quantity);
      e.carries[i] -= quantity;
    });
  }
  if (!blocked) {
    e.drops = e.drops.filter((d) => (d.left -= ms) > 0);
    for (const key of Object.keys(e.stormHits))
      if (!e.drops.some((d) => d.group === Number(key)))
        delete e.stormHits[key];
    if ((e.newsIn -= ms) <= 0) cycleNews(g, false);
  }
  if (g.quiet) return;
  const stage = sourStage(g);
  if (stage && !atPeace(g) && e.puffs.length < 10 && (e.puffIn -= ms) <= 0) {
    growPuff(g);
    e.puffIn = 45000 / stage;
  }
  if (!e.sunIn) e.sunIn = nextSun(g);
  if ((e.sunIn -= ms) <= 0) {
    if (stage && !atPeace(g) && random(g, "sourRoll") < stage * 0.15)
      addDrop(g, "sour", 12000);
    else spawnSun(g);
    e.sunIn = nextSun(g);
  }
  if (g.season && (e.seasonIn -= ms) <= 0) {
    addDrop(g, "festival", 18000);
    e.seasonIn = 75000 + Math.round(30000 * random(g, "festivalClock"));
  }
}

export function validateEvents(e: Events): boolean {
  try {
    const whole = (x: number, max = Number.MAX_SAFE_INTEGER) =>
      Number.isSafeInteger(x) && x >= 0 && x <= max;
    const lists = (a: number[], max: number) =>
      Array.isArray(a) &&
      a.length <= max + 1 &&
      a.every((x) => whole(x, max)) &&
      new Set(a).size === a.length;
    const decimal = (v: string) =>
      typeof v === "string" &&
      v.length <= 180 &&
      /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v) &&
      new Decimal(v).e <= 2000;
    const date = (v: string) =>
      typeof v === "string" && (!v || /^\d{4}-\d{2}-\d{2}$/.test(v));
    return (
      !!e &&
      Object.entries(initialEvents()).every(([key, value]) => {
        const item = e[key as keyof Events];
        if (typeof item !== typeof value) return false;
        if (typeof item === "number")
          return (
            Number.isFinite(item) &&
            item >= 0 &&
            item <= Number.MAX_SAFE_INTEGER
          );
        if (Array.isArray(value)) return Array.isArray(item);
        return true;
      }) &&
      whole(e.seq) &&
      whole(e.rank, 10) &&
      whole(e.news, 9) &&
      whole(e.sleigh, 10) &&
      e.newsIn > 0 &&
      e.seasonIn > 0 &&
      e.puffIn > 0 &&
      e.sunIn <= 1e7 &&
      e.seasonIn <= 1e7 &&
      e.newsIn <= 1e7 &&
      e.puffIn <= 1e7 &&
      e.activation.length < 60 &&
      (!e.manualSeason || seasonId(e.manualSeason) >= 0) &&
      lists(e.collection, 9) &&
      lists(e.treats, 4) &&
      lists(e.learned, recipes.length - 1) &&
      lists(e.auras, 3) &&
      e.auras.length <= (e.rank === 10 ? 2 : 1) &&
      e.auras.every((n) => n < e.rank) &&
      e.drops.length <= 12 &&
      e.drops.every(
        (d) =>
          whole(d.id, e.seq) &&
          ["sun", "sour", "festival", "link", "storm"].includes(d.kind) &&
          Number.isFinite(d.left) &&
          d.left > 0 &&
          d.left < 1e6 &&
          whole(d.group, e.seq) &&
          whole(d.index, 10),
      ) &&
      e.puffs.length <= 10 &&
      e.puffs.every(
        (p) =>
          whole(p.id, e.seq) &&
          typeof p.pearl === "boolean" &&
          whole(p.hp, 3) &&
          p.hp > 0 &&
          decimal(p.stored),
      ) &&
      new Set([...e.drops, ...e.puffs].map((d) => d.id)).size ===
        e.drops.length + e.puffs.length &&
      Object.entries(e.stormHits).every(
        ([k, n]) => /^\d+$/.test(k) && whole(n, 10),
      ) &&
      e.stock.length === 3 &&
      e.stock.every((x) => whole(x, 999999)) &&
      e.carries.length === 3 &&
      e.carries.every((x) => Number.isFinite(x) && x >= 0 && x < 1) &&
      e.routeSteps.length === routes.length &&
      e.routeSteps.every((x) => whole(x, 2)) &&
      e.postcards.length === routes.length &&
      e.postcards.every((x) => whole(x)) &&
      e.tickets.length <= 3 &&
      e.tickets.every(
        (x) =>
          whole(x.quantity, 3) &&
          x.quantity > 0 &&
          whole(x.recipe, recipes.length - 1) &&
          whole(x.route, routes.length - 1),
      ) &&
      [e.daily, e.weekly].every(
        (m) =>
          Object.hasOwn(missions, m.metric) &&
          date(m.key) &&
          decimal(m.base) &&
          whole(m.goal, 1000) &&
          (!m.key || m.goal > 0),
      ) &&
      date(e.claims.daily) &&
      date(e.claims.weekly) &&
      date(e.claims.present)
    );
  } catch {
    return false;
  }
}
