import D from "decimal.js";
import { type CSSProperties, useState, useEffect } from "react";
import { type Props, type Game, producers, fmt, t } from "./state";
import { perks, unlocked, producerEs, type Perk, hideStrip } from "./catalog";
import { Icon, candy, Portrait } from "./art";
import { command } from "./commands";
import { ask } from "./confirmation";
import {
  quote,
  refund,
  buy,
  breakdown,
  maxBuy,
  revealed,
  revealAt,
  discount,
} from "./engine";
import {
  activityPage,
  activitySummary,
  crystalsUnlocked,
  levelUp,
} from "./activities";
export function machine(g: Game, i: number) {
  return t(g, producers[i].name, producerEs[i]);
}
export const num = (g: Game, x: D.Value) =>
  fmt(x, g.settings.lang, g.settings.compact);
export const label = (g: Game, p: Perk) => t(g, p.name, p.es);
export function perkTip(g: Game, p: Perk) {
  const next = breakdown(
    g.perks.includes(p.id) ? g : { ...g, perks: [...g.perks, p.id] },
  );
  return [
    label(g, p) + " · " + num(g, p.price) + (p.family === "sky" ? " ★" : ""),
    t(g, p.description, p.descriptionEs),
    t(g, p.requires, p.hintEs),
    num(g, g.raw) +
      " → " +
      num(g, next.raw) +
      "/s · " +
      num(g, g.click) +
      " → " +
      num(g, next.tap) +
      " / " +
      t(g, "tap", "toque"),
  ].join("\n");
}
export async function perkBuy(
  g: Game,
  p: Perk,
  act: Props["act"],
  onSuccess?: () => void,
) {
  if (
    p.family === "study" &&
    p.tier % 5 === 0 &&
    !(await ask(
      g,
      t(g, "Sour stage ", "Fase ácida ") +
        p.tier / 5 +
        t(
          g,
          ": more sour drops, possible 5% loss or slowdowns. Puffs withhold 2% each until released. Continue?",
          ": más gotas ácidas, pérdidas del 5% o demoras. Cada nube retiene 2% hasta soltarla. ¿Seguir?",
        ),
    ))
  )
    return;
  act(() => {
    if (command(g, { type: "purchase", id: p.id })) onSuccess?.();
  });
}
export function machineTip(g: Game, i: number, q: number, selling = false) {
  if (!revealed(g, i))
    return (
      t(g, "Reveal at ", "Se revela con ") +
      num(g, revealAt(i)) +
      t(g, " baked this batch", " hechos en este lote")
    );
  const b = breakdown(g),
    cost = selling ? refund(g, i, q) : quote(g, i, q);
  const owned = [...g.owned];
  owned[i] += selling ? -Math.min(q, g.paid[i].length) : q;
  const next = breakdown({ ...g, owned });
  const hint = perks.find(
    (p) => p.family === "machine" && p.index === i && !g.perks.includes(p.id),
  );
  return [
    machine(g, i) + " × " + g.owned[i] + " · " + num(g, cost),
    t(g, "Each", "Unidad") +
      ": " +
      num(g, b.units[i]) +
      "/s · " +
      num(g, b.rates[i]) +
      "/s (" +
      (b.raw.gt(0) ? b.rates[i].div(b.raw).times(100).toFixed(2) : 0) +
      "%)",
    t(g, "Lifetime", "Histórico") +
      ": " +
      num(g, g.life[producers[i].id + ".produced"] || 0),
    t(g, "Local", "Local") +
      " ×" +
      num(g, b.p.local[i]) +
      " · Global ×" +
      num(g, b.global) +
      " · Lv " +
      g.levels[i],
    hint ? t(g, hint.requires, hint.hintEs) : "",
    num(g, g.effective) + " → " + num(g, next.effective) + "/s",
    !selling && cost.gt(g.bank)
      ? t(g, "Ready in ", "Faltan ") +
        (b.effective.gt(0)
          ? num(g, cost.minus(g.bank).div(b.effective).ceil()) + "s"
          : "∞")
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
export function Store({ g, act, open }: Props) {
  const [selling, mode] = useState(false),
    [qty, setQty] = useState(1),
    [modifier, setMod] = useState(0),
    [expanded, expand] = useState(false),
    [tip, show] = useState("");
  useEffect(() => {
    function key(e: KeyboardEvent) {
      setMod(e.shiftKey ? 100 : e.ctrlKey ? 10 : 0);
    }
    function clear() {
      setMod(0);
      show("");
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);
  const ownedPerks = new Set(g.perks),
    quantity = modifier || qty,
    available = perks.filter(
      (p) => p.family !== "sky" && !ownedPerks.has(p.id) && unlocked(g, p),
    ),
    end = producers.findLastIndex((_, i) => revealed(g, i)) + 3;
  const hover = (id: string) => ({
    onMouseEnter: () => show(id),
    onFocus: () => show(id),
    onBlur: () => show(""),
    onMouseLeave: () => show(""),
  });
  const focusPerk = available.find((p) => p.id === tip);
  const i = Number(tip);
  const detail = focusPerk
    ? perkTip(g, focusPerk)
    : tip && producers[i]
      ? machineTip(
          g,
          i,
          quantity || (selling ? g.paid[i].length : maxBuy(g, i)) || 1,
          selling,
        )
      : "";
  return (
    <div
      role="complementary"
      aria-labelledby="store-title"
      className={"store " + (selling ? "selling" : "")}
    >
      <div
        id="store-title"
        className="store-title"
        role="heading"
        aria-level={2}
      >
        {t(g, "Store", "Tienda")}
      </div>
      <div className="rail" />
      <div className={"shelf " + (expanded ? "full" : "")}>
        {(expanded ? available : available.slice(0, 5)).map((p) => (
          <button
            key={p.id}
            className={"perk " + (new D(g.bank).gte(p.price) ? "ready" : "")}
            aria-label={label(g, p)}
            {...hover(p.id)}
            onClick={() => {
              show("");
              if (
                matchMedia(
                  "(pointer: coarse), (max-width:800px), (max-height:490px)",
                ).matches ||
                new D(g.bank).lt(p.price)
              )
                open(p.id);
              else void perkBuy(g, p, act);
            }}
          >
            {p.name === "Twin Twist" ? (
              <img src={candy} />
            ) : p.family === "tap" && p.tier < 3 ? (
              <span
                style={{
                  filter:
                    p.tier === 1
                      ? "brightness(.68) sepia(1) saturate(4) hue-rotate(180deg)"
                      : "brightness(.73) sepia(1) saturate(7) hue-rotate(290deg)",
                }}
              >
                <Icon i={0} size={36} />
              </span>
            ) : (
              <Icon i={p.index >= 0 ? p.index : p.icon + 3} tier={p.tier} />
            )}
          </button>
        ))}
      </div>
      {available.length > 5 && (
        <button className="expand" onClick={() => expand(!expanded)}>
          {expanded ? "▲" : "▼"} {available.length}
        </button>
      )}
      <div className="rail" />
      <div className="quantities">
        <div>
          {[false, true].map((v) => (
            <button
              key={+v}
              aria-pressed={selling === v}
              onClick={() => mode(v)}
            >
              {v ? t(g, "Sell", "Vender") : t(g, "Buy", "Comprar")}
            </button>
          ))}
        </div>
        {[1, 10, 100, 0].map((n) => (
          <button
            key={n}
            aria-pressed={quantity === n}
            onClick={() => setQty(n)}
          >
            {n || (selling ? t(g, "All", "Todo") : t(g, "Max", "Máx"))}
          </button>
        ))}
      </div>
      <div className="rows">
        {producers.slice(0, end).map((m, i) => {
          const known = revealed(g, i),
            q = quantity || (selling ? g.paid[i].length : maxBuy(g, i)),
            cost = selling ? refund(g, i, q) : quote(g, i, q || 1),
            price = num(g, cost) + (!quantity ? " ×" + q : ""),
            name = known ? machine(g, i) : "???";
          const can =
            known && q > 0 && (selling ? cost.gt(0) : cost.lte(g.bank));
          return (
            <div
              key={m.id}
              className={"row " + (known ? "" : "locked ") + (can ? "can" : "")}
            >
              <button
                className="trade"
                {...hover(String(i))}
                aria-disabled={!can}
                onClick={async () => {
                  if (!can) return;
                  if (
                    selling &&
                    !quantity &&
                    !(await ask(
                      g,
                      t(
                        g,
                        "Sell all paid units? ",
                        "¿Vender todas las unidades pagadas? ",
                      ) +
                        machine(g, i) +
                        " × " +
                        q +
                        " → " +
                        cost,
                    ))
                  )
                    return;
                  act(() =>
                    command(g, {
                      type: selling ? "sell" : "buy",
                      index: i,
                      quantity: q,
                    }),
                  );
                  show("");
                }}
              >
                <Icon i={i} size={50} />
                <span>
                  <strong
                    className={
                      name.length > 9
                        ? "building-title long-name" +
                          (name.length > 16 ? " extended" : "")
                        : "building-title"
                    }
                  >
                    {name}
                  </strong>
                  <small
                    className="game-price"
                    style={
                      {
                        // Reserve narrower advances for grouping marks; the icon stays fixed.
                        "--price-em":
                          price.length * 0.64 -
                          (price.match(/[., ]/g)?.length ?? 0) * 0.36,
                      } as CSSProperties
                    }
                  >
                    <img src={candy} alt="" />
                    {price}
                  </small>
                </span>
                <b className={g.owned[i] >= 100 ? "many" : ""}>
                  {g.owned[i] || ""}
                </b>
              </button>
              <button
                className="details"
                aria-label={t(g, "Details", "Detalles") + " " + (i + 1)}
                onClick={() => {
                  show("");
                  open("machine" + i);
                }}
              >
                i
              </button>
            </div>
          );
        })}
      </div>
      {detail && (
        <div role="tooltip" className="tip">
          {detail}
        </div>
      )}
    </div>
  );
}
export function Strips({ g, open, act }: Props) {
  const b = breakdown(g);
  return (
    <div className="strips">
      {g.owned.map((n, i) =>
        n && i ? (
          <div className="strip" key={i}>
            <div className="belt">
              {i === 19 && <Portrait g={g} />}
              {Array.from({ length: Math.min(9, n) }, (_, k) => (
                <span
                  key={k}
                  style={{
                    animationDelay: -k * 0.35 + "s",
                    animationDuration: 1 + (i % 5) * 0.25 + "s",
                    animationName: g.hidden.includes(i)
                      ? "none"
                      : ["cc-bounce", "cc-roll", "cc-swing"][i % 3],
                  }}
                >
                  <Icon i={i} size={37} />
                </span>
              ))}
            </div>
            <div>
              <strong className="building-title">
                {machine(g, i)} × {n}
              </strong>{" "}
              · Lv {g.levels[i]} · {num(g, b.rates[i])}/s{" "}
              <small>{activitySummary(g, i)}</small>{" "}
              {g.perks.some((id) =>
                id.startsWith("perk.apprentice." + producers[i].id),
              ) && (
                <span className="helper">
                  {g.settings.named
                    ? [
                        "Fia",
                        "Milo",
                        "June",
                        "Nico",
                        "Rose",
                        "Ivy",
                        "Ada",
                        "Jules",
                        "Lola",
                        "Timo",
                        "Lily",
                        "Nora",
                        "Mia",
                        "Luca",
                        "Otto",
                        "Mira",
                        "Fern",
                        "Leon",
                        "Ana",
                        "Iris",
                      ][i]
                    : t(g, "Helper", "Ayudante")}{" "}
                  · +1% {t(g, "morale", "ánimo")}
                </span>
              )}
            </div>
            <button onClick={() => act(() => hideStrip(g, i))}>
              {g.hidden.includes(i)
                ? t(g, "Animate", "Animar")
                : t(g, "Pause art", "Pausar arte")}
            </button>
            <button onClick={() => open("machine" + i)}>
              {t(g, "Inspect", "Detalles")}
            </button>
            {crystalsUnlocked(g) && !g.fresh && (
              <button
                disabled={g.activities.crystals < g.levels[i] + 1}
                onClick={async () => {
                  if (
                    !g.settings.confirmCrystal ||
                    (await ask(
                      g,
                      t(g, "Spend crystals: ", "Gastar cristales: ") +
                        (g.levels[i] + 1) +
                        "?",
                    ))
                  )
                    act(() => levelUp(g, i));
                }}
              >
                +1 Lv · {g.levels[i] + 1} ◆
              </button>
            )}
            {activityPage(i) && (
              <button
                onClick={() =>
                  open(g.levels[i] && !g.fresh ? activityPage(i) : "crystals")
                }
              >
                {t(g, "Activity", "Actividad")} {g.levels[i] ? "" : "· Lv 1"}
              </button>
            )}
            {i === 4 && (
              <button onClick={() => open("orders")}>
                {t(g, "Orders", "Pedidos")}
              </button>
            )}
            {i === 19 && (
              <button onClick={() => open("maker")}>
                {t(g, "Maker", "Creador")}
              </button>
            )}
            {g.settings.extra && (
              <button onClick={() => act(() => buy(g, i))}>
                +1 · {num(g, quote(g, i))}
              </button>
            )}
          </div>
        ) : null,
      )}
      {discount(g).lt(1) && (
        <small>
          {t(g, "Store", "Tienda")} ×{num(g, discount(g))}
        </small>
      )}
    </div>
  );
}
