import Decimal from "decimal.js";
import allocation from "../upgrade-plan.json";
import objectives from "../achievement-spec.json";
import producers from "../producers.json";

// The supplied manifests own IDs and thresholds. Names, hints and effects are
// generated from bilingual design tables, not from translated internal keys.
const eventCopy: Record<string, [string, string, string]> = {
  burst: [
    "Atrapa el confeti",
    "Collect 8 pieces during one storm.",
    "Atrapa 8 piezas en una tormenta.",
  ],
  links: [
    "Cinco en fila",
    "Complete five links in one chain.",
    "Completa cinco eslabones de una cadena.",
  ],
  overlap: [
    "Doble glaseado",
    "Hold two different positive boosts at once.",
    "Combina dos mejoras temporales positivas.",
  ],
  empty: [
    "Justo a tiempo",
    "Catch a drop in its final second.",
    "Atrapa una gota en su último segundo.",
  ],
  sparse: [
    "Quince o menos",
    "Produce 1M with 15 manual taps or fewer.",
    "Produce 1 M con 15 toques manuales o menos.",
  ],
  nohand: [
    "Sin manos",
    "Produce 100k without manual taps.",
    "Produce 100 mil sin toques manuales.",
  ],
  bare: [
    "Sin aditivos",
    "Produce 1B without buying a perk.",
    "Produce mil millones sin comprar mejoras.",
  ],
  dash60: [
    "La primera hora",
    "Produce 1M in 60 minutes.",
    "Produce 1 M en 60 minutos.",
  ],
  dash30: [
    "Media hora punta",
    "Produce 1M in 30 minutes.",
    "Produce 1 M en 30 minutos.",
  ],
  dash15: [
    "Cuarto de hora",
    "Produce 1M in 15 minutes.",
    "Produce 1 M en 15 minutos.",
  ],
  solo: [
    "Monocultivo",
    "Produce 1M having acquired just one type of producer.",
    "Produce 1 M con un solo tipo de máquina adquirido.",
  ],
  nomagic: [
    "Sin chispas",
    "Produce 10M without casting any spells.",
    "Produce 10 M sin lanzar hechizos.",
  ],
  small: [
    "Cocina diminuta",
    "Produce 1M without ever owning more than 25 machines at once.",
    "Produce 1 M sin superar nunca 25 máquinas simultáneas.",
  ],
  same: [
    "Juego a juego",
    "Own exactly 10 each of the first five producers.",
    "Ten exactamente 10 de cada una de las cinco primeras máquinas.",
  ],
  stockpile: [
    "Fortuna intacta",
    "Hold 100k before your first purchase.",
    "Guarda 100 mil antes de la primera compra.",
  ],
  night: [
    "Turno silencioso",
    "Produce 1M without collecting a sun drop.",
    "Produce 1 M sin recoger gotas de sol.",
  ],
  rename: [
    "Nuevo letrero",
    "Confirm a new shop name.",
    "Confirma un nombre nuevo para la tienda.",
  ],
  alias: [
    "Una cara conocida",
    "Name the shop “Pixie's Pantry”.",
    "Llama a la tienda «Pixie's Pantry».",
  ],
  badge: [
    "Mira de cerca",
    "Activate this locked medal in Stats.",
    "Pulsa esta medalla bloqueada en Estadísticas.",
  ],
  speck: [
    "Grano de azúcar",
    "Find the tiny candy in Stats.",
    "Encuentra el dulce diminuto en Estadísticas.",
  ],
  resell: [
    "Me lo pensé mejor",
    "Sell a Taffy Puller.",
    "Vende una estiradora.",
  ],
  pair: [
    "Pareja de suerte",
    "Own exactly 777 Cursors and Taffy Pullers combined.",
    "Suma exactamente 777 cursores y estiradoras.",
  ],
  ticker: [
    "Noticias frescas",
    "Cycle the headline manually 20 times.",
    "Cambia el titular a mano 20 veces.",
  ],
  mute: [
    "Rincón tranquilo",
    "Hide a production strip’s animation.",
    "Oculta la animación de una máquina.",
  ],
  palette: [
    "Cambio de vestuario",
    "Change wallpaper.",
    "Cambia el papel de pared.",
  ],
  flavor: [
    "Nueva capa",
    "Change glaze flavor.",
    "Cambia el sabor del glaseado.",
  ],
  rapid: [
    "Batidor veloz",
    "Tap 10 times within one second or use accessible input.",
    "Toca 10 veces en un segundo o usa la opción accesible.",
  ],
  receipt: [
    "Número redondo",
    "Make a purchase leaving exactly 100 candies.",
    "Deja exactamente 100 dulces tras una compra.",
  ],
  snapshot: [
    "Receta de bolsillo",
    "Export a backup.",
    "Exporta una copia de seguridad.",
  ],
  portrait: [
    "Autorretrato",
    "Customize a miniature maker.",
    "Personaliza un mini confitero.",
  ],
  special: [
    "Receta oculta",
    "Combine berry, mint and citrus in that order.",
    "Combina baya, menta y cítrico en ese orden.",
  ],
  goldfan: [
    "Archivo solar",
    "Catch 27,777 sun drops.",
    "Atrapa 27 777 gotas de sol.",
  ],
  swarm: [
    "Cuatro soles",
    "Have four sun drops or storm pieces on screen together.",
    "Reúne cuatro gotas de sol o piezas de tormenta en pantalla.",
  ],
  ghost: [
    "Intacto",
    "Produce 1M without manual taps.",
    "Produce 1 M sin toques manuales.",
  ],
  fast: [
    "Carrera dulce",
    "Produce 1M in 10 minutes.",
    "Produce 1 M en 10 minutos.",
  ],
  blank: [
    "Manos desnudas",
    "Produce 1B with no perks purchased and at most 15 taps.",
    "Produce mil millones sin comprar mejoras y con 15 toques o menos.",
  ],
  rarePuff: [
    "Perla en la niebla",
    "Release a pearlescent puff.",
    "Libera una nube nacarada.",
  ],
  allPuffs: [
    "Cielo cubierto",
    "Fill all 10 puff slots before releasing any in one invasion.",
    "Llena los 10 espacios sin liberar nubes durante la invasión.",
  ],
  rainbow: [
    "Cinco colores",
    "Discover all five crystal variants.",
    "Descubre las cinco variantes de cristal.",
  ],
  egg: [
    "Vitrina de primavera",
    "Find all ten discoveries in a single Bloom Hunt.",
    "Completa los diez hallazgos en una sola cacería de primavera.",
  ],
  trade: [
    "Parqué bursátil",
    "Earn 1M net market units in one run, excluding principal and loans.",
    "Gana 1 M neto en el mercado en una tanda, sin capital ni préstamos.",
  ],
  perfect: [
    "Pulso firme",
    "Cast 25 successful spells in a row.",
    "Encadena 25 hechizos exitosos.",
  ],
  crown: [
    "Conjunto completo",
    "Equip an aura, a trio and all 20 apprentices simultaneously.",
    "Combina un aura, un trío y los 20 aprendices.",
  ],
  long: [
    "Centésimo telón",
    "Complete 100 resets earning stars.",
    "Reinicia con estrellas 100 veces.",
  ],
  secretName: [
    "Tras el cierre",
    "Name the shop “Midnight Marzipan”.",
    "Llama a la tienda «Midnight Marzipan».",
  ],
  gardenReset: [
    "Biblioteca de semillas",
    "Trade the complete seed book twice.",
    "Canjea dos veces el libro de semillas completo.",
  ],
  helper: [
    "Orquesta diminuta",
    "Run all 20 producers together with all 20 apprentices.",
    "Activa las 20 máquinas con los 20 aprendices.",
  ],
  postmark: [
    "Remitente",
    "Finish all 12 routes at least twice each.",
    "Completa cada una de las 12 rutas al menos dos veces.",
  ],
};
const series: Record<string, [string, string, string, string]> = {
  own: ["Crew", "Equipo", "Units owned", "Unidades en propiedad"],
  output: ["Reserves", "Reservas", "Candies produced", "Dulces producidos"],
  mastery: [
    "Grandmaster",
    "Gran maestría",
    "Machine level",
    "Nivel de máquina",
  ],
  batch: [
    "Baker’s Almanac",
    "Almanaque del pastelero",
    "Candies produced",
    "Dulces producidos",
  ],
  rate: [
    "Rolling Thunder",
    "Trueno rodante",
    "Peak raw candies per second",
    "Máximo base de dulces por segundo",
  ],
  handmade: [
    "Made with Love",
    "Hecho con amor",
    "Handmade candies",
    "Dulces artesanales",
  ],
  taps: [
    "Whisk Marks",
    "Huellas del batidor",
    "Manual taps",
    "Toques manuales",
  ],
  inventory: [
    "Factory Floor",
    "Planta industrial",
    "Total machines owned",
    "Total de máquinas",
  ],
  collection: [
    "Recipe Chest",
    "Cofre de recetas",
    "Different perks purchased",
    "Mejoras distintas compradas",
  ],
  career: [
    "The Long Batch",
    "La tanda eterna",
    "Candies produced",
    "Dulces producidos",
  ],
  garden: [
    "Botanical Atlas",
    "Atlas botánico",
    "Seeds discovered",
    "Semillas descubiertas",
  ],
  "garden-harvest": [
    "Green Fingers",
    "Manos verdes",
    "Mature crops harvested",
    "Cosechas maduras",
  ],
  "garden-cross": ["Petal Alchemy", "Alquimia floral", "Crossbreeds", "Cruces"],
  market: [
    "Bullish Bears",
    "Osos alcistas",
    "Profitable sales",
    "Ventas rentables",
  ],
  "market-profit": [
    "Margin Call",
    "Buen margen",
    "Peak net trading profit in units",
    "Beneficio neto máximo en unidades",
  ],
  "market-office": [
    "Corner Office",
    "Despacho con vistas",
    "Office tier",
    "Nivel de oficina",
  ],
  aromas: [
    "Nose for Notes",
    "Olfato fino",
    "Different scents equipped",
    "Aromas diferentes usados",
  ],
  blends: [
    "Three Part Harmony",
    "Armonía a tres voces",
    "Different trios equipped",
    "Tríos diferentes usados",
  ],
  incense: [
    "Lingering Perfume",
    "Perfume duradero",
    "Active minutes with a trio",
    "Minutos activos con un trío",
  ],
  lab: ["Fizzy Logic", "Lógica espumosa", "Spells cast", "Hechizos lanzados"],
  "lab-success": [
    "Wand Works",
    "Magia eficaz",
    "Successful spells",
    "Hechizos exitosos",
  ],
  "lab-fail": [
    "Scorched Apron",
    "Delantal quemado",
    "Spell backfires",
    "Hechizos fallidos",
  ],
  gold: [
    "Daylight Savings",
    "Ahorro solar",
    "Sun drops collected",
    "Gotas de sol recogidas",
  ],
  sour: ["Cloud Buster", "Rompenubes", "Puffs released", "Nubes liberadas"],
  storm: [
    "Thunderhead",
    "Nube de tormenta",
    "Sour drops collected",
    "Gotas ácidas recogidas",
  ],
  dragon: [
    "Sugar Scales",
    "Escamas de azúcar",
    "Highest dragon rank",
    "Rango máximo del dragón",
  ],
  "dragon-pet": [
    "Snack Attack",
    "Merienda",
    "Different treats found",
    "Premios distintos encontrados",
  ],
  crystals: [
    "Rock Candy",
    "Azúcar cande",
    "Crystals harvested",
    "Cristales cosechados",
  ],
  restart: ["Encore", "Bis", "Star-earning resets", "Reinicios con estrellas"],
  stars: [
    "Constellation",
    "Constelación",
    "Prestige earned",
    "Prestigio obtenido",
  ],
  glaze: [
    "Color Wheel",
    "Círculo cromático",
    "Different glaze flavors worn",
    "Sabores de glaseado usados",
  ],
  orders: [
    "Service Bell",
    "Timbre de servicio",
    "Orders fulfilled",
    "Pedidos completados",
  ],
  daily: [
    "Rise and Shine",
    "Madrugador",
    "Daily tasks completed",
    "Tareas diarias completadas",
  ],
  weekly: [
    "Sunday Best",
    "De domingo",
    "Weekly challenges completed",
    "Retos semanales completados",
  ],
  routes: [
    "Scenic Route",
    "Ruta panorámica",
    "Routes completed",
    "Rutas completadas",
  ],
  postcards: [
    "Air Mail",
    "Correo aéreo",
    "Postcards discovered",
    "Postales descubiertas",
  ],
  craft: [
    "Test Kitchen",
    "Cocina de pruebas",
    "Recipes crafted",
    "Recetas elaboradas",
  ],
};
import { flag, notify, t } from "./state";
import type { Game } from "./state";

export const producerEs = [
  "Cursor",
  "Estiradora",
  "Terraza de bayas",
  "Cantera dulce",
  "Prensa de cintas",
  "Bolsa de praliné",
  "Mostrador de aromas",
  "Laboratorio de burbujas",
  "Ferri del cacao",
  "Fundición de caramelo",
  "Elevador de turrón",
  "Reloj helado",
  "Dinamo de trufa",
  "Caldera prisma",
  "Pozo de deseos",
  "Telar espiral",
  "Motor de recetas",
  "Despensa nubosa",
  "Cocina de sueños",
  "Taller del bis",
];
const seasons = ["snow", "heart", "bloom", "masque", "lantern"];
const celebrations = [
  "Snow Kitchen",
  "Heart Atelier",
  "Bloom Hunt",
  "Masked Market",
  "Lantern Night",
];
const fiestas = [
  "Cocina nevada",
  "Taller del corazón",
  "Caza de flores",
  "Mercado de máscaras",
  "Noche de faroles",
];
seasons.forEach((id, i) => {
  series[id] = [
    celebrations[i] + " Parade",
    "Desfile de " + fiestas[i],
    celebrations[i] + " drops",
    "Gotas de " + fiestas[i],
  ];
  series[id + "-set"] = [
    celebrations[i] + " Cabinet",
    "Vitrina de " + fiestas[i],
    celebrations[i] + " different perks",
    "Mejoras distintas de " + fiestas[i],
  ];
});

const rank =
  "Sugar|Syrup|Honey|Toffee|Peppermint|Butterscotch|Nougat|Cherry|Praline|Truffle|Coconut|Maple|Pistachio|Cinnamon|Caramel|Chestnut|Marzipan|Fondant|Mint|Cocoa|Jasmine|Ginger|Lemon|Currant|Meringue|Vanilla|Fig|Almond|Apricot|Moonberry".split(
    "|",
  );
const rango =
  "Azúcar|Jarabe|Miel|Tofi|Menta piperita|Caramelo de mantequilla|Turrón|Cereza|Praliné|Trufa|Coco|Arce|Pistacho|Canela|Caramelo|Castaña|Mazapán|Fondant|Menta|Cacao|Jazmín|Jengibre|Limón|Grosella|Merengue|Vainilla|Higo|Almendra|Albaricoque|Baya lunar".split(
    "|",
  );
const awardFamilies = [...new Set(objectives.map((o) => o.group))];
export const awards = objectives.map((o) => {
  const index = producers.findIndex((p) => o.metric.startsWith(p.id + "."));
  const tier =
    o.scope === "event"
      ? objectives.filter((item) => item.group === o.group).indexOf(o) + 1
      : o.group === "mastery"
        ? 1
        : Number(o.id.split(".").at(-1)) || 1;
  const icon = awardFamilies.indexOf(o.group);
  const key = o.metric.slice(5);
  let name: string, es: string, description: string, descriptionEs: string;
  if (o.metric.startsWith("flag.")) {
    name = o.title!;
    [es, description, descriptionEs] = eventCopy[key];
    if (o.group === "challenge" || ["ghost", "fast", "blank"].includes(key)) {
      description = "Clean batch: " + description;
      descriptionEs = "Tanda limpia: " + descriptionEs;
    }
  } else {
    const [label, etiqueta, unit, unidad] = series[o.group];
    const enPrefix = index < 0 ? "" : producers[index].name + " · ";
    const esPrefix = index < 0 ? "" : producerEs[index] + " · ";
    name = o.title ?? enPrefix + label + " — " + rank[tier - 1];
    es = o.title
      ? o.group === "own"
        ? "Primera mano"
        : "¡Dulce comienzo!"
      : esPrefix + etiqueta + " — " + rango[tier - 1];
    const n = new Decimal(o.atLeast).toString();
    description =
      enPrefix +
      unit +
      " ≥ " +
      n +
      (o.scope === "run" ? " this batch." : " lifetime.");
    descriptionEs =
      esPrefix +
      unidad +
      " ≥ " +
      n +
      (o.scope === "run" ? " en esta tanda." : " en total.");
    if (o.title === "Sweet Start!") {
      description = "You made your first candy.";
      descriptionEs = "Has hecho tu primer dulce.";
    }
  }
  return { ...o, name, es, description, descriptionEs, tier, icon, index };
});
export type Award = (typeof awards)[number];

const shadowIds = new Set(
  awards.filter((a) => a.kind === "shadow").map((a) => a.id),
);
export function glaze(g: Game) {
  return Object.keys(g.awards).reduce(
    (sum, id) => sum + (shadowIds.has(id) ? 0 : 4),
    0,
  );
}

export function metric(g: Game, a: Award): string {
  if (a.scope === "event") return g.flags[a.metric.slice(5)] ? "1" : "0";
  if (a.group === "own") return String(g.owned[a.index]);
  if (a.group === "mastery") return String(g.levels[a.index]);
  if (a.metric === "totalOwned")
    return String(g.owned.reduce((s, n) => s + n, 0));
  if (a.metric === "uniqueUpgrades") return String(g.ever.length);
  if (a.metric === "distinctGlazeFlavorsEquipped")
    return g.life[a.metric] ?? String(g.flavors.length);
  if (a.metric === "seedsKnown")
    return g.life[a.metric] ?? String(g.activities.garden.known.length);
  if (a.group.endsWith("-set"))
    return String(
      g.ever.filter((id) =>
        id.startsWith("perk.festival." + a.group.slice(0, -4) + "."),
      ).length,
    );
  return (a.scope === "run" ? g.run : g.life)[a.metric] ?? "0";
}

function inferFlags(g: Game) {
  const million = new Decimal(g.run.produced ?? 0).gte(1e6);
  const taps = Number(g.run.manualClicks ?? 0);
  if (g.clean) {
    if (million) {
      if (taps <= 15) flag(g, "sparse");
      if (!taps) flag(g, "ghost");
      for (const n of [60, 30, 15, 10]) {
        if (g.now >= g.start && g.now - g.start <= n * 60000)
          flag(g, n === 10 ? "fast" : "dash" + n);
      }
      if (g.used.length === 1) flag(g, "solo");
      if (g.maxOwned <= 25) flag(g, "small");
      if (!Number(g.run.sunDropsClicked)) flag(g, "night");
    }
    if (!taps && new Decimal(g.run.produced ?? 0).gte(1e5)) flag(g, "nohand");
    if (!g.bought.length && new Decimal(g.run.produced ?? 0).gte(1e9)) {
      flag(g, "bare");
      if (taps <= 15) flag(g, "blank");
    }
    if (!Number(g.run.casts) && new Decimal(g.run.produced ?? 0).gte(1e7))
      flag(g, "nomagic");
    if (g.owned.slice(0, 5).every((q) => q === 10)) flag(g, "same");
    if (!g.purchases && new Decimal(g.bank).gte(1e5)) flag(g, "stockpile");
  }
  if (g.owned[0] + g.owned[1] === 777) flag(g, "pair");
  if (Number(g.life.sunDropsClicked) >= 27777) flag(g, "goldfan");
  if (Number(g.life.prestigeResets) >= 100) flag(g, "long");
  if (g.perks.filter((id) => id.startsWith("perk.apprentice.")).length === 20) {
    if (g.owned.every((q) => q > 0)) flag(g, "helper");
    if (
      g.events.auras.length &&
      g.activities.aroma.slots.every((x) => x >= 0) &&
      g.levels[6] &&
      g.owned[6]
    )
      flag(g, "crown");
  }
}

// Parallel chains let one comparison stop a whole series of later thresholds.
// The cursor into a chain is derived, never serialized into the save.
const chains = new Map<string, Award[]>();
for (const a of awards) {
  const id = a.scope + ":" + a.metric;
  if (!chains.has(id)) chains.set(id, []);
  chains.get(id)!.push(a);
}
export function evaluate(g: Game) {
  inferFlags(g);
  for (const chain of chains.values()) {
    let score: Decimal | undefined;
    for (const a of chain) {
      if (Object.hasOwn(g.awards, a.id)) continue;
      const raw = metric(g, a);
      if (raw === "0" || !(score ??= new Decimal(raw)).gte(a.atLeast)) break;
      g.awards[a.id] = g.now;
      notify(g, t(g, a.name, a.es), t(g, a.description, a.descriptionEs));
    }
  }
}

const machines = [
  1, 5, 10, 20, 30, 45, 60, 80, 100, 125, 150, 180, 220, 270, 330, 400,
];
const bundle = [10, 25, 50, 100];
const machinery =
  "Twin Twist|Satin Bearings|Silver Scoop|Sugar Piston|Copper Coil|Cherry Flywheel|Molten Core|Amber Nozzle|Gilded Belt|Prism Motor|Diamond Sieve|Opal Gearbox|Ruby Conduit|Astral Chute|Lunar Drive|Stellar Press".split(
    "|",
  );
const piezas =
  "Doble giro|Cojinetes de satén|Cuchara de plata|Pistón dulce|Bobina de cobre|Volante cereza|Núcleo fundido|Boquilla ámbar|Cinta dorada|Motor prisma|Tamiz de diamante|Engranajes de ópalo|Conducto rubí|Canal astral|Motor lunar|Prensa estelar".split(
    "|",
  );
const sunEffects = [
  "+5% drop frequency.",
  "+10% boost duration.",
  "+15% gift payout.",
  "+1 second for chain links.",
  "−10% sour loss.",
];
const sol = [
  "+5 % frecuencia de gotas.",
  "+10 % duración de mejoras.",
  "+15 % pago de regalos.",
  "+1 segundo de cadena.",
  "−10 % pérdidas ácidas.",
];
const branches = [1, 13, 23, 28, 34, 42, 48, 56, 64, 71, 75];
const constellations = [
  "Aurora",
  "Night Shift",
  "Keepers",
  "Launch Pad",
  "Sun Dial",
  "Calendar",
  "Hatchery",
  "Greenhouse",
  "Wardrobe",
  "Stillness",
  "Caravan",
];
const constelaciones = [
  "Aurora",
  "Turno nocturno",
  "Custodios",
  "Lanzadera",
  "Reloj solar",
  "Calendario",
  "Criadero",
  "Invernadero",
  "Vestuario",
  "Silencio",
  "Caravana",
];
function skyDescription(n: number) {
  if (n <= 12)
    return [
      "Multiply all production by 1.10.",
      "Multiplica toda la producción por 1,10.",
    ];
  if (n <= 22)
    return [
      "Away: " +
        (n - 12) * 5 +
        "% for " +
        (n - 12) +
        " h, then " +
        (n - 12) / 2 +
        "%, up to " +
        (n - 6) +
        " days.",
      "Ausencia: " +
        (n - 12) * 5 +
        " % durante " +
        (n - 12) +
        " h, luego " +
        (n - 12) / 2 +
        " %, máximo " +
        (n - 6) +
        " días.",
    ];
  if (n <= 27)
    return [
      "Keep one more chosen perk across resets.",
      "Conserva otra mejora al reiniciar.",
    ];
  if (n <= 33)
    return [
      "Start new batches with one free " + producers[n - 28].name + ".",
      "Empieza cada tanda con una unidad gratis: " + producerEs[n - 28] + ".",
    ];
  if (n === 34)
    return [
      "Unlock rare fortune headlines.",
      "Desbloquea titulares de fortuna.",
    ];
  if (n <= 41) return ["+5% drop frequency.", "+5 % frecuencia de gotas."];
  if (n === 42)
    return [
      "Select any festival for 24 hours.",
      "Elige cualquier festival por 24 horas.",
    ];
  if (n <= 47)
    return [
      celebrations[n - 43] + ": +20% rewards.",
      fiestas[n - 43] + ": +20 % premios.",
    ];
  if (n === 48)
    return [
      "Unlock a sugar dragon egg.",
      "Desbloquea un huevo de dragón dulce.",
    ];
  if (n <= 55)
    return ["+10% dragon aura strength.", "+10 % fuerza del aura de dragón."];
  if (n <= 63)
    return [
      "+3% crop growth, crystal growth and magic regeneration.",
      "+3 % crecimiento de plantas y cristales, y regeneración de magia.",
    ];
  if (n <= 70)
    return [
      "Unlock candy skin " + (n - 63) + " in Options.",
      "Desbloquea la apariencia de dulce " + (n - 63) + " en Opciones.",
    ];
  if (n === 71)
    return [
      "Unlock quiet mode: +25% production, no random spawns.",
      "Modo tranquilo: +25 % producción sin apariciones aleatorias.",
    ];
  if (n === 72)
    return [
      "Quiet mode grants 50% instead of 25%.",
      "El modo tranquilo da un 50 % en vez del 25 %.",
    ];
  if (n === 73)
    return [
      "Unlock a fragile shield: +40% production until broken.",
      "Escudo frágil: +40 % producción hasta que se rompa.",
    ];
  if (n === 74)
    return [
      "Shield grants 80% instead of 40%.",
      "El escudo da un 80 % en vez del 40 %.",
    ];
  return ["+25% route rewards.", "+25 % premios de rutas."];
}
const perkFamilies = [...new Set(allocation.map((p) => p.family))];
const perkId = (tier: number, family = "sky") =>
  "perk." + family + "." + String(tier).padStart(2, "0");
export const perks = allocation.map((p) => {
  const n = p.tier,
    j = n - 1,
    f = p.family;
  const index =
    f === "fortune" ? j : producers.findIndex((x) => x.id === p.subject);
  const machine = producers[index];
  const en = machine?.name ?? "",
    sp = producerEs[index] ?? "";
  const offset = (index + (n === 1 ? 3 : 7)) % 20;
  let name = "",
    es = "",
    requires = "",
    hintEs = "",
    description = "",
    descriptionEs = "",
    parent = "",
    price = "",
    threshold = 0,
    value = 0;
  const currency = p.permanent ? "stars" : "candies";
  const icon = perkFamilies.indexOf(f);
  if (index >= 0 && f !== "fortune") {
    if (f === "machine") {
      threshold = machines[j];
      value = 2;
      name = !index && !j ? "Twin Twist" : en + " · " + machinery[j];
      es = !index && !j ? "Doble giro" : sp + " · " + piezas[j];
      description =
        "Double " +
        en +
        " production." +
        (!index && !j ? " Double manual base yield too." : "");
      descriptionEs =
        "Duplica la producción de " +
        sp +
        "." +
        (!index && !j ? " Duplica también la base manual." : "");
    } else if (f === "batching") {
      threshold = bundle[j];
      value = 0.1;
      name =
        en +
        " · " +
        ["Tenfold Trays", "Quarter Crates", "Half Racks", "Century Cases"][j];
      es =
        sp +
        " · " +
        ["Diez bandejas", "Cuarto de caja", "Medio estante", "Caja centenaria"][
          j
        ];
      description = en + ": +10% per " + threshold + " owned, max +100%.";
      descriptionEs =
        sp + ": +10 % por cada " + threshold + " unidades, máximo +100 %.";
    } else if (f === "partner") {
      threshold = 10 * n;
      value = 0.005;
      name = en + " × " + producers[offset].name;
      es = sp + " × " + producerEs[offset];
      description =
        en + ": +0.5% per " + producers[offset].name + ", max +50%.";
      descriptionEs =
        sp + ": +0,5 % por " + producerEs[offset] + ", máximo +50 %.";
    } else {
      threshold = 25;
      value = 0.03;
      name = en + " · Apprentice " + rank[index];
      es = sp + " · Aprendiz " + rango[index];
      description = en + ": +3% per distinct producer type owned.";
      descriptionEs = sp + ": +3 % por tipo de máquina en propiedad.";
    }
    requires =
      "Own " +
      threshold +
      " × " +
      en +
      (f === "partner" ? " and a " + producers[offset].name : "");
    hintEs =
      "Ten " +
      threshold +
      " × " +
      sp +
      (f === "partner" ? " y una unidad de " + producerEs[offset] : "");
    // Price at the threshold, with roughly ten marginal units of capital
    // or a short payback window, whichever better fits this machine.
    price =
      p.id === "perk.machine.p01.01"
        ? "100"
        : Decimal.max(
            new Decimal(machine.basePrice)
              .times(Decimal.pow("1.15", threshold))
              .mul(f === "machine" ? 6 : 3),
            new Decimal(machine.baseRate).times(threshold).mul(100),
          )
            .ceil()
            .toString();
  } else
    switch (f) {
      case "tap": {
        name =
          j < 2
            ? ["Blueberry Gloves", "Raspberry Mitts"][j]
            : rank[j] +
              (n <= 8 ? " Fingertips" : n <= 16 ? " Knuckles" : " Pulse");
        es =
          j < 2
            ? ["Guantes de arándano", "Manoplas de frambuesa"][j]
            : (n <= 8 ? "Dedos de " : n <= 16 ? "Nudillos de " : "Pulso de ") +
              rango[j];
        value = n <= 8 ? 3 ** j : n <= 16 ? 2 : 0.025;
        description =
          n <= 8
            ? "+" + value + " manual base yield."
            : n <= 16
              ? "Double manual base yield."
              : "Add 2.5% of raw production per tap.";
        descriptionEs =
          n <= 8
            ? "+" + value + " base manual."
            : n <= 16
              ? "Duplica la base manual."
              : "Añade el 2,5 % de producción base por toque.";
        threshold = n < 3 ? 1 : Number("1e" + (n + 1));
        requires =
          n < 3 ? "Own a Cursor" : "Produce " + threshold + " this run";
        hintEs =
          n < 3 ? "Ten un cursor" : "Produce " + threshold + " en esta tanda";
        price =
          n < 3
            ? ["120", "300"][j]
            : Decimal.pow(10, n + 1)
                .div(2)
                .toString();
        break;
      }
      case "mix":
        name = rank[j] + " Melange";
        es = "Mezcla de " + rango[j];
        threshold = Number("1e" + (n + 2));
        value = 1.08;
        description = "+8% shop production.";
        descriptionEs = "+8 % producción de la tienda.";
        requires =
          "Produce " + threshold + " this run; collect " + n + " perks";
        hintEs =
          "Produce " + threshold + " en esta tanda; reúne " + n + " mejoras";
        price = Decimal.pow(10, n + 2)
          .div(4)
          .toString();
        break;
      case "cream":
        name = rank[j] + " Confectioner";
        es = "Maestro de " + rango[j];
        threshold = 52 + 104 * j;
        value = (350 + 13 * j) / 1000;
        requires = threshold + "% glaze";
        hintEs = threshold + " % de glaseado";
        description =
          "+" +
          (350 + 13 * j) / 10 +
          "% production per 100% glaze, including partial ranks.";
        descriptionEs =
          "+" +
          (350 + 13 * j) / 10 +
          " % producción por 100 % de glaseado, incluso parcial.";
        price = Decimal.pow(250, j).mul(9e6).toString();
        break;
      case "sun":
        name =
          rank[j] +
          " " +
          ["Sunrise", "Afterglow", "Bounty", "Chain", "Parasol"][j % 5];
        es =
          ["Alba", "Resplandor", "Tesoro", "Cadena", "Sombrilla"][j % 5] +
          " de " +
          rango[j];
        threshold = n;
        description = sunEffects[j % 5];
        descriptionEs = sol[j % 5];
        requires = "Collect " + n + " sun drops";
        hintEs = "Atrapa " + n + " gotas de sol";
        price = Decimal.pow(16, j).mul(1000).toString();
        break;
      case "study":
        name = rank[j] + " Thesis";
        es = "Tesis de " + rango[j];
        threshold = 1e7;
        value = 1.03;
        if (n > 1) parent = perkId(n - 1, "study");
        requires =
          n === 1
            ? "Produce 10M this run"
            : "Finish previous study (" + j + " min)";
        hintEs =
          n === 1
            ? "Produce 10 M en esta tanda"
            : "Termina el estudio anterior (" + j + " min)";
        description =
          "+3% production." +
          (n % 5 === 0
            ? " Start sour weather stage " + n / 5 + " (risky drops & puffs)."
            : "");
        descriptionEs =
          "+3 % producción." +
          (n % 5 === 0
            ? " Inicia etapa ácida " + n / 5 + " (gotas de riesgo y nubes)."
            : "");
        price = Decimal.pow(1000, j).mul(1e6).toString();
        break;
      case "festival": {
        const i = seasons.indexOf(p.subject);
        name = celebrations[i] + " · " + rank[j] + " Charm";
        es = fiestas[i] + " · Amuleto de " + rango[j];
        threshold = n;
        value = 1.05;
        requires =
          celebrations[i] + " active; collect " + n + " festival drops";
        hintEs = fiestas[i] + " activo; recoge " + n + " gotas del festival";
        description = "+5% year-round production this batch.";
        descriptionEs = "+5 % de producción todo el año en esta tanda.";
        price = Decimal.pow(30, j).mul(500).toString();
        break;
      }
      case "fortune":
        name = en + " · Lucky Star";
        es = sp + " · Buena estrella";
        threshold = n;
        value = 1.5;
        description = en + ": +50% production.";
        descriptionEs = sp + ": +50 % producción.";
        requires = "Read fortune headline " + n;
        hintEs = "Lee el titular de fortuna " + n;
        price = new Decimal(machine.basePrice).mul(100).ceil().toString();
        break;
      case "sky": {
        const branch = branches.findLastIndex((v) => n >= v),
          depth = n - branches[branch];
        name = constellations[branch] + " · " + rank[depth];
        es = constelaciones[branch] + " · " + rango[depth];
        if (depth) parent = perkId(n - 1);
        price = String(2 ** depth);
        value = n <= 12 ? 1.1 : 1;
        [description, descriptionEs] = skyDescription(n);
        requires = depth
          ? "Previous " + constellations[branch] + " star"
          : "Earn prestige";
        hintEs = depth
          ? "Estrella anterior: " + constelaciones[branch]
          : "Gana prestigio";
        break;
      }
      default:
        throw Error("Unknown perk family: " + f);
    }
  return {
    ...p,
    index,
    icon,
    name,
    es,
    description,
    descriptionEs,
    requires,
    hintEs,
    price,
    parent,
    threshold,
    value,
    currency,
    offset,
  };
});
export type Perk = (typeof perks)[number];
const lookup = new Map(perks.map((p) => [p.id, p]));

export function unlocked(g: Game, p: Perk): boolean {
  if (p.parent && !g.perks.includes(p.parent)) return false;
  switch (p.family) {
    case "sky":
      return !g.fresh && Number(g.life.prestigeTotal) > 0;
    case "machine":
    case "batching":
    case "apprentice":
      return g.owned[p.index] >= p.threshold;
    case "partner":
      return g.owned[p.index] >= p.threshold && g.owned[p.offset] > 0;
    case "tap":
      return p.tier <= 2
        ? g.owned[0] > 0
        : new Decimal(g.run.produced).gte(p.threshold);
    case "mix":
      return (
        (g.fresh ? g.bought : g.ever).length >= p.tier &&
        new Decimal(g.run.produced).gte(p.threshold)
      );
    case "cream":
      return !g.fresh && glaze(g) >= p.threshold;
    case "sun":
      return Number((g.fresh ? g.run : g.life).sunDropsClicked) >= p.threshold;
    case "study":
      return p.tier === 1
        ? new Decimal(g.run.produced).gte(p.threshold)
        : g.now >= g.researchEnd;
    case "festival":
      return (
        g.season === p.subject &&
        Number((g.fresh ? g.run : g.life)[p.subject + ".drops"]) >= p.threshold
      );
    case "fortune":
      return !g.fresh && g.fortunes >= p.tier;
    default:
      return false;
  }
}

export function perkMods(g: Game) {
  const local = producers.map(() => 1);
  let rate = 1,
    flat = 0,
    tap = 1,
    fraction = 0;
  const types = g.owned.filter((q) => q > 0).length,
    glazeRanks = glaze(g) / 100;
  for (const id of g.perks) {
    const p = lookup.get(id);
    if (!p) continue;
    const { family, index, value, tier } = p;
    switch (family) {
      case "machine":
      case "fortune":
        local[index] *= value;
        if (!index && family === "machine" && tier === 1) tap *= value;
        break;
      case "batching":
        local[index] *=
          1 + value * Math.min(10, Math.floor(g.owned[index] / p.threshold));
        break;
      case "partner":
        local[index] *= 1 + value * Math.min(100, g.owned[p.offset]);
        break;
      case "apprentice":
        local[index] *= 1 + types * value;
        break;
      case "cream":
        rate *= 1 + value * glazeRanks;
        break;
      case "tap":
        if (tier <= 8) flat += value;
        else if (tier <= 16) tap *= value;
        else fraction += value;
        break;
      case "mix":
      case "festival":
      case "study":
        rate *= value;
        break;
      case "sky":
        if (!g.fresh && tier <= 12) rate *= value;
        break;
    }
  }
  return { local, rate, flat, tap, fraction };
}

// Discovery actions live beside their predicates so mouse, touch, keyboard,
// and alternate accessible controls use the same validation.
export function inspectBadge(g: Game, id: string) {
  if (id !== "award.secrets.badge" || Object.hasOwn(g.awards, id)) return false;
  flag(g, "badge");
  return true;
}
export function findSpeck(g: Game) {
  flag(g, "speck");
}
export function hideStrip(g: Game, i: number) {
  if (!Number.isInteger(i) || i <= 0 || !g.owned[i]) return false;
  if (g.hidden.includes(i)) g.hidden = g.hidden.filter((x) => x !== i);
  else {
    g.hidden.push(i);
    flag(g, "mute");
  }
  return true;
}
export function setWall(g: Game, i: number) {
  if (!Number.isInteger(i) || i < 0 || i > 3 || i === g.settings.wall)
    return false;
  g.settings.wall = i;
  flag(g, "palette");
  return true;
}
export function setFlavor(g: Game, i: number) {
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i > Math.floor(glaze(g) / 100) ||
    i === g.settings.flavor
  )
    return false;
  g.settings.flavor = i;
  if (!g.flavors.includes(i)) g.flavors.push(i);
  g.life.distinctGlazeFlavorsEquipped = String(g.flavors.length);
  flag(g, "flavor");
  return true;
}
export function exported(g: Game) {
  g.lastBackup = g.now;
  g.reminded = g.now;
  flag(g, "snapshot");
}
export function styleMaker(g: Game, colors: number[]) {
  if (
    !g.owned[19] ||
    colors.length !== 3 ||
    !colors.every((n) => Number.isInteger(n) && n >= 0 && n < 6) ||
    colors.every((n, i) => n === g.portrait[i])
  )
    return false;
  g.portrait = [...colors];
  flag(g, "portrait");
  return true;
}
const lore = [
  [
    "A tiny hand folds a single grain of sugar at a time.",
    "Una manita pliega el azúcar grano a grano.",
  ],
  [
    "Two copper hooks stretch taffy into ribbons of satin.",
    "Dos ganchos de cobre estiran el caramelo hasta volverlo satén.",
  ],
  [
    "Sweet vines climb a staircase of strawberry beds.",
    "Enredaderas dulces trepan por escalones de fresas.",
  ],
  [
    "Sugar miners follow the veins of a candy mountain.",
    "Los mineros siguen las vetas de una montaña dulce.",
  ],
  [
    "Striped wrappers roll out with room for a delivery stamp.",
    "El papel a rayas reserva un rincón para el sello de envío.",
  ],
  [
    "A bell rings whenever a crate of pralines changes hands.",
    "Una campana suena cada vez que se vende una caja de praliné.",
  ],
  [
    "Glass vials capture the very first breath of spring.",
    "Frascos de cristal guardan el primer aliento de primavera.",
  ],
  [
    "A pinch of starlight makes the soda sparkle.",
    "Una pizca de luz de estrellas hace brillar la gaseosa.",
  ],
  [
    "Flat-bottomed boats cross the marshmallow strait at dawn.",
    "Barcos de fondo plano cruzan el estrecho de malvavisco al alba.",
  ],
  [
    "Molten caramel flows into molds cut from chilled marble.",
    "El caramelo fundido cae en moldes de mármol frío.",
  ],
  [
    "Every trip to the loft adds another airy layer.",
    "Cada viaje al desván añade una capa de aire.",
  ],
  [
    "The second hand turns cream into tiny frozen pearls.",
    "El segundero convierte la nata en perlas heladas.",
  ],
  [
    "A whirling core rolls neat truffles in cocoa dust.",
    "Un núcleo giratorio hace rodar trufas sobre cacao en polvo.",
  ],
  [
    "Sunlight splits into seven flavors over the hot syrup.",
    "La luz del sol se divide en siete sabores sobre el jarabe.",
  ],
  [
    "Drop in a wish and draw up a bucket of bonbons.",
    "Pide un deseo y saca un cubo de bombones.",
  ],
  [
    "Silk-thin sugar threads weave themselves into spirals.",
    "Hilos finísimos de azúcar tejen espirales.",
  ],
  [
    "A brass reader interprets recipes punched into wafer cards.",
    "Un lector de latón descifra recetas en tarjetas de oblea.",
  ],
  [
    "The top shelves hold tomorrow’s supply of spun sugar.",
    "Los estantes altos guardan el algodón de azúcar de mañana.",
  ],
  [
    "Night bakers turn half-remembered dreams into dessert.",
    "Los pasteleros nocturnos convierten sueños borrosos en postres.",
  ],
  [
    "A miniature confectioner repeats your sweetest performance.",
    "Un confitero diminuto repite tu actuación más dulce.",
  ],
];
export function machineStory(g: Game, i: number) {
  return t(g, lore[i][0], lore[i][1]);
}
