import { command } from "./commands";
import { ask } from "./confirmation";
import { producerEs } from "./catalog";
import { useState } from "react";
import Decimal from "decimal.js";
import { fmt, producers, sky, t, type Game, type Props } from "./state";
import * as ev from "./events";
import "./events.css";

const local = (g: Game) => (a: string, b: string) => t(g, a, b);
const pair = (g: Game, p: readonly string[]) => t(g, p[0], p[1]);
const show = (g: Game, v: Decimal.Value) => fmt(v, g.settings.lang);
const seconds = (ms: number) => Math.max(0, Math.ceil(ms / 1000)) + "s";

export function Headline({ g, act }: Props) {
  return (
    <button
      className={"headline" + (g.events.fortune ? " fortune" : "")}
      onClick={() => act(() => ev.cycleNews(g))}
    >
      {ev.headline(g)}
      {g.events.fortune ? " · " + seconds(g.events.newsIn) : ""}
    </button>
  );
}
function Parcel({ index }: { index: number }) {
  const icon = [
    <g key="snow">
      <path d="M5 23h27l5-7h-7L25 9H9l-3 5z" fill="#c92d58" />
      <path
        d="M4 29h27q8 0 8-6M9 23l-2 6m20-6v6"
        stroke="#ffe180"
        strokeWidth="3"
        fill="none"
      />
      <path d="M14 7h10v10H14z" fill="#c2ecff" />
      <path d="M19 7v10m-5-5h10" stroke="#ff9080" strokeWidth="2" />
    </g>,
    <path
      key="heart"
      d="M20 34 4 18Q-1 1 14 5L20 10 26 5Q41 1 36 18Z"
      fill="#ff417c"
    />,
    <g key="bloom">
      <path
        d="M20 3C11 3 1 24 11 32Q20 40 29 32C39 24 29 3 20 3"
        fill="#b4f491"
      />
      <path
        d="m8 23 6-5 6 5 6-5 6 5"
        stroke="#ec64ba"
        fill="none"
        strokeWidth="4"
      />
    </g>,
    <path
      key="masque"
      fill="#c590ff"
      fillRule="evenodd"
      d="M1 7 20 14 39 7Q36 37 20 25 4 37 1 7M7 15Q13 26 17 19ZM33 15Q27 26 23 19Z"
    />,
    <g key="lantern">
      <rect x="13" y="3" width="14" height="33" fill="#c63157" />
      <rect x="6" y="8" width="28" height="22" rx="9" fill="#f98538" />
      <path d="M14 19h3m6 0h3" stroke="#492341" strokeWidth="4" />
    </g>,
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40">
      {icon[index]}
      <path d="M10 11h5" stroke="white" strokeWidth="3" />
    </svg>
  );
}
function DragonArt({ rank }: { rank: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 64"
      shapeRendering="crispEdges"
      className="dragon-art"
    >
      <ellipse cx="39" cy="58" rx="29" ry="4" fill="#16051e" />
      {!rank ? (
        <>
          <path
            fill="#ffeab7"
            d="M33 9h13v6h5v7h5v9h4v17h-6v7H26v-7h-6V31h4v-9h5v-7h4Z"
          />
          <path fill="#d43987" d="M21 32h8v5h8v-5h8v5h8v-5h6v9H21Z" />
        </>
      ) : (
        <>
          <path
            fill={rank >= 10 ? "#fbc25e" : "#be72dd"}
            d="M8 23h11v12h8V14h7v7h17v-9h6v13h7v15h-8v15H23v-5H12v-8H7Z"
          />
          {rank >= 4 && (
            <path fill="#fd72b8" d="M21 43H3V26h6V14h8v9h6v8h6v17h-8Z" />
          )}
          <path
            fill="#fff3cf"
            d="M34 38h24v6H47v11H33ZM28 55h8v3h-8zm15 0h8v3h-8z"
          />
          <path fill="#301730" d="M36 27h5v7h-5zm18 0h5v7h-5z" />
          <path fill="#ff70a6" d="M30 34h5v3h-5z" />
          {rank === 10 && (
            <path fill="#fff7cc" d="M33 3h4v5h5V2h5v6h5V3h4v12H33Z" />
          )}
        </>
      )}
    </svg>
  );
}
export function Targets({ g, act, open }: Props) {
  const e = g.events,
    x = local(g),
    season = ev.seasons.findIndex((k) => k === g.season),
    stage = ev.sourStage(g);
  const names = {
    sun: x("Sun drop", "Gota solar"),
    storm: x("Storm piece", "Gota de tormenta"),
    link: x("Chain", "Cadena"),
    sour: x("Sour drop · risk of loss", "Gota agria · riesgo de pérdida"),
    festival: season < 0 ? "" : pair(g, ev.souvenirs[season]),
  };
  return (
    <>
      {!!stage && !g.settings.gentle && !e.ceasefire && e.truceEnd <= g.now && (
        <div className={"sour-air air" + stage} />
      )}
      {!!sky(g, 48) && (
        <button
          className="tiny-dragon"
          aria-label={x("Sugar dragon", "Dragón de azúcar")}
          onClick={() => open("dragon")}
        >
          <DragonArt rank={e.rank} />
        </button>
      )}
      <div className="puff-rails">
        {e.puffs.map((p, i) => {
          const label =
            (p.pearl ? x("Pearl", "Perla") : x("Puff", "Nube")) +
            " · " +
            show(g, p.stored) +
            " + " +
            (p.pearl ? "100%" : "10%") +
            " · " +
            x("Taps: ", "Toques: ") +
            p.hp;
          return (
            <button
              key={p.id}
              style={{
                [i % 2 ? "right" : "left"]: 1,
                top: Math.floor(i / 2) * 20 + "%",
              }}
              className={"sour-puff" + (p.pearl ? " pearl" : "")}
              title={label}
              aria-label={label}
              onClick={() => act(() => ev.puffTap(g, p.id))}
            >
              {p.hp}
            </button>
          );
        })}
      </div>
      <div className={"drop-field" + (g.settings.reduced ? " still" : "")}>
        {e.drops.map((d) => {
          const label =
            names[d.kind] +
            (d.kind === "link" ? " " + d.index + "/7" : "") +
            " · " +
            (d.left / 1000).toFixed(2) +
            "s";
          return (
            <button
              key={d.id}
              className={
                "event-drop " + d.kind + (d.left <= 3000 ? " urgent" : "")
              }
              aria-label={label}
              title={label}
              onClick={(event) => {
                const next =
                  event.currentTarget.nextElementSibling ||
                  event.currentTarget.previousElementSibling;
                if (!event.detail && next instanceof HTMLElement) next.focus();
                act(() => ev.catchDrop(g, d.id));
              }}
            >
              {d.kind === "festival" ? (
                <Parcel index={season} />
              ) : (
                <img alt="" src="./assets/candy.png" />
              )}
              <span>
                {d.kind === "link" ? d.index + "/7 · " : ""}
                {seconds(d.left)}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Dragon({ g, act }: Props) {
  const e = g.events,
    x = local(g),
    cost = ev.trainingCost(g),
    m = cost.machine;
  const price =
    show(g, cost.candies) +
    x(" candies", " dulces") +
    (m >= 0
      ? " + " + cost.units + " × " + x(producers[m].name, producerEs[m])
      : "");
  const labels = [
    x("Production", "Producción"),
    x("Taps", "Toques"),
    x("Garden growth", "Crecimiento"),
    x("Drop frequency", "Frecuencia de gotas"),
  ];
  return (
    <>
      <div className="game-heading" role="heading" aria-level={3}>
        {x("Sugar dragon", "Dragón de azúcar")} · {e.rank}/10
      </div>
      <DragonArt rank={e.rank} />
      {!sky(g, 48) ? (
        <div className="game-description">
          {x("Unlock the egg in Legacy.", "Desbloquea el huevo en Legado.")}
        </div>
      ) : (
        <>
          {e.rank < 10 && (
            <button
              disabled={
                new Decimal(g.bank).lt(cost.candies) ||
                (m >= 0 && g.owned[m] < cost.units)
              }
              onClick={async () => {
                if (
                  await ask(
                    g,
                    x("Consume forever: ", "Consumir para siempre: ") +
                      price +
                      "?",
                  )
                )
                  act(() => ev.trainDragon(g));
              }}
            >
              {!e.rank ? x("Hatch", "Abrir") : x("Train", "Entrenar")} · {price}
            </button>
          )}
          {!!e.rank && (
            <>
              <button
                disabled={e.petTime > g.now}
                onClick={() => act(() => ev.petDragon(g))}
              >
                {x("Pet", "Acariciar")} · {e.treats.length}/5{" "}
                {e.petTime > g.now && seconds(e.petTime - g.now)}
              </button>
              <div className="game-description">
                {e.treats.map((i) => pair(g, ev.treats[i])).join(" · ")}
              </div>
              <div className="game-subheading" role="heading" aria-level={4}>
                {x(
                  "Choose an aura · two at rank 10",
                  "Elige un aura · dos en el rango 10",
                )}
              </div>
              {labels.map((name, i) => (
                <button
                  key={i}
                  disabled={e.rank <= i}
                  aria-pressed={e.auras.includes(i)}
                  onClick={() =>
                    act(() => command(g, { type: "equip", index: i }))
                  }
                >
                  {e.auras.includes(i) ? "✓ " : ""}
                  {name} +
                  {show(g, [10, 25, 20, 15][i] * (1 + sky(g, 49, 55) * 0.1))}%{" "}
                  {e.rank <= i && " · " + x("Rank ", "Rango ") + (i + 1)}
                </button>
              ))}
            </>
          )}
        </>
      )}
    </>
  );
}
function Tasks({ g, act }: Props) {
  const x = local(g),
    e = g.events;
  return (
    <>
      <div className="game-heading" role="heading" aria-level={3}>
        {x("The parcel desk", "Mostrador de paquetes")}
      </div>
      <div className="game-description">
        {x(
          "Local midnight · week starts Monday. No streak required. Collecting a reward ends clean challenge eligibility this batch.",
          "Medianoche local · la semana empieza el lunes. Sin rachas. Cobrar un premio anula los desafíos limpios de esta tanda.",
        )}
      </div>
      {g.fresh && (
        <div className="game-description">
          {x(
            "Rewards suspended in Fresh Batch.",
            "Premios suspendidos en Tanda nueva.",
          )}
        </div>
      )}
      {(["daily", "weekly", "present"] as const).map((slot, i) => {
        const m = slot === "present" ? null : e[slot],
          key = m?.key || e.daily.key,
          claimed = e.claims[slot] >= key;
        const progress = m ? ev.missionProgress(g, m) : 1;
        return (
          <div className="event-card" key={slot}>
            <b>
              {
                [
                  x("Daily", "Diario"),
                  x("Weekly", "Semanal"),
                  x("Present", "Regalo"),
                ][i]
              }
            </b>{" "}
            · {key}
            {m && (
              <div className="game-description">
                {pair(g, ev.missions[m.metric as keyof typeof ev.missions])} ·{" "}
                {Math.min(m.goal, progress)}/{m.goal}{" "}
                <progress max={m.goal || 1} value={progress} />
              </div>
            )}
            <button
              disabled={g.fresh || claimed || (!!m && progress < m.goal)}
              onClick={() => act(() => command(g, { type: "claim", slot }))}
            >
              {claimed
                ? x("Collected", "Recibido")
                : x("Claim +", "Cobrar +") + show(g, ev.taskReward(g, slot))}
            </button>
          </div>
        );
      })}
    </>
  );
}

function Postcard({ id }: { id: number }) {
  const hue = id * 31;
  return (
    <svg viewBox="0 0 104 61" className="postcard" aria-hidden="true">
      <rect width="104" height="61" fill={"hsl(" + hue + " 64% 67%)"} />
      <circle cx={19 + id * 5} cy={10 + (id % 4) * 4} r="9" fill="#fff1be" />
      <path
        d={"M0 41 L" + (10 + id * 4) + " 16 64 36 81 19 104 33V61H0Z"}
        fill={"hsl(" + (hue + 38) + " 32% 40%)"}
      />
      <path
        d={"M0 49 L" + (22 + id * 5) + " 36 104 48V61H0Z"}
        fill={"hsl(" + (hue + 60) + " 39% 23%)"}
      />
      {[0, 1, 2, 3].slice(0, 1 + (id % 4)).map((i) => (
        <g
          key={i}
          transform={
            "translate(" + (9 + i * 21) + " " + (39 + ((id + i) % 4)) + ")"
          }
        >
          <path d="M0 1 8-7 16 1V10H0Z" fill="#ffd4bd" />
          <path d="M0 1H16L8-7Z" fill="#b44568" />
          <path d="M4 4H7V8H4ZM10 4H13V8H10Z" fill="#7e3a70" />
        </g>
      ))}
      <path
        d="M84 6h14v15H84z"
        fill="none"
        stroke="#fffad9"
        strokeDasharray="2 1"
        strokeWidth="2"
      />
    </svg>
  );
}
function Orders({ g, act }: Props) {
  const x = local(g),
    e = g.events,
    [mix, setMix] = useState("");
  if (!g.owned[4])
    return (
      <div className="game-description">
        {x(
          "A Ribbon Press opens the delivery desk.",
          "Una prensa de cintas abre el mostrador de entregas.",
        )}
      </div>
    );
  const recipe = ev.recipes.findIndex((r) => r[0] === mix);
  const stock = (id: number, q = 1) =>
    ev
      .needs(id, q)
      .map((n, k) => (n ? n + " " + pair(g, ev.ingredients[k]) : ""))
      .filter(Boolean)
      .join(" · ");
  const short = (seq: string) =>
    seq
      .split("")
      .map((n) => pair(g, ev.ingredients[Number(n)]))
      .join(" → ");
  const canMake = (id: number, q = 1) =>
    id >= 0 && ev.needs(id, q).every((n, k) => e.stock[k] >= n);
  return (
    <>
      <div className="game-heading" role="heading" aria-level={3}>
        {x("Ribbon Press · recipe book", "Prensa de cintas · recetario")} ·{" "}
        {e.learned.length}/12
      </div>
      <div className="game-description">
        {x(
          "The press supplies one of each every 30 active seconds. Terraces, pullers and quarries speed up berry, mint and citrus by 10% each, up to 5×.",
          "La prensa da uno de cada tipo cada 30 segundos de juego. Terrazas, estiradores y canteras aceleran baya, menta y cítrico un 10 % cada uno, hasta ×5.",
        )}
      </div>
      <div className="ingredient-grid">
        {ev.ingredients.map((p, i) => (
          <button
            key={i}
            disabled={mix.length >= 3}
            onClick={() => setMix(mix + i)}
          >
            <b>
              {pair(g, p)} ×{e.stock[i]}
            </b>
            <br />
            +1 · {seconds(ev.productionPeriods(g)[i] * (1 - e.carries[i]))}
          </button>
        ))}
      </div>
      <div className="event-card">
        {short(mix) ||
          x(
            "Choose three ingredients in order.",
            "Elige tres ingredientes en orden.",
          )}
        {mix.length === 3 &&
          (recipe < 0 ? (
            <div className="game-description">
              {x(
                "No match. Nothing spent.",
                "Sin coincidencia. No se ha gastado nada.",
              )}
            </div>
          ) : (
            <div className="game-description">
              {e.learned.includes(recipe)
                ? pair(g, ev.recipes[recipe].slice(1))
                : x("New recipe!", "¡Nueva receta!")}{" "}
              · −{stock(recipe)}
            </div>
          ))}
        <button
          disabled={!canMake(recipe)}
          onClick={() =>
            act(() => {
              if (ev.craft(g, mix)) setMix("");
            })
          }
        >
          {x("Mix", "Mezclar")}
        </button>
        <button onClick={() => setMix("")}>{x("Clear", "Borrar")}</button>
        <details>
          <summary>{x("Recipe hints", "Pistas de recetas")}</summary>
          {ev.recipes.map(([seq, en, es], i) => (
            <button key={i} onClick={() => setMix(seq)}>
              {e.learned.includes(i) ? x(en, es) : "?"} · {short(seq)}
            </button>
          ))}
        </details>
      </div>
      <div className="game-heading" role="heading" aria-level={3}>
        {x("Delivery tickets", "Pedidos")}
      </div>
      <div className="game-description">
        {x(
          "Mix a recipe once to learn it. Delivery makes fresh batches from stock. Three deliveries complete a route.",
          "Mezcla una receta para aprenderla. Cada entrega usa ingredientes nuevos. Tres entregas completan la ruta.",
        )}
      </div>
      {e.tickets.map(({ recipe: id, quantity: q, route: r }, index) => {
        const [seq, en, es] = ev.recipes[id],
          learned = e.learned.includes(id),
          cost = ev.orderCost(q);
        return (
          <div className="event-card" key={index}>
            <b>
              {pair(g, ev.routes[r])} {e.routeSteps[r]}/3 · {q} × {x(en, es)}
            </b>
            <div className="game-description">
              {stock(id, q)} + {show(g, cost)} {x("candies", "dulces")} → +
              {show(g, ev.orderReward(g, q))}
            </div>
            {!learned ? (
              <button onClick={() => setMix(seq)}>
                {x("Load hint", "Usar pista")} · {short(seq)}
              </button>
            ) : (
              <button
                disabled={!canMake(id, q) || new Decimal(g.bank).lt(cost)}
                onClick={() => act(() => ev.deliver(g, index))}
              >
                {x("Deliver", "Entregar")}
              </button>
            )}
            <button onClick={() => act(() => ev.deliver(g, index, true))}>
              {x("Reroll free", "Cambiar gratis")}
            </button>
          </div>
        );
      })}
      <details>
        <summary>
          {x(
            "Postcards · +1% per destination outside Fresh Batch",
            "Postales · +1 % por destino fuera de Tanda nueva",
          )}{" "}
          · {e.postcards.filter(Boolean).length}/12
        </summary>
        <div className="ev-album">
          {ev.routes.map((r, i) => (
            <div className="event-card" key={i}>
              <Postcard id={i} />
              <b>
                {pair(g, r)} ×{e.postcards[i]}
              </b>
              <div className="game-description">{e.routeSteps[i]}/3</div>
              {!!e.postcards[i] && x(r[2], r[3])}
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
function Festival({ g, act }: Props) {
  const e = g.events,
    x = local(g),
    i = ev.seasons.findIndex((k) => k === g.season);
  return (
    <>
      <div className="game-heading" role="heading" aria-level={3}>
        {ev.seasonName(g)}
      </div>
      {i >= 0 && (
        <>
          <div className="fest-collection">
            {Array.from({ length: 10 }, (_, id) => (
              <div
                key={id}
                style={{
                  opacity: e.collection.includes(id) ? 1 : 0.2,
                  filter: "hue-rotate(" + id * 14 + "deg)",
                }}
              >
                <Parcel index={i} />
              </div>
            ))}
          </div>
          <div className="game-description">
            {
              [
                x(
                  "Help Pip fly the sled! Gift maker upgrades add 10% per level to sled rewards.",
                  "¡Ayuda a Pip a pilotar el trineo! Cada nivel del fabricante aumenta los regalos un 10 %.",
                ),
                x(
                  "Each heart adds 10% to heart rewards this festival.",
                  "Cada corazón añade un 10 % a los premios de este festival.",
                ),
                x(
                  "Find eggs in the air, in puffs and sometimes in mature crops.",
                  "Hay huevos en el aire, en nubes y a veces en cosechas maduras.",
                ),
                x(
                  "Each mask grants 10% off machines for 35 seconds.",
                  "Cada máscara da un 10 % de descuento en máquinas durante 35 segundos.",
                ),
                x(
                  "Collect lanterns in the sky and from sour puffs.",
                  "Recoge faroles del cielo y de las nubes agrias.",
                ),
              ][i]
            }
          </div>
          {i === 0 && !g.fresh && (
            <button
              disabled={
                e.sleigh >= 10 || new Decimal(g.bank).lt(ev.sleighCost(g))
              }
              onClick={() => act(() => ev.upgradeSleigh(g))}
            >
              {x("Gift maker", "Fabricante")} {e.sleigh}/10 ·{" "}
              {show(g, ev.sleighCost(g))}
            </button>
          )}
          <div className="game-description">
            {x("Collectibles this visit", "Colección de esta visita")}{" "}
            {e.collection.length}/10 ·{" "}
            {x("Lifetime finds", "Hallazgos totales")}{" "}
            {g.life[g.season + ".drops"] || 0} ·{" "}
            {x(
              "Each find unlocks a store recipe, up to ten.",
              "Cada hallazgo desbloquea una receta en la tienda, hasta diez.",
            )}
          </div>
        </>
      )}
      {sky(g, 42) ? (
        <>
          <div className="game-description">
            {x(
              "Switch for 24 hours. Replaces the current festival and starts a new collection.",
              "Cambiar durante 24 horas. Sustituye el festival actual y comienza otra colección.",
            )}{" "}
            {e.seasonEnd > g.now &&
              new Date(e.seasonEnd).toLocaleString(g.settings.lang)}
          </div>
          {ev.seasons.map((id) => (
            <button
              key={id}
              disabled={id === g.season}
              onClick={() => act(() => ev.switchSeason(g, id))}
            >
              {ev.seasonName(g, id)}
            </button>
          ))}
        </>
      ) : (
        <div className="game-description">
          {x(
            "Unlock festival switching in Legacy.",
            "Desbloquea el cambio de festival en Legado.",
          )}
        </div>
      )}
    </>
  );
}
export function EventsView(props: Props & { page: string }) {
  const { g, open, page, act } = props,
    e = g.events,
    x = local(g),
    stage = ev.sourStage(g);
  return (
    <div className="event-book">
      <div role="navigation" className="game-nav">
        {[
          ["events", "Festivals", "Festivales"],
          ["tasks", "Tasks", "Tareas"],
          ["dragon", "Dragon", "Dragón"],
          ["orders", "Orders", "Pedidos"],
        ].map(
          ([id, en, es]) =>
            (id !== "orders" || !!g.owned[4]) && (
              <button
                key={id}
                aria-pressed={page === id}
                onClick={() => open(id)}
              >
                {x(en, es)}
              </button>
            ),
        )}
      </div>
      {page === "orders" ? (
        <Orders {...props} />
      ) : page === "tasks" ? (
        <Tasks {...props} />
      ) : page === "dragon" ? (
        <Dragon {...props} />
      ) : (
        <>
          <Festival {...props} />
          <div className="game-heading" role="heading" aria-level={3}>
            {x("Sun drops", "Gotas solares")}
          </div>
          <div className="game-description">
            {x(
              "Catch gold sweets before the timer runs out. Use Tab and Enter to collect a storm. Different boosts multiply; repeats extend up to three durations.",
              "Atrapa dulces dorados antes de que se acabe el tiempo. Usa Tab e Intro en tormentas. Las mejoras distintas se multiplican; las repetidas duran hasta el triple.",
            )}
          </div>
          {!!stage && (
            <div className="event-card">
              <div className="game-heading" role="heading" aria-level={3}>
                {x("Sour weather", "Tiempo agrio")} · {stage}/3
              </div>
              <div className="game-description">
                {x(
                  "Green drops risk losses. Tap a puff three times for its 2% share of output plus 10% (pearl: +100%). Peace returns stored candy without bonus and stops sour spawns.",
                  "Las gotas verdes conllevan riesgos. Toca tres veces cada nube para recuperar su 2 % más un 10 % (perla: +100 %). La paz devuelve la reserva sin bono y detiene las apariciones agrias.",
                )}
              </div>
              {!e.ceasefire && (
                <button
                  disabled={
                    e.truceEnd > g.now ||
                    new Decimal(g.bank).lt(ev.peaceCost(g, false))
                  }
                  onClick={() => act(() => ev.peace(g, false))}
                >
                  {x("Truce", "Tregua")} ·{" "}
                  {e.truceEnd > g.now
                    ? seconds(e.truceEnd - g.now)
                    : "30 min · " + show(g, ev.peaceCost(g, false))}
                </button>
              )}
              <button
                disabled={
                  !e.ceasefire && new Decimal(g.bank).lt(ev.peaceCost(g, true))
                }
                onClick={() => act(() => ev.peace(g, true))}
              >
                {e.ceasefire
                  ? x("Resume", "Reanudar")
                  : x("Ceasefire", "Alto el fuego") +
                    " · " +
                    show(g, ev.peaceCost(g, true))}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
