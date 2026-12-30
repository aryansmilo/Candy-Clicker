import { useState } from "react";
import { ask } from "./confirmation";
import D from "decimal.js";
import { type Props, type Game, sky, t, flag, producers } from "./state";
import {
  legacy,
  awayPolicy,
  morale,
  revealed,
  quote,
  breakdown,
} from "./engine";
import { unlocked, perks, styleMaker, machineStory } from "./catalog";
import {
  levelUp,
  activityPage,
  duration,
  crystalsUnlocked,
} from "./activities";
import { perkBuy, label, num, perkTip, machineTip, machine } from "./Store";
import { command } from "./commands";
import { Icon, Portrait } from "./art";
import { Options } from "./Options";
import { Stats } from "./Stats";
import "./menus.css";

export function equip(g: Game, id: string) {
  const p = perks.find((p) => p.id === id);
  if (
    !p ||
    p.permanent ||
    p.family === "study" ||
    !g.ever.includes(id) ||
    g.fresh
  )
    return false;
  if (g.pins.includes(id)) g.pins = g.pins.filter((k) => k !== id);
  else if (g.pins.length < sky(g, 23, 27)) g.pins.push(id);
  else return false;
  return true;
}
function Legacy({ g, open, act }: Props) {
  const l = (a: string, b: string) => t(g, a, b),
    { gain, next } = legacy(g),
    slots = sky(g, 23, 27),
    policy = awayPolicy(g);
  const [pending, set] = useState("");
  const challenge = l(
    g.fresh ? "Leave Fresh Batch" : "Enter Fresh Batch",
    g.fresh ? "Salir del lote puro" : "Entrar en lote puro",
  );
  function start() {
    act(() => {
      if (
        command(g, {
          type: "reset",
          fresh: pending === "challenge" && !g.fresh,
          challenge: pending === "challenge",
        })
      )
        open("");
      else set("error");
    });
  }
  return (
    <>
      <div className="game-heading" role="heading" aria-level={3}>
        {l("This batch", "Este lote")} · {duration(g.now - g.start)}
      </div>
      <div className="game-description">
        {l("Baked", "Hechos")}: {num(g, g.run.produced)} ·{" "}
        {l("Lifetime", "Total")}: {num(g, g.life.produced)}
      </div>
      <div className="game-description">
        {l("Prestige", "Prestigio")}: {g.life.prestigeTotal || 0} ·{" "}
        {l("Banked stars", "Estrellas")}: {g.stars} ★ ·{" "}
        {l("Available", "Disponibles")}: +{gain.toString()} ★
      </div>
      <div className="game-description">
        {l("Next level at", "Próximo nivel en")}{" "}
        <strong title={next.toString()}>{num(g, next.toString())}</strong> ·{" "}
        {l("+1% per level, up to +1,000%.", "+1 % por nivel, hasta +1000 %.")}
      </div>
      <button onClick={() => open("sky")}>
        {l("Sky map", "Mapa celeste")} · {g.stars} ★
      </button>
      <div className="game-heading" role="heading" aria-level={3}>
        {l("Away production", "Producción sin conexión")}
      </div>
      <div className="game-description">
        {policy.n
          ? policy.n * 5 +
            "% / " +
            policy.n +
            " h · " +
            policy.n * 0.5 +
            "% " +
            l("after, limit", "después, límite") +
            " " +
            policy.cap / 86400000 +
            " d"
          : l(
              "None yet. Buy the first away star to earn 5% for an hour, then 0.5% through day seven.",
              "Ninguna. La primera estrella de ausencia da 5 % por una hora y luego 0,5 % hasta el séptimo día.",
            )}
      </div>
      <div className="game-heading" role="heading" aria-level={3}>
        {l("Permanent recipes", "Recetas permanentes")} · {g.pins.length}/
        {slots}
      </div>
      <div className="game-description">
        {l(
          "Pin collected recipes now for the next normal batch. Research must be repeated.",
          "Fija recetas para el próximo lote normal. Hay que repetir la investigación.",
        )}
      </div>
      {slots > 0 && (
        <select
          aria-label={l("Choose recipe", "Elige receta")}
          value=""
          onChange={(e) => {
            const id = e.target.value;
            act(() => equip(g, id));
          }}
        >
          <option value="">{l("Select a perk…", "Elige una mejora…")}</option>
          {perks
            .filter(
              (p) =>
                !p.permanent &&
                p.family !== "study" &&
                g.ever.includes(p.id) &&
                !g.pins.includes(p.id),
            )
            .map((p) => (
              <option key={p.id} value={p.id} disabled={g.pins.length >= slots}>
                {label(g, p)}
              </option>
            ))}
        </select>
      )}
      {perks
        .filter((p) => g.pins.includes(p.id))
        .map((p) => (
          <button key={p.id} onClick={() => act(() => equip(g, p.id))}>
            {label(g, p)} ×
          </button>
        ))}
      <div className="game-heading" role="heading" aria-level={3}>
        {l("Start over", "Volver a empezar")}
      </div>
      <div className="game-description">
        {l(
          "Lose bank, machines, unpinned upgrades, timers, boosts, research, puffs and escrow, dragon training, live crops, ingredients, magic, sockets and office. Market positions are forfeited; both loan phases end.",
          "Se pierden saldo, máquinas, mejoras sin fijar, temporizadores, bonos, investigación, nubes y reservas, entrenamiento, cultivos, ingredientes, magia, aromas y oficina. Se pierden las posiciones y terminan ambas fases de préstamos.",
        )}
      </div>
      <div className="game-description">
        {l(
          "Keep lifetime records, medals, glaze, collections, recipes, deliveries, seeds, crystal age and balance, levels, stars, settings and identity. Fresh Batch suspends carryover power and does not claim stars.",
          "Conserva récords, medallas, glaseado, colecciones, recetas, envíos, semillas, edad y saldo de cristales, niveles, estrellas, ajustes e identidad. Lote puro suspende las ventajas heredadas sin cobrar estrellas.",
        )}
      </div>
      {pending === "error" ? (
        <div className="game-description" role="alert">
          {l(
            "Reset failed. Export a backup and check storage.",
            "Error al reiniciar. Exporta una copia y revisa el almacenamiento.",
          )}
        </div>
      ) : pending ? (
        <fieldset>
          <legend>
            {pending === "challenge"
              ? challenge
              : l("Prestige reset", "Reinicio de prestigio") +
                " +" +
                gain +
                " ★"}
          </legend>
          <button onClick={start}>
            {l("Confirm reset", "Confirmar reinicio")}
          </button>
          <button onClick={() => set("")}>{l("Cancel", "Cancelar")}</button>
        </fieldset>
      ) : (
        <>
          <button disabled={gain === 0n} onClick={() => set("prestige")}>
            {l("Prestige reset", "Reinicio de prestigio")} · +{gain.toString()}{" "}
            ★
          </button>
          <button onClick={() => set("challenge")}>{challenge}</button>
        </>
      )}
    </>
  );
}
function Sky({ g, act, open }: Props) {
  const [selected, select] = useState(1),
    stars = perks.filter((p) => p.permanent),
    p = stars[selected - 1],
    owned = g.perks.includes(p.id),
    available = unlocked(g, p);
  const l = (a: string, b: string) => t(g, a, b);
  return (
    <>
      <button onClick={() => open("legacy")}>← {l("Legacy", "Legado")}</button>{" "}
      {g.stars} ★
      <div className="sky-map">
        {stars
          .filter((s) => !s.parent)
          .map((root) => (
            <div className="branch" key={root.id}>
              <strong>{label(g, root).split(" · ")[0]}</strong>
              <div>
                {stars
                  .filter(
                    (s) =>
                      label(g, s).split(" · ")[0] ===
                      label(g, root).split(" · ")[0],
                  )
                  .map((s) => (
                    <button
                      key={s.id}
                      aria-pressed={s === p}
                      title={label(g, s)}
                      aria-label={label(g, s)}
                      className={
                        g.perks.includes(s.id)
                          ? "owned"
                          : unlocked(g, s)
                            ? "available"
                            : ""
                      }
                      onClick={() => select(s.tier)}
                    >
                      {g.perks.includes(s.id)
                        ? "★"
                        : unlocked(g, s)
                          ? "✧"
                          : "·"}
                    </button>
                  ))}
              </div>
            </div>
          ))}
      </div>
      <select
        value={selected}
        aria-label={l("Sky list", "Lista celeste")}
        onChange={(e) => select(+e.target.value)}
      >
        {stars.map((s) => (
          <option key={s.id} value={s.tier}>
            {label(g, s)} · {s.price} ★
          </option>
        ))}
      </select>
      <div className="game-details">{perkTip(g, p)}</div>
      {p.parent && !available && (
        <div className="game-description">
          {l("Requires", "Requiere")}: {label(g, stars[p.tier - 2])}
        </div>
      )}
      <button
        disabled={owned || !available || new D(g.stars).lt(p.price)}
        onClick={() => perkBuy(g, p, act)}
      >
        {owned
          ? l("Owned", "Comprada")
          : !available
            ? l("Locked", "Bloqueada")
            : l("Buy", "Comprar")}{" "}
        · {p.price} ★
      </button>
      {g.fresh && (
        <div className="game-description">
          {l(
            "Leave Fresh Batch to use stars.",
            "Sal del lote puro para usar estrellas.",
          )}
        </div>
      )}
    </>
  );
}
function Maker({ g, act }: Props) {
  return (
    <>
      <Portrait g={g} />
      {g.portrait.map((n, i) => (
        <button
          key={i}
          onClick={() =>
            act(() =>
              styleMaker(
                g,
                g.portrait.map((v, j) => (j === i ? (v + 1) % 6 : v)),
              ),
            )
          }
        >
          {t(g, ["Face", "Coat", "Pin"][i], ["Cara", "Traje", "Broche"][i])}{" "}
          {n + 1}
        </button>
      ))}
      <button
        onClick={() =>
          act(() =>
            styleMaker(
              g,
              g.portrait.map(() => Math.floor(Math.random() * 6)),
            ),
          )
        }
      >
        {t(g, "Random", "Azar")}
      </button>
    </>
  );
}
function Info({ g, open, act }: Props) {
  const [steps, set] = useState(0);
  const l = (a: string, b: string) => t(g, a, b),
    b = breakdown(g);
  return (
    <>
      {[
        ["options", "Options", "Opciones"],
        ["stats", "Stats", "Datos"],
        ["legacy", "Legacy", "Legado"],
        ["events", "Festivals & events", "Fiestas y eventos"],
        ["tasks", "Goals & present", "Objetivos y regalo"],
        ["crystals", "Sugar crystals", "Cristales"],
        ["history", "History", "Historial"],
      ].map(([k, a, b]) => (
        <button key={k} onClick={() => open(k)}>
          {l(a, b)}
        </button>
      ))}
      {g.owned[4] > 0 && (
        <button onClick={() => open("orders")}>{l("Orders", "Pedidos")}</button>
      )}
      <div className="game-heading" role="heading" aria-level={3}>
        {l("Shop effects", "Efectos de tienda")}
      </div>
      <div className="game-description">
        {l("Raw", "Base")}: {num(g, b.raw)}/s · {l("Live", "Actual")}:{" "}
        {num(g, b.effective)}/s · {l("Tap", "Toque")}: {num(g, b.tap)}
      </div>
      <div className="game-description">
        {l("Helper morale", "Ánimo del equipo")}{" "}
        <progress max={20} value={morale(g)} /> +{morale(g)}% / 20%
      </div>
      {g.buffs.map((v) => (
        <div className="game-description" key={v.id}>
          {v.name} ×{v.factor} · {duration(v.end - g.now)}
        </div>
      ))}
      {g.researchEnd > g.now && (
        <div className="game-description">
          {l("Next study", "Próximo estudio")}:{" "}
          {duration(g.researchEnd - g.now)}
        </div>
      )}
      {!!sky(g, 71) && (
        <button
          aria-pressed={g.quiet}
          onClick={() =>
            act(() => {
              g.quiet = !g.quiet;
            })
          }
        >
          {l("Quiet: no random spawns", "Silencio: sin apariciones")} +
          {25 * sky(g, 71, 72)}% {g.quiet ? "✓" : ""}
        </button>
      )}
      {!!sky(g, 73) && (
        <button
          aria-pressed={g.shield}
          onClick={async () => {
            if (
              !g.shield ||
              (await ask(g, l("Break shield?", "¿Romper escudo?")))
            )
              act(() => {
                g.shield = !g.shield;
              });
          }}
        >
          {l(
            "Shield: breaks on candy tap",
            "Escudo: se rompe al tocar el dulce",
          )}{" "}
          +{40 * sky(g, 73, 74)}% {g.shield ? "✓" : ""}
        </button>
      )}
      <div className="game-heading" role="heading" aria-level={3}>
        {l("Controls", "Controles")}
      </div>
      <div className="game-description">
        {l(
          "Tap the candy or focus it and press Enter or Space. Select Buy or Sell, then a quantity. Hold Ctrl for 10 or Shift for 100. Use the i button on a row for details and leveling. Choose a perk to buy it. Tap the headline for news.",
          "Toca el dulce o enfócalo y pulsa Intro o Espacio. Elige Comprar o Vender y una cantidad. Ctrl selecciona 10; Mayús, 100. Usa la i de una fila para detalles y niveles. Selecciona una mejora para comprar. Toca el titular para ver noticias.",
        )}
      </div>
      <div className="game-description">
        {l(
          "Ctrl/⌘ + S saves, Ctrl/⌘ + O opens transfer. Escape closes panels. Machines keep working in menus. Hidden tabs, sleep mode and long suspensions use away rates instead of active income. Crystals still grow.",
          "Ctrl/⌘ + S guarda, Ctrl/⌘ + O abre las copias. Esc cierra paneles. Las máquinas siguen en los menús. Pestañas ocultas, reposo y suspensiones largas usan tasas de ausencia en vez de ingresos activos. Los cristales crecen.",
        )}
      </div>
      {(g.settings.reader || g.settings.reduced) && (
        <button
          disabled={steps === 10}
          onClick={() =>
            act(() => {
              set(steps + 1);
              if (steps === 9) flag(g, "rapid");
            })
          }
        >
          {l(
            "Accessible speed medal · untimed, no candy",
            "Medalla de velocidad accesible · sin tiempo ni dulces",
          )}{" "}
          {steps}/10
        </button>
      )}
    </>
  );
}
export function Menus(props: Props & { page: string }) {
  const { g, act, open, page } = props,
    l = (a: string, b: string) => t(g, a, b);
  if (page === "stats") return <Stats {...props} />;
  if (page === "legacy") return <Legacy {...props} />;
  if (page === "sky") return <Sky {...props} />;
  if (page === "maker") return <Maker {...props} />;
  if (page === "info") return <Info {...props} />;
  if (page.startsWith("machine")) {
    const i = Number(page.slice(7)),
      cost = g.levels[i] + 1;
    return (
      <>
        <Icon i={i} />
        <div className="game-details">{machineTip(g, i, 1)}</div>
        {(revealed(g, i) || g.known.includes(i)) && (
          <div className="game-description">
            {machine(g, i)} · {machineStory(g, i)}
          </div>
        )}
        {g.owned[i] > 0 && crystalsUnlocked(g) && !g.fresh && (
          <button
            disabled={g.activities.crystals < cost}
            onClick={async () => {
              if (
                !g.settings.confirmCrystal ||
                (await ask(
                  g,
                  l("Spend crystals? ", "¿Gastar cristales? ") + cost,
                ))
              )
                act(() => levelUp(g, i));
            }}
          >
            {l("Level up", "Mejorar nivel")} · {cost} ◆
          </button>
        )}
        {!!activityPage(i) && g.owned[i] > 0 && g.levels[i] > 0 && !g.fresh && (
          <button onClick={() => open(activityPage(i))}>
            {l("Activity", "Actividad")}
          </button>
        )}
        {revealed(g, i) && (
          <div className="game-description">
            {l("Next unit", "Unidad siguiente")}: {quote(g, i).toString()} ·{" "}
            {l("Base", "Base")}: {producers[i].baseRate}/s
          </div>
        )}
      </>
    );
  }
  const p = perks.find((p) => p.id === page);
  if (p)
    return (
      <>
        <div className="game-details">{perkTip(g, p)}</div>
        <button
          disabled={
            !unlocked(g, p) ||
            new D(g.bank).lt(p.price) ||
            g.perks.includes(p.id)
          }
          onClick={() => perkBuy(g, p, act, () => open(""))}
        >
          {l("Buy", "Comprar")} · {num(g, p.price)}
        </button>
      </>
    );
  return <Options {...props} />;
}
