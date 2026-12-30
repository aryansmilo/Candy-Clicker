import { command } from "./commands";
import { ask } from "./confirmation";
import { useState } from "react";
import Decimal from "decimal.js";
import { fmt, t, type Game, type Props } from "./state";
import * as A from "./activities";
import "./activities.css";

function words(g: Game) {
  return {
    tr: (en: string, es: string) => t(g, en, es),
    num: (n: Decimal.Value) => fmt(n, g.settings.lang, g.settings.compact),
    label: (item: { en: string; es: string }) => item[g.settings.lang],
  };
}

function Crystals({ g, act }: Props) {
  const { tr, num } = words(g);
  const a = g.activities;
  if (!A.crystalsUnlocked(g))
    return (
      <div className="game-description">
        {tr(
          "Produce one billion candies to grow sugar crystals.",
          "Produce mil millones de caramelos para cultivar cristales de azúcar.",
        )}
      </div>
    );
  const hour = 3600000,
    speed = A.activitySpeed(g);
  const [en, es, detail, detalle] = A.crystalKinds[Math.max(0, a.variant)];
  const title = tr(en, es) + " · " + tr(detail, detalle);
  const ripe = a.age >= 23 * hour,
    canPick = a.age >= 20 * hour;
  const refill = () =>
    (a.lab.magic < A.magicMax(g) && g.owned[7] && g.levels[7]) ||
    (a.aroma.charges < 3 && g.owned[6] && g.levels[6]);
  const spend = async (mode: "refill" | "burst") => {
    if (
      !g.settings.confirmCrystal ||
      (await ask(
        g,
        tr(
          "Spend 1 crystal? This starts a shared one-hour cooldown.",
          "¿Gastar 1 cristal? Inicia una espera compartida de una hora.",
        ),
      ))
    )
      act(() => A.spendCrystal(g, mode));
  };
  return (
    <>
      <div className="cc-crystal">
        <svg
          width="80"
          height="100"
          viewBox="0 0 40 49"
          role="img"
          aria-label={title}
          style={{
            filter:
              "hue-rotate(" +
              [0, 270, 155, 60, 115][Math.max(0, a.variant)] +
              "deg)",
            transform: "scale(" + (0.6 + a.age / (60 * hour)) + ")",
          }}
        >
          <title>{title}</title>
          <path
            fill="#e9fcff"
            stroke="#341547"
            strokeWidth="2"
            d="M3 13 20 1l17 12v21L20 48 3 34Z"
          />
          <path fill="#66c9f1" d="M4 14 15 17 20 46 4 34Z" />
          <path fill="#384fbe" d="M20 46 28 15 36 14 36 34Z" />
          <path fill="#81e2ff" d="M14 17 20 4 28 15 20 46Z" />
          <path
            fill="#fff"
            d="M12 6 14 13 21 15 14 17 12 24 10 17 3 15 10 13Z"
          />
        </svg>
        <div>
          <strong>{A.crystalSummary(g)}</strong>
          <div className="game-description">{title}</div>
          <progress
            max={24 * hour}
            value={a.age}
            aria-label={tr("Crystal growth", "Crecimiento del cristal")}
          />
          <small>
            {tr("Automatic harvest in ", "Cosecha automática en ")}
            {A.duration((24 * hour - a.age) / speed)} · ×{num(speed)}
          </small>
        </div>
      </div>
      <div className="game-description">
        {tr(
          "At 20 h: 50% chance. At 23 h: safe. At 24 h: auto-harvest, even while away. Any harvest starts a new cycle.",
          "A las 20 h: 50% de éxito. A las 23 h: seguro. A las 24 h: automático incluso en tu ausencia. Toda cosecha inicia un nuevo ciclo.",
        )}
      </div>
      <button
        disabled={!canPick}
        onClick={async () => {
          if (
            ripe ||
            (await ask(
              g,
              tr(
                "Risk losing this crystal? 50% chance.",
                "¿Arriesgar este cristal? 50% de éxito.",
              ),
            ))
          )
            act(() => A.harvestCrystal(g));
        }}
      >
        {ripe
          ? tr("Harvest safely", "Cosecha segura")
          : tr("Early harvest · 50%", "Cosecha temprana · 50%")}
        {!canPick ? " · " + A.duration((20 * hour - a.age) / speed) : ""}
      </button>
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Crystal powers", "Poderes de cristal")}
      </div>
      <div className="game-description">
        {tr(
          "Level machines from the workshop for +1% local production per level. Level 1 opens activities.",
          "Mejora máquinas en el taller: +1% de producción local por nivel. El nivel 1 abre actividades.",
        )}
      </div>
      <div className="cc-actions">
        <button
          disabled={!refill() || !a.crystals || g.fresh || a.refillAt > g.now}
          onClick={() => spend("refill")}
        >
          {tr("Refill magic & swaps", "Recargar magia y cambios")} · 1 ◆
        </button>
        <button
          disabled={
            !g.levels.some((n) => n >= 10) ||
            !a.crystals ||
            g.fresh ||
            a.refillAt > g.now
          }
          onClick={() => spend("burst")}
        >
          {tr("Level 10 burst", "Estallido de nivel 10")} · ×12 / 90 s · 1 ◆
        </button>
      </div>
      <div className="game-description">
        {g.fresh
          ? tr(
              "Powers disabled during Fresh Batch.",
              "Poderes desactivados en Lote Nuevo.",
            )
          : tr("Shared recharge: ", "Recarga compartida: ") +
            (a.refillAt > g.now
              ? A.duration(a.refillAt - g.now)
              : tr("1 h · ready", "1 h · lista"))}
      </div>
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Discoveries", "Descubrimientos")} · {a.found.length}/5
      </div>
      <div className="game-description">
        {A.crystalKinds
          .map(([x, y], i) => (a.found.includes(i) ? tr(x, y) : "???"))
          .join(" · ")}
      </div>
      <ol>
        {a.crystalLog.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
    </>
  );
}

function Sprout({ id, ripe }: { id: number; ripe: boolean }) {
  return (
    <svg
      width="31"
      height="31"
      aria-hidden="true"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      <path fill="#3b192e" d="M1 12h14v2H1z" />
      <path fill="#79c664" d="M7 13V8H4V7H2V4h3v1h2v1h1v3h2V7h4v3h-2v1H9v2z" />
      {ripe && (
        <>
          <path
            fill={"hsl(" + A.seeds[id].hue + " 85% 70%)"}
            d="M7 0h3v2h3v3h-2v2H6V5H4V2h3z"
          />
          <path fill="#fff0b9" d="M7 2h3v3H7z" />
        </>
      )}
    </svg>
  );
}
function Garden({ g, act }: Props) {
  const { tr, num, label } = words(g);
  const b = g.activities.garden;
  const [seed, setSeed] = useState(0);
  const [plot, setPlot] = useState(0);
  const i = b.known.includes(seed) ? seed : 0;
  const chosen = A.seeds[i],
    p = b.plots[plot],
    n = A.plotSize(g),
    cost = A.seedCost(g, i);
  const unit = (id: number) => label(A.seeds[id]);
  const inspect = (k: number) => {
    const plant = b.plots[k];
    return (
      tr("Plot ", "Parcela ") +
      (Math.floor(k / 6) * n + (k % 6) + 1) +
      " · " +
      (plant
        ? unit(plant.seed) +
          " · " +
          (A.mature(plant)
            ? tr("Mature", "Madura")
            : tr("Growing", "Creciendo"))
        : tr("Empty", "Vacía"))
    );
  };
  return (
    <>
      <details>
        <summary>{tr("How to grow & crossbreed", "Cultivo y cruces")}</summary>
        <div className="game-description">
          {tr(
            "Select a seed and a plot, then plant. Leave space beside two mature parents, including diagonals. Each empty neighbor rolls for a cross every tick. Harvest mature plants to keep seeds. Pause stops growth, harvesting and passive bonuses.",
            "Elige semilla y parcela y planta. Deja espacio junto a dos plantas maduras, incluso en diagonal. Cada espacio puede generar un cruce en cada ciclo. Cosecha plantas maduras para conservar sus semillas. Al pausar se detienen el crecimiento, la cosecha y las bonificaciones.",
          )}
        </div>
      </details>
      <div className="cc-actions">
        <strong>
          {n} × {n}
        </strong>
        {n < 6 && (
          <small>
            {tr("Next size at level ", "Más espacio en el nivel ")}
            {n * 2 - 1}
          </small>
        )}
        <button
          aria-pressed={b.paused}
          onClick={() => act(() => A.pauseGarden(g))}
        >
          {b.paused ? tr("Resume", "Reanudar") : tr("Pause", "Pausar")}
        </button>
        {!b.paused && (
          <small>
            {tr("Next tick ", "Próximo ciclo ")}
            {A.duration(A.gardenTick(g) - b.clock)}
          </small>
        )}
      </div>
      <div className="cc-actions">
        <label>
          {tr("Soil ", "Suelo ")}
          <select
            value={b.soil}
            onChange={(e) => {
              const v = Number(e.target.value);
              act(() => A.soil(g, v));
            }}
          >
            {[
              tr("Loam · 15 s / 25%", "Tierra · 15 s / 25%"),
              tr("Sand · 9 s / 12%", "Arena · 9 s / 12%"),
              tr("Mulch · 24 s / 55%", "Abono · 24 s / 55%"),
            ].map((s, k) => (
              <option key={k} value={k}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Seed ", "Semilla ")}
          <select value={i} onChange={(e) => setSeed(Number(e.target.value))}>
            {b.known.map((k) => (
              <option key={k} value={k}>
                {unit(k)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="cc-plots"
        style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
      >
        {A.plotIndices(g).map((k) => {
          const crop = b.plots[k];
          return (
            <button
              key={k}
              aria-label={inspect(k)}
              title={inspect(k)}
              aria-pressed={plot === k}
              onClick={() => setPlot(k)}
            >
              {crop ? (
                <Sprout id={crop.seed} ripe={A.mature(crop)} />
              ) : (
                <span>+</span>
              )}
            </button>
          );
        })}
      </div>
      <strong>{inspect(plot)}</strong>
      {p ? (
        <div className="game-description">
          {tr("Age", "Edad")} {p.age} · {tr("mature at", "madura a")}{" "}
          {A.seeds[p.seed].maturity} · {tr("dies at", "muere a")}{" "}
          {A.seeds[p.seed].death} · +{A.seeds[p.seed].bonus}% ·{" "}
          {num(new Decimal(g.raw).mul(A.seeds[p.seed].value))}{" "}
          {tr("candies", "caramelos")}
        </div>
      ) : (
        <div className="game-description">
          {unit(i)} · {tr("Matures in ", "Madura en ")}
          {chosen.maturity} {tr("ticks", "ciclos")} · +{chosen.bonus}% ·{" "}
          {chosen.value} s {tr("of raw yield", "de producción base")}
        </div>
      )}
      <div className="cc-actions">
        {!p ? (
          <button
            disabled={b.paused || cost.gt(g.bank)}
            onClick={() => act(() => A.plant(g, plot, i))}
          >
            {tr("Plant", "Plantar")} · {num(cost)}
          </button>
        ) : (
          <>
            <button
              disabled={b.paused || !A.mature(p)}
              onClick={() => act(() => A.harvest(g, plot))}
            >
              {tr("Harvest", "Cosechar")}
            </button>
            <button
              disabled={b.paused}
              onClick={() => act(() => A.harvest(g, plot, true))}
            >
              {tr("Uproot", "Arrancar")}
            </button>
          </>
        )}
        <button
          disabled={b.paused || !b.plots.some(A.mature)}
          onClick={() => act(() => A.harvestAll(g, false))}
        >
          {tr("Harvest mature", "Cosechar maduras")}
        </button>
        <button
          disabled={b.paused || !b.plots.some(Boolean)}
          onClick={async () => {
            if (
              await ask(
                g,
                tr(
                  "Harvest mature plants and discard young ones?",
                  "¿Cosechar maduras y eliminar las jóvenes?",
                ),
              )
            )
              act(() => A.harvestAll(g, true));
          }}
        >
          {tr("Harvest all", "Cosechar todo")}
        </button>
      </div>
      <details>
        <summary>
          {tr("Seed book", "Libro de semillas")} · {b.known.length}/
          {A.seeds.length}
        </summary>
        <ol>
          {A.seeds.map((item, k) => (
            <li key={k}>
              {b.known.includes(k) ? "✓ " : ""}
              {unit(k)}
              {k > 0 && " ← " + item.parents.map(unit).join(" + ")}
            </li>
          ))}
        </ol>
        <button
          disabled={b.known.length < A.seeds.length}
          onClick={async () => {
            if (
              await ask(
                g,
                tr(
                  "Clear all crops and restore only Mallow for 10 crystals and a permanent garden rosette?",
                  "¿Eliminar todos los cultivos y conservar solo Malva por 10 cristales y una roseta permanente?",
                ),
              )
            ) {
              act(() => A.gardenBook(g));
              setSeed(0);
            }
          }}
        >
          {tr("Trade complete book · 10 ◆", "Entregar libro completo · 10 ◆")}
        </button>
      </details>
      {b.books > 0 && (
        <div className="game-description cc-rosette">
          ✿ {tr("Master grower", "Maestría de cultivo")} · {b.books}
        </div>
      )}
    </>
  );
}

function Sparkline({ history }: { history: number[] }) {
  const lo = Math.min(...history),
    hi = Math.max(...history);
  return (
    <svg className="cc-sparkline" viewBox="0 0 100 26" aria-hidden="true">
      <polyline
        points={
          history.length === 1
            ? "0,13 100,13"
            : history
                .map(
                  (v, i) =>
                    (i * 100) / (history.length - 1) +
                    "," +
                    (23 - ((v - lo) * 20) / (hi - lo || 1)),
                )
                .join(" ")
        }
        fill="none"
        stroke={history.at(-1)! >= history[0] ? "#92f2cc" : "#ffa4bf"}
        strokeWidth="2.2"
      />
    </svg>
  );
}
function Market({ g, act }: Props) {
  const { tr, num, label } = words(g);
  const m = g.activities.market;
  const [q, setQ] = useState<A.TradeQty>(1);
  const [index, select] = useState(0);
  const s = m.stocks[index];
  const buy = A.tradeQuote(g, index, q, false),
    sell = A.tradeQuote(g, index, q, true);
  const basis = s.lots.reduce(
    (n, l) => n.plus(new Decimal(l.unitCost).mul(l.qty)),
    new Decimal(0),
  );
  const cashBasis = s.lots.reduce(
    (n, l) => n.plus(new Decimal(l.unitCost).mul(l.qty).mul(l.conversion)),
    new Decimal(0),
  );
  return (
    <>
      <details>
        <summary>{tr("How trading works", "Cómo comerciar")}</summary>
        <div className="game-description">
          {tr(
            "A trade unit (U) follows your peak raw output per second. Each purchase locks its conversion until sold, oldest lots first. Net profit excludes principal and both fees. Stocks have a bounded drift and occasional shocks. Trading returns never count as production.",
            "Una unidad (U) sigue tu producción base máxima por segundo. La conversión queda fija al comprar hasta vender, empezando por el lote más antiguo. El beneficio neto excluye el principal y ambas comisiones. Hay tendencias limitadas y sobresaltos. Las ventas no cuentan como producción.",
          )}
        </div>
      </details>
      <div className="game-description">
        1 U = {num(A.conversion(g))} {tr("candies", "caramelos")} ·{" "}
        {tr("Fee", "Comisión")} {num(A.fee(g) * 100)}% · {tr("Net", "Neto")}{" "}
        {num(m.net)} U
      </div>
      <table>
        <caption>
          {tr("Next quote", "Próxima cotización")} ·{" "}
          {A.duration(30000 - m.clock)}
        </caption>
        <thead>
          <tr>
            <th>{tr("Select", "Elegir")}</th>
            <th>{tr("Price", "Precio")}</th>
            <th>{tr("History", "Historial")}</th>
            <th>{tr("Held", "En mano")}</th>
          </tr>
        </thead>
        <tbody>
          {m.stocks.map((stock, i) => (
            <tr key={i}>
              <th scope="row">
                <button aria-pressed={index === i} onClick={() => select(i)}>
                  {label(A.commodities[i])}
                </button>
              </th>
              <td>{num(stock.price)}</td>
              <td>
                <Sparkline history={stock.history} />
                <small>
                  {stock.price >= stock.history[0] ? "+" : ""}
                  {num(new Decimal(stock.price).minus(stock.history[0]))}
                </small>
              </td>
              <td>
                {A.holding(stock)}/{A.capacity(g)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="game-heading" role="heading" aria-level={3}>
        {label(A.commodities[index])}
      </div>
      <div className="game-description">
        {tr("Total cost basis", "Coste total")} · {num(basis)} U /{" "}
        {num(cashBasis)} {tr("candies", "caramelos")}
      </div>
      <div className="cc-actions">
        {([1, 10, 100, "max"] as const).map((n) => (
          <button key={n} aria-pressed={q === n} onClick={() => setQ(n)}>
            {n === "max" ? tr("Max", "Máx.") : n}
          </button>
        ))}
      </div>
      <div className="cc-actions">
        <button
          disabled={!buy.valid}
          onClick={() => act(() => A.trade(g, index, q, false))}
        >
          {tr("Buy ", "Comprar ")}
          {buy.qty} · {num(buy.candy)}
        </button>
        <button
          disabled={!sell.valid}
          onClick={() => act(() => A.trade(g, index, q, true))}
        >
          {tr("Sell ", "Vender ")}
          {sell.qty} ·{" "}
          {sell.valid ? num(sell.candy) + " (" + num(sell.profit) + " U)" : "—"}
        </button>
      </div>
      {!buy.valid && (
        <small>
          {tr("Not enough candy or storage.", "Faltan caramelos o espacio.")}
        </small>
      )}
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Trading desk", "Mesa de inversión")}
      </div>
      <div className="cc-actions">
        <button
          disabled={m.office === 5 || A.officeCost(g).gt(g.bank)}
          onClick={() => act(() => A.improveMarket(g, "office"))}
        >
          {tr("Office", "Oficina")} {m.office}/5
          {m.office < 5 ? " · +100 · " + num(A.officeCost(g)) : ""}
        </button>
        <button
          disabled={m.brokers === 10 || A.brokerCost(g).gt(g.bank)}
          onClick={() => act(() => A.improveMarket(g, "brokers"))}
        >
          {tr("Brokers", "Agentes")} {m.brokers}/10
          {m.brokers < 10 ? " · −0.4% · " + num(A.brokerCost(g)) : ""}
        </button>
      </div>
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Production advances", "Anticipos de producción")}
      </div>
      <div className="game-description">
        {tr(
          "A temporary boost, then a repayment period. One at a time. Resetting forfeits holdings and ends both phases.",
          "Aumento temporal seguido por un período de reembolso. Solo uno a la vez. Reiniciar elimina tus inversiones y finaliza ambas fases.",
        )}
      </div>
      {m.loan && (
        <div className="game-description">
          {tr("Outstanding advance", "Anticipo pendiente")} {m.loan.index + 1} ·{" "}
          {A.duration(m.loan.remaining)}
        </div>
      )}
      <div className="cc-actions">
        {A.loans.map((loan, k) => {
          const effect =
            "×" +
            loan.rate +
            " / " +
            loan.seconds +
            " s → ×" +
            loan.penalty +
            " / " +
            loan.repay +
            " s";
          return (
            <button
              key={k}
              disabled={!!m.loan}
              onClick={async () => {
                if (
                  await ask(
                    g,
                    tr("Take this advance? ", "¿Aceptar el anticipo? ") +
                      effect,
                  )
                )
                  act(() => A.takeLoan(g, k));
              }}
            >
              {effect}
            </button>
          );
        })}
      </div>
    </>
  );
}

function Aroma({ g, act }: Props) {
  const { tr, num, label } = words(g);
  const a = g.activities.aroma;
  const [id, setId] = useState(0),
    [target, setTarget] = useState(0);
  const slotNames = [
    tr("Strong", "Fuerte"),
    tr("Medium", "Media"),
    tr("Mild", "Suave"),
  ];
  const canPlace = (k: number, i: number) =>
    a.charges > 0 && a.slots[k] !== i && (i === -1 || !a.slots.includes(i));
  const placement = (k: number, i: number) => {
    if (!canPlace(k, i)) return;
    act(() => command(g, { type: "equip", index: i, socket: k }));
    setTarget((k + 1) % 3);
  };
  const preview = (k: number, i: number) =>
    A.blend(a.slots.map((v, j) => (j === k ? i : v)));
  const mods = ({ rate, tap }: ReturnType<typeof A.blend>) =>
    tr("Production ×", "Producción ×") +
    num(rate) +
    " · " +
    tr("Tap ×", "Toque ×") +
    num(tap);
  return (
    <>
      <details>
        <summary>{tr("How to blend", "Cómo mezclar")}</summary>
        <div className="game-description">
          {tr(
            "Select a spirit, then a socket to place it, or drag it into place. Each addition, replacement or removal uses one charge. Strengths: 100%, 60%, 30%. A trio counts once in any order.",
            "Elige un espíritu y luego una ranura, o arrástralo a ella. Cada cambio usa una carga. Intensidades: 100%, 60%, 30%. Los tríos solo cuentan una vez en cualquier orden.",
          )}
        </div>
      </details>
      <div className="game-description">
        {tr("Charges", "Cargas")} {a.charges}/3 ·{" "}
        {a.charges < 3 ? A.duration(60000 - a.clock) : tr("Full", "Completas")}{" "}
        · {a.trios.length}/84 {tr("trios", "tríos")}
      </div>
      <div className="game-description">{mods(A.blend(a.slots))}</div>
      <div className="cc-sockets">
        {a.slots.map((s, k) => (
          <div
            key={k}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const value = e.dataTransfer.getData(
                "application/x-sugar-spirit",
              );
              if (/^[0-8]$/.test(value)) placement(k, Number(value));
            }}
          >
            <button
              aria-disabled={!canPlace(k, id)}
              onFocus={() => setTarget(k)}
              onMouseEnter={() => setTarget(k)}
              onClick={() => placement(k, id)}
            >
              <b>{slotNames[k]}</b>
              <br />
              {s >= 0 ? label(A.spirits[s]) : tr("Empty", "Vacía")}
            </button>
            {s >= 0 && (
              <button disabled={!a.charges} onClick={() => placement(k, -1)}>
                {tr("Remove", "Quitar")}
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="game-description">
        {label(A.spirits[id])} → {slotNames[target]}:{" "}
        {a.slots.includes(id)
          ? tr("Already equipped", "Ya equipado")
          : mods(preview(target, id))}
      </div>
      <div className="cc-spirits">
        {A.spirits.map((item, i) => (
          <button
            key={i}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-sugar-spirit", String(i));
              setId(i);
            }}
            aria-pressed={id === i}
            onClick={() => setId(i)}
          >
            <svg
              viewBox="0 0 20 20"
              width="32"
              height="32"
              aria-hidden="true"
              shapeRendering="crispEdges"
            >
              <path
                fill={"hsl(" + i * 40 + " 84% 72%)"}
                d="M12 1v5h4v3h2v8h-3v-2h-3v2H9v-2H6v2H3V8h2V6h4V3z"
              />
              <path fill="#3f1139" d="M6 8h2v3H6zm6 0h2v3h-2z" />
            </svg>
            <b>
              {label(item)}
              {a.used.includes(i) ? " ✓" : ""}
            </b>
            <small>
              {tr("Rate ", "Ritmo ")}
              {item.rate > 0 ? "+" : ""}
              {item.rate}%
            </small>
            <small>
              {tr("Tap ", "Toque ")}
              {item.tap > 0 ? "+" : ""}
              {item.tap}%
            </small>
          </button>
        ))}
      </div>
    </>
  );
}

function Lab({ g, act }: Props) {
  const { tr, num, label } = words(g);
  const a = g.activities.lab;
  const max = A.magicMax(g);
  return (
    <>
      <details>
        <summary>{tr("Casting guide", "Guía de hechizos")}</summary>
        <div className="game-description">
          {tr(
            "More labs and higher levels increase capacity. A backfire always costs the spell and cuts production by 25% for 30 seconds. Daybreak requires random drops. Warm rain needs an active planted garden.",
            "Más laboratorios y niveles aumentan la capacidad. Un fallo consume la magia y reduce la producción un 25% durante 30 s. Amanecer requiere gotas aleatorias. Lluvia cálida necesita un jardín activo con plantas.",
          )}
        </div>
      </details>
      <progress max={max} value={a.magic} aria-label={tr("Magic", "Magia")} />
      <div className="game-description">
        {Math.floor(a.magic)}/{max} · +{num(A.magicSpeed(g))}/s ·{" "}
        {tr("Full in ", "Recarga en ")}
        {A.duration(((max - a.magic) / A.magicSpeed(g)) * 1000)}
      </div>
      <div className="game-description">
        {tr("Streak", "Racha")} {a.streak} · {tr("Casts", "Hechizos")}{" "}
        {g.life.casts || 0} · {tr("Backfires", "Fallos")}{" "}
        {g.life.backfires || 0}
      </div>
      {a.safeUntil > g.now && (
        <div className="game-description">
          {tr("Protected", "Protección")} · {A.duration(a.safeUntil - g.now)}
        </div>
      )}
      <div className="cc-spells">
        {A.spells.map((s, i) => {
          const wait = a.ready[i] - g.now;
          return (
            <button
              key={i}
              disabled={wait > 0 || s.cost > a.magic || !A.spellAllowed(g, i)}
              onClick={() => act(() => command(g, { type: "cast", index: i }))}
            >
              <strong>
                {label(s)} · {s.cost}
              </strong>
              <span>{tr(s.info, s.detalle)}</span>
              <small>
                {num((1 - A.risk(g, i)) * 100)}% {tr("success", "éxito")} ·{" "}
                {wait > 0 ? A.duration(wait) : s.cooldown + " s"}
              </small>
              <small>
                {tr("Failure: −25% for 30 s", "Fallo: −25% por 30 s")}
              </small>
            </button>
          );
        })}
      </div>
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Recent results", "Resultados recientes")}
      </div>
      <ol>
        {a.log.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
    </>
  );
}

export function ActivitiesView({ page, ...props }: Props & { page: string }) {
  const { g } = props;
  const { tr } = words(g);
  const i = [2, 5, 6, 7].find((n) => A.activityPage(n) === page);
  if (i !== undefined && (g.fresh || !g.levels[i] || !g.owned[i]))
    return (
      <div className="game-description">
        {g.fresh
          ? tr(
              "Disabled during Fresh Batch.",
              "Desactivado durante Lote Nuevo.",
            )
          : tr(
              "Own this machine and upgrade it to level 1.",
              "Compra esta máquina y mejórala al nivel 1.",
            )}
      </div>
    );
  return (
    <div className="cc-activity">
      {page === "crystals" && <Crystals {...props} />}
      {page === "garden" && <Garden {...props} />}
      {page === "market" && <Market {...props} />}
      {page === "aroma" && <Aroma {...props} />}
      {page === "lab" && <Lab {...props} />}
    </div>
  );
}
