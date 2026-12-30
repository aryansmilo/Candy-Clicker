import { useState } from "react";
import D from "decimal.js";
import { type Game, type Props, t, producers, sky } from "./state";
import {
  type Award,
  awards,
  perks,
  metric,
  glaze,
  inspectBadge,
  findSpeck,
  setFlavor,
  unlocked,
  machineStory,
} from "./catalog";
import { Icon, candy } from "./art";
import { breakdown, morale } from "./engine";
import { seasonName } from "./events";
import { duration } from "./activities";
import { machine, num } from "./Store";
import { storage } from "./save";
import "./stats.css";

const flavors = [
  "Plain",
  "Cherry",
  "Pistachio",
  "Lavender",
  "Toffee",
  "Berry",
  "Peppermint",
  "Marzipan",
  "Maple",
  "Cocoa",
  "Orange",
  "Salted caramel",
  "Fig",
  "Rose",
  "Raspberry",
  "Grapefruit",
  "Vanilla",
  "Dewdrop",
  "Ginger",
  "Peach",
  "Pear",
  "Meringue",
  "Violet",
  "Praline",
  "Stardust",
];
const sabores = [
  "Natural",
  "Cereza",
  "Pistacho",
  "Lavanda",
  "Tofi",
  "Baya",
  "Menta",
  "Mazapán",
  "Arce",
  "Cacao",
  "Naranja",
  "Caramelo salado",
  "Higo",
  "Rosa",
  "Frambuesa",
  "Pomelo",
  "Vainilla",
  "Rocío",
  "Jengibre",
  "Melocotón",
  "Pera",
  "Merengue",
  "Violeta",
  "Praliné",
  "Polvo estelar",
];
const groups = [
  ["Core", "Básicas", "batch rate handmade taps inventory collection career"],
  ["Machines", "Máquinas", "own output mastery"],
  [
    "Activities",
    "Actividades",
    "garden garden-harvest garden-cross market market-office market-profit aromas blends incense lab lab-success lab-fail",
  ],
  [
    "Festivals",
    "Festivales",
    "snow snow-set heart heart-set bloom bloom-set masque masque-set lantern lantern-set",
  ],
  [
    "Workshop",
    "Taller",
    "gold gold-extra sour storm dragon dragon-pet crystals restart stars glaze",
  ],
  ["Challenges", "Desafíos", "challenge"],
  ["Discoveries", "Descubrimientos", "secrets"],
  [
    "Delivery & tasks",
    "Envíos y tareas",
    "orders daily weekly routes postcards craft",
  ],
  ["Shadow", "Sombra", "rare"],
];
const families = [
  ["Machines", "Máquinas", "machine"],
  ["Batching", "Lotes", "batching"],
  ["Partners", "Socios", "partner"],
  ["Apprentices", "Aprendices", "apprentice"],
  ["Handmade", "Artesanía", "tap"],
  ["Mixes", "Mezclas", "mix"],
  ["Companions", "Compañeros", "cream"],
  ["Sun drops", "Gotas solares", "sun"],
  ["Research", "Estudios", "study"],
  ["Festivals", "Festivales", "festival"],
  ["Fortune", "Fortuna", "fortune"],
  ["Sky", "Cielo", "sky"],
];
const xlate = (g: Game) => (en: string, es: string) => t(g, en, es);
function stamp(g: Game, time: number) {
  return new Date(time).toLocaleString(g.settings.lang, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
function Exact({ g, v }: { g: Game; v: D.Value }) {
  const value = new D(v);
  return <span title={value.toFixed()}>{num(g, value)}</span>;
}
const records = [
  ["produced", "Earned", "Ganados"],
  ["handmade", "Handmade", "Artesanales"],
  ["manualClicks", "Manual taps", "Toques manuales"],
  ["passive", "Passive output", "Producción pasiva"],
  ["special", "Special rewards", "Premios especiales"],
  ["sunDropsClicked", "Sun drops caught", "Gotas de sol"],
  ["sourDropsClicked", "Sour drops caught", "Gotas ácidas"],
  ["sourPuffsPopped", "Puffs released", "Nubes liberadas"],
  ["spent", "Spent", "Gastados"],
  ["refunded", "Refunded", "Reembolsados"],
  ["lost", "Lost", "Perdidos"],
  ["peakRawCps", "Peak raw rate", "Récord base/s"],
];
function Ledger({ g }: Props) {
  const l = xlate(g),
    b = breakdown(g);
  return (
    <>
      <div className="st-line">
        <strong>
          {l("Balance", "Saldo")}: <Exact g={g} v={g.bank} />
        </strong>
        <span>
          {l("Per tap", "Por toque")}: <Exact g={g} v={g.click} />
        </span>
        <span>
          {l("Per second", "Por segundo")}: <Exact g={g} v={g.effective} />
        </span>
      </div>
      <table>
        <thead>
          <tr>
            <th>{l("Ledger", "Libro mayor")}</th>
            <th>{l("This batch", "Esta tanda")}</th>
            <th>{l("Lifetime", "Histórico")}</th>
          </tr>
        </thead>
        <tbody>
          {records.map(([key, en, es]) => (
            <tr key={key}>
              <th scope="row">{l(en, es)}</th>
              <td>
                <Exact g={g} v={g.run[key] || 0} />
              </td>
              <td>
                <Exact g={g} v={g.life[key] || 0} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="st-line">
        <span>
          {l("Batch started", "Inicio")}: {stamp(g, g.start)}
        </span>
        <span>
          {l("Real elapsed", "Tiempo real")}: {duration(g.now - g.start)}
        </span>
        <span>
          {l("Active time", "Tiempo activo")}: {duration(g.active)}
        </span>
      </div>
      <details>
        <summary>
          {l("Rate breakdown", "Cálculo de producción")} · {num(g, b.raw)}/s →{" "}
          {num(g, b.effective)}/s
        </summary>
        <div className="game-description">
          {l(
            "Machine base × owned × local improvements × (1 + level / 100), summed before global bonuses.",
            "Base por máquina × unidades × mejoras locales × (1 + nivel / 100), sumado antes de bonos globales.",
          )}
        </div>
        <dl>
          {[
            [l("Perks, including glaze", "Mejoras y glaseado"), b.p.rate],
            [l("Prestige", "Prestigio"), b.prestige],
            [l("Garden and aromas", "Huerto y aromas"), b.a.rate],
            [l("Auras and postcards", "Auras y postales"), b.e.rate],
            [l("Playstyle", "Estilo de juego"), b.modes],
            [l("Morale", "Moral"), 1 + morale(g) / 100],
            [l("Total global", "Total global"), b.global],
            [l("Timed effects", "Efectos temporales"), b.temporary],
            [l("After puff escrow", "Tras retención de nubes"), 1 - b.e.drain],
          ].map(([label, v]) => (
            <div key={String(label)}>
              <dt>{String(label)}</dt>
              <dd>
                × <Exact g={g} v={v} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="game-description">
          {l(
            "Per tap before auras, aromas and timed effects",
            "Por toque antes de auras, aromas y efectos temporales",
          )}
          : {num(g, 1 + b.p.flat)} × {num(g, b.p.tap)} + {num(g, b.raw)} ×{" "}
          {num(g, b.p.fraction)}
        </div>
      </details>
      <details>
        <summary>{l("Exact amounts", "Cantidades exactas")}</summary>
        <dl>
          {[
            [l("Balance", "Saldo"), g.bank],
            [l("Manual", "Manual"), g.click],
            [l("Raw/s", "Base/s"), g.raw],
            [l("Effective/s", "Efectiva/s"), g.effective],
            ...records.map(([key, en, es]) => [
              l(en, es),
              [g.run[key] || "0", g.life[key] || "0"]
                .map((v) => new D(v).toFixed())
                .join(" / "),
            ]),
          ].map(([label, v]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{v.includes("/") ? v : new D(v).toFixed()}</dd>
            </div>
          ))}
        </dl>
      </details>
      <div className="game-description">
        {l("Prestige", "Prestigio")}: {num(g, g.life.prestigeTotal || 0)} ·{" "}
        {num(g, g.stars)} ★ · {num(g, g.activities.crystals)} ◆ ·{" "}
        {seasonName(g)}
      </div>
      <div className="game-description">
        {l("Active effects", "Efectos activos")}:{" "}
        {g.buffs.length
          ? g.buffs
              .map(
                (b) =>
                  b.name +
                  " ×" +
                  num(g, b.factor) +
                  " (" +
                  duration(b.end - g.now) +
                  ")",
              )
              .join(" · ")
          : l("None", "Ninguno")}
      </div>
    </>
  );
}

// A badge combines a family die, a group-specific enamel hue, and a rank
// ribbon. Ownership, output and mastery keep the same machine engraving.
const dies = [
  "M3 9H6V6H10V3H26V6H30V9H33V23H30V26H26V29H10V26H6V23H3Z",
  "M3 5H33V21H30V24H27V27H23V30H13V27H9V24H6V21H3Z",
  "M4 11H8V7H13V3H23V7H28V11H32V21H28V25H23V29H13V25H8V21H4Z",
  "M3 3H11V6H25V3H33V11H30V21H33V29H25V26H11V29H3V21H6V11H3Z",
];
function Medal({ a }: { a: Award }) {
  const hue = (a.icon * 137 + 310) % 360;
  return (
    <svg
      viewBox="0 0 36 36"
      width="36"
      height="36"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path
        d="M8 22H28V35L23 32L19 35V24H17V35L13 32L8 35Z"
        fill={`hsl(${a.tier * 47} 85% 58%)`}
        stroke="#1c091a"
      />
      <path
        d={dies[a.icon % dies.length]}
        fill={`hsl(${hue} 43% 28%)`}
        stroke={`hsl(${hue} 86% 75%)`}
        strokeWidth="2"
      />
      <g transform="translate(7,4)">
        <Icon i={a.index < 0 ? a.icon + 1 : a.index} size={22} />
      </g>
      <text
        x="33"
        y="32"
        textAnchor="end"
        fontSize="12"
        stroke="#1c091a"
        strokeWidth="3"
        paintOrder="stroke"
        fill="white"
      >
        {a.tier}
      </text>
    </svg>
  );
}
function Honor({
  g,
  act,
  a,
  hints = false,
}: {
  g: Game;
  act: Props["act"];
  a: Award;
  hints?: boolean;
}) {
  const l = xlate(g),
    owned = Object.hasOwn(g.awards, a.id);
  const secret = !owned && (a.kind === "shadow" || a.group === "secrets");
  const visible = !secret || hints;
  const title = visible
    ? l(a.name, a.es)
    : a.kind === "shadow"
      ? l("Unknown shadow", "Sombra desconocida")
      : l("Hidden discovery", "Descubrimiento oculto");
  const n = metric(g, a),
    relative = owned ? 1 : Math.min(1, new D(n).div(a.atLeast).toNumber());
  const emblem = <Medal a={a} />;
  return (
    <div className={"st-row" + (owned ? " st-awarded" : "")}>
      {a.id === "award.secrets.badge" && !owned ? (
        <button
          className="st-emblem"
          aria-label={l(
            "Inspect locked badge",
            "Inspeccionar medalla bloqueada",
          )}
          onClick={() => act(() => inspectBadge(g, a.id))}
        >
          {emblem}
        </button>
      ) : (
        <span className="st-emblem">{emblem}</span>
      )}
      <div>
        <div className="achievement-title">{title}</div>
        <small>
          {owned ? "✓ " + stamp(g, g.awards[a.id]) : l("Locked", "Bloqueado")}
        </small>
        <div>
          {visible
            ? l(a.description, a.descriptionEs)
            : l(
                "Reveal hints to learn more.",
                "Activa las pistas para saber más.",
              )}
        </div>
        {a.scope !== "event" && (
          <div className="st-meter">
            <progress aria-label={title} value={relative} max={1} />
            <span title={n + " / " + a.atLeast}>
              {num(g, n)} / {num(g, a.atLeast)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Collection({
  g,
  act,
  books,
}: {
  g: Game;
  act: Props["act"];
  books: boolean;
}) {
  const [query, search] = useState(""),
    [filter, status] = useState(""),
    [category, group] = useState(""),
    [page, go] = useState(0),
    [hints, reveal] = useState(false);
  const l = xlate(g),
    labels = books ? families : groups,
    needle = query.trim().toLowerCase();
  const seen = new Set(g.seen),
    ever = new Set(g.ever),
    active = new Set(g.perks);
  const byCategory = (key: string) =>
    !category || category.split(" ").includes(key);
  const matches = (title: string, detail: string) =>
    !needle || (title + " " + detail).toLowerCase().includes(needle);
  const rows = books
    ? perks.filter(
        (p) =>
          byCategory(p.family) &&
          matches(l(p.name, p.es), l(p.description, p.descriptionEs)) &&
          (!filter ||
            (filter === "yes"
              ? ever.has(p.id)
              : filter === "no"
                ? !ever.has(p.id)
                : filter === "active"
                  ? active.has(p.id)
                  : seen.has(p.id))),
      )
    : awards.filter((a) => {
        const got = Object.hasOwn(g.awards, a.id);
        const secret =
          !got && !hints && (a.group === "secrets" || a.kind === "shadow");
        return (
          byCategory(a.group) &&
          (!filter || got === (filter === "yes")) &&
          (secret
            ? !needle
            : matches(l(a.name, a.es), l(a.description, a.descriptionEs)))
        );
      });
  const size = 18,
    pages = Math.max(1, Math.ceil(rows.length / size)),
    current = Math.min(page, pages - 1);
  const pager = (
    <div className="st-pages">
      <button
        disabled={!current}
        onClick={() => go(current - 1)}
        aria-label={l("Previous page", "Página anterior")}
      >
        ‹
      </button>
      <span>
        {current + 1} / {pages} · {rows.length} {l("results", "resultados")}
      </span>
      <button
        aria-label={l("Next page", "Página siguiente")}
        disabled={current === pages - 1}
        onClick={() => go(current + 1)}
      >
        ›
      </button>
    </div>
  );
  return (
    <>
      {books && (
        <div className="game-description">
          {l("Discovered", "Descubiertas")}: {seen.size}/717 ·{" "}
          {l("Batch purchases", "Compras de la tanda")}: {g.bought.length}/717 ·{" "}
          {l("Active", "Activas")}: {active.size}/717 ·{" "}
          {l("Ever collected", "Históricas")}: {ever.size}/717
        </div>
      )}
      {books && g.fresh && (
        <div className="game-description">
          {l(
            "Fresh Batch: companion, fortune and Sky upgrades are suspended. Recipe and drop requirements use this batch only.",
            "Tanda limpia: se suspenden las mejoras de compañeros, fortuna y cielo. Las recetas y gotas solo cuentan para esta tanda.",
          )}
        </div>
      )}
      <div className="st-search">
        <input
          type="search"
          aria-label={
            books
              ? l("Search upgrades", "Buscar mejoras")
              : l("Search achievements", "Buscar logros")
          }
          placeholder={
            books
              ? l("Search upgrades", "Buscar mejoras")
              : l("Search achievements", "Buscar logros")
          }
          value={query}
          onChange={(e) => {
            search(e.target.value);
            go(0);
          }}
        />
        <select
          value={category}
          aria-label={l("Category", "Categoría")}
          onChange={(e) => {
            group(e.target.value);
            go(0);
          }}
        >
          <option value="">
            {l("All categories", "Todas las categorías")}
          </option>
          {labels.map(([en, es, key]) => (
            <option key={key} value={key}>
              {l(en, es)}
            </option>
          ))}
        </select>
        <select
          value={filter}
          aria-label={l("Status", "Estado")}
          onChange={(e) => {
            status(e.target.value);
            go(0);
          }}
        >
          <option value="">{l("All", "Todo")}</option>
          <option value="yes">
            {books
              ? l("Collected", "Obtenidas")
              : l("Unlocked", "Desbloqueados")}
          </option>
          <option value="no">
            {books
              ? l("Not collected", "Sin obtener")
              : l("Locked", "Bloqueados")}
          </option>
          {books && (
            <>
              <option value="active">{l("Active", "Activas")}</option>
              <option value="seen">{l("Discovered", "Descubiertas")}</option>
            </>
          )}
        </select>
        {!books && (
          <label>
            <input
              type="checkbox"
              checked={hints}
              onChange={(e) => {
                reveal(e.target.checked);
                go(0);
              }}
            />
            {l("Show hints", "Ver pistas")}
          </label>
        )}
      </div>
      {pager}
      {rows.slice(current * size, (current + 1) * size).map((row) => {
        if ("metric" in row)
          return <Honor key={row.id} g={g} act={act} a={row} hints={hints} />;
        const p = row,
          permanent = p.permanent && ever.has(p.id),
          on = active.has(p.id);
        const state = on
          ? l("Active", "Activa")
          : unlocked(g, p)
            ? new D(p.permanent ? g.stars : g.bank).gte(p.price)
              ? l("Affordable", "Asequible")
              : l("Unlocked", "Desbloqueada")
            : l("Locked", "Bloqueada");
        return (
          <div key={p.id} className={"st-row" + (on ? " st-awarded" : "")}>
            <span className="st-emblem">
              <Icon
                i={p.index < 0 ? p.icon : p.index}
                tier={p.tier}
                size={34}
              />
            </span>
            <div>
              <div className="upgrade-title">{l(p.name, p.es)}</div>
              <small>
                {state}
                {permanent
                  ? " · " + l("Permanent", "Permanente")
                  : g.pins.includes(p.id)
                    ? " · " + l("Pinned", "Fijada")
                    : ever.has(p.id)
                      ? " · " + l("Collected", "Obtenida")
                      : ""}
              </small>
              <div>{l(p.description, p.descriptionEs)}</div>
              <div>
                {l(p.requires, p.hintEs)} · <Exact g={g} v={p.price} />{" "}
                {p.permanent ? "★" : l("candies", "dulces")}
              </div>
            </div>
          </div>
        );
      })}
      {pages > 1 && pager}
    </>
  );
}

function Machines({ g, open }: Props) {
  const l = xlate(g),
    b = breakdown(g);
  return (
    <>
      <div className="game-description">
        {l("Machine types discovered", "Tipos descubiertos")}: {g.known.length}
        /20 · {l("Units", "Unidades")}: {g.owned.reduce((n, x) => n + x, 0)} ·{" "}
        {l("Peak", "Máximo")}: {g.maxOwned}
      </div>
      <div className="game-description">
        {l(
          "Each active apprentice adds 1% morale, up to 20%.",
          "Cada aprendiz activo añade un 1 % de moral, hasta un 20 %.",
        )}
      </div>
      <div className="st-meter">
        <progress
          aria-label={l("Morale", "Moral")}
          max={20}
          value={morale(g)}
        />
        +{morale(g)}%
      </div>
      {producers.map(
        (p, i) =>
          g.known.includes(i) && (
            <div className="st-row st-awarded" key={p.id}>
              <button
                className="st-emblem"
                aria-label={machine(g, i)}
                onClick={() => open("machine" + i)}
              >
                <Icon i={i} size={32} />
              </button>
              <div>
                <div className="building-title">
                  {machine(g, i)} × {g.owned[i]}
                </div>
                <small>
                  {l("Level", "Nivel")} {g.levels[i]} · {num(g, b.rates[i])}/s
                </small>
                <div>{machineStory(g, i)}</div>
                <div>
                  {l("Base", "Base")}: {num(g, p.baseRate)}/s ·{" "}
                  {l("Each", "Unidad")}: {num(g, b.units[i])}/s ·{" "}
                  {l("Lifetime", "Histórico")}:{" "}
                  <Exact g={g} v={g.life[p.id + ".produced"] || 0} />
                </div>
              </div>
            </div>
          ),
      )}
    </>
  );
}
function Records({ g, open }: Props) {
  const l = xlate(g);
  const list = [
    ["seedsKnown", "Seeds discovered", "Semillas descubiertas"],
    ["matureHarvests", "Mature plants harvested", "Cosechas maduras"],
    ["crossbreeds", "Crossbreeds", "Cruces"],
    ["profitableSales", "Profitable trades", "Ventas rentables"],
    ["bestNetProfitUnits", "Best net trading profit", "Mejor beneficio neto"],
    ["officeTier", "Top office tier", "Nivel máximo de oficina"],
    ["distinctAromasUsed", "Spirits used", "Aromas usados"],
    ["distinctTrios", "Distinct trios", "Tríos distintos"],
    ["activeMinutesWithTrio", "Active trio minutes", "Minutos con trío"],
    ["casts", "Spells cast", "Hechizos lanzados"],
    ["successes", "Successes", "Éxitos"],
    ["backfires", "Backfires", "Fallos"],
    ["crystalsHarvested", "Crystals harvested", "Cristales cosechados"],
    ["dragonPeakRank", "Best dragon rank", "Rango máximo de dragón"],
    ["dragonTreatsFound", "Treats found", "Premios encontrados"],
    ["ordersFilled", "Orders filled", "Pedidos completos"],
    ["recipesMade", "Recipes crafted", "Recetas elaboradas"],
    ["routesCompleted", "Routes completed", "Rutas completadas"],
    ["postcards", "Postcards", "Postales"],
    ["dailyCompleted", "Daily tasks", "Tareas diarias"],
    ["weeklyCompleted", "Weekly challenges", "Retos semanales"],
    ["prestigeResets", "Resets with stars", "Reinicios con estrellas"],
  ];
  return (
    <>
      <div className="game-description">
        {l("Open since", "Abierta desde")}: {stamp(g, g.born)} ·{" "}
        {l("Elapsed", "Tiempo real")}: {duration(g.now - g.born)}
      </div>
      <div className="game-description">
        {l("Themes", "Temas")}: 4 ·{" "}
        {l("Skins unlocked", "Apariencias disponibles")}: {1 + sky(g, 64, 70)}/8
        · {l("Glazes worn", "Glaseados usados")}: {g.flavors.length}/25
      </div>
      <dl>
        {list.map(([key, en, es]) => (
          <div key={key}>
            <dt>{l(en, es)}</dt>
            <dd>
              <Exact g={g} v={g.life[key] ?? (key === "seedsKnown" ? 1 : 0)} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="game-heading" role="heading" aria-level={3}>
        {l("Latest events", "Últimos sucesos")}
      </div>
      {[...g.notes]
        .slice(-6)
        .reverse()
        .map((n) => (
          <div className="game-description" key={n.id}>
            <strong>{n.title}</strong> · {n.body}{" "}
            <small>{stamp(g, n.time)}</small>
          </div>
        ))}
      <button onClick={() => open("history")}>
        {l("Full history", "Historial completo")}
      </button>
    </>
  );
}
function nextGoal(g: Game) {
  // Only compare the first outstanding tier of each metric. A seed is already
  // known on a new save, but the garden is not an actionable first goal.
  let best: Award | undefined,
    progress = -1;
  const seen = new Set<string>();
  for (const a of awards) {
    if (a.scope === "event" || Object.hasOwn(g.awards, a.id)) continue;
    const key = a.scope + ":" + a.metric;
    if (seen.has(key)) continue;
    seen.add(key);
    if (
      (a.group === "glaze" && glaze(g) < 100) ||
      (a.group === "garden" && (!g.levels[2] || !g.owned[2]))
    )
      continue;
    const score = new D(metric(g, a)).div(a.atLeast).toNumber();
    if (score > progress || (score === 0 && a.id === "award.batch.01")) {
      best = a;
      progress = score;
    }
  }
  return best;
}
export function Stats(props: Props) {
  const { g, act } = props,
    l = xlate(g);
  const [tab, set] = useState(0);
  const score = glaze(g),
    n = score / 4,
    ranks = Math.floor(score / 100);
  const pages = [
    l("Overview", "Resumen"),
    l("Achievements", "Logros"),
    l("Upgrades", "Mejoras"),
    l("Machines", "Máquinas"),
    l("Records", "Récords"),
  ];
  const next = tab === 0 ? nextGoal(g) : undefined;
  const saveStatus = storage.error
    ? l("Save unavailable", "Guardado no disponible")
    : !storage.writer
      ? l("Read only", "Solo lectura")
      : storage.saved
        ? l("Saved", "Guardado") + " " + stamp(g, storage.saved)
        : l("Not yet saved", "Aún sin guardar");
  return (
    <div className={"st-book" + (g.settings.frames ? " st-frames" : "")}>
      <div className="st-title">
        <div className="statistics-title">{g.name}</div>
        <button
          className="st-speck"
          aria-label={l("Tiny candy", "Dulce diminuto")}
          onClick={() => act(() => findSpeck(g))}
        >
          <img src={candy} alt="" width="13" />
        </button>
      </div>
      <div
        role="navigation"
        className="game-nav"
        aria-label={l("Statistics", "Estadísticas")}
      >
        {pages.map((label, i) => (
          <button key={label} aria-pressed={tab === i} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      <div className="st-line">
        <strong>
          {l("Regular", "Normales")}: {n}/622 · {((100 * n) / 622).toFixed(1)}%
        </strong>
        <span>
          {l("Shadows discovered", "Sombras descubiertas")}:{" "}
          {Object.keys(g.awards).length - n}
        </span>
      </div>
      <div className="st-meter">
        <span>
          {l("Glaze", "Glaseado")} {score}% · {l("Rank", "Rango")} {ranks}
        </span>
        <progress
          aria-label={l("Glaze rank progress", "Progreso del glaseado")}
          value={n % 25}
          max={25}
          style={{ filter: "hue-rotate(" + 137 * g.settings.flavor + "deg)" }}
        />
        <label>
          {l("Flavor", "Sabor")}{" "}
          <select
            value={g.settings.flavor}
            onChange={(e) => {
              const value = Number(e.target.value);
              act(() => setFlavor(g, value));
            }}
          >
            {flavors.slice(0, ranks + 1).map((name, i) => (
              <option key={i} value={i}>
                {l(name, sabores[i])}
              </option>
            ))}
          </select>
        </label>
      </div>
      {tab === 0 && (
        <>
          <div className="game-description">
            {l(
              "Every regular badge grants 4% glaze. New flavor every 25 badges. Flavor does not affect power.",
              "Cada medalla normal da un 4 % de glaseado. Un sabor nuevo cada 25 medallas, sin efecto en la producción.",
            )}
          </div>
          {next && (
            <>
              <div className="game-heading" role="heading" aria-level={3}>
                {l("Next goal", "Siguiente meta")}
              </div>
              <Honor g={g} act={act} a={next} />
            </>
          )}
          <Ledger {...props} />
        </>
      )}
      {(tab === 1 || tab === 2) && (
        <Collection key={tab} g={g} act={act} books={tab === 2} />
      )}
      {tab === 3 && <Machines {...props} />}
      {tab === 4 && <Records {...props} />}
      <div className="game-description st-footer">
        Candy Clicker 1.0.0 · {saveStatus}
      </div>
    </div>
  );
}
