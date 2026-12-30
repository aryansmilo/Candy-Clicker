import "./style.css";
import { createRoot } from "react-dom/client";
import {
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  type CSSProperties,
} from "react";
import D from "decimal.js";
import { type Game, type Props, t, notify, initial } from "./state";
import { command } from "./commands";
import { ask } from "./confirmation";
import { acquire, storage, load, encode } from "./save";
import { advance, recalc, rename } from "./engine";
import { Strips, Store, num } from "./Store";
import { candy, Frost, Icon, burst, pop, texture } from "./art";
import { Targets, Headline, EventsView } from "./EventsView";
import { crystalsUnlocked, crystalSummary } from "./activities";
import { ActivitiesView } from "./ActivitiesView";
import { Menus } from "./Menus";
import { glaze } from "./catalog";
import "./typography.css";

const pages: Record<string, [string, string]> = {
  options: ["Options", "Opciones"],
  stats: ["Stats", "Datos"],
  info: ["Info", "Info"],
  legacy: ["Legacy", "Legado"],
  rename: ["Shop name", "Nombre de tienda"],
  language: ["Change language", "Cambiar idioma"],
  events: ["Festivals & events", "Fiestas y eventos"],
  tasks: ["Goals", "Objetivos"],
  dragon: ["Sugar dragon", "Dragón de azúcar"],
  orders: ["Orders & routes", "Pedidos y rutas"],
  crystals: ["Sugar crystals", "Cristales de azúcar"],
  garden: ["Patchwork Garden", "Jardín de retales"],
  market: ["Praline Exchange", "Bolsa de praliné"],
  aroma: ["Blending Room", "Sala de mezclas"],
  lab: ["Spellbook", "Grimorio"],
  maker: ["Candy maker", "Confitero"],
  history: ["Notifications", "Notificaciones"],
  backup: ["Save & transfer", "Guardar y transferir"],
  sky: ["Sky map", "Mapa celeste"],
};
const title = (g: Game, k: string) =>
  t(g, ...(pages[k] ?? (["Details", "Detalles"] as [string, string])));
const game = initial();
let mono = performance.now(),
  real = Date.now(),
  hidden = document.hidden,
  page = "",
  tab = "play",
  last = 0,
  dirty = false;
const mobile = matchMedia("(max-width: 800px), (max-height: 490px)");
function settle() {
  const wall = Date.now(),
    stamp = performance.now();
  if (storage.writer) {
    const sleep = hidden || game.settings.sleep || wall - real > 30000;
    const elapsed = sleep
      ? Math.max(0, wall - game.now)
      : Math.max(0, stamp - mono);
    if (elapsed)
      advance(
        game,
        elapsed,
        sleep,
        !!page || (mobile.matches && tab !== "play"),
      );
  }
  mono = stamp;
  real = wall;
}
function commit() {
  if (!storage.writer) return;
  settle();
  command(game, { type: "save" });
  last = performance.now();
  dirty = false;
}
function Toasts({ g, open }: Props) {
  const [closed, dismiss] = useState<number[]>([]);
  const visible = g.notes.filter(
    (n) =>
      !closed.includes(n.id) &&
      g.now - n.time < (g.settings.short ? 3500 : 10000),
  );
  return (
    <div className="toasts" role="status">
      {visible.length > 1 && (
        <button
          className="all"
          onClick={() => dismiss(g.notes.map((n) => n.id))}
        >
          {t(g, "Dismiss all", "Cerrar todo")}
        </button>
      )}
      {visible.length > 2 && (
        <button onClick={() => open("history")}>
          +{visible.length - 2} · {title(g, "history")}
        </button>
      )}
      {visible.slice(-2).map((n) => (
        <div className="toast" key={n.id}>
          {n.title.includes("Back") || n.title.includes("copia") ? (
            <Icon i={20} />
          ) : (
            <img src={candy} />
          )}
          <button className="message" onClick={() => open("history")}>
            <strong>{n.title}</strong>
            <small>{n.body}</small>
          </button>
          <button
            className="close"
            aria-label={t(g, "Dismiss", "Cerrar") + " " + n.title}
            onClick={() => dismiss([...closed.slice(-99), n.id])}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
function Rename({ g, act, open }: Props) {
  const [name, set] = useState(g.name);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act(() => rename(g, name));
        open("");
      }}
    >
      <input
        autoFocus
        maxLength={32}
        aria-label={title(g, "rename")}
        value={name}
        onFocus={(e) => e.target.select()}
        onChange={(e) => set(e.target.value)}
      />
      <button disabled={!name.trim()}>{t(g, "Confirm", "Confirmar")}</button>
      <button
        type="button"
        onClick={() =>
          set(
            ["Poppy", "Luna", "Rose", "Alba", "Nova"][
              Math.floor(Math.random() * 5)
            ] + t(g, "'s Candy Shop", " · Dulcería"),
          )
        }
      >
        {t(g, "Random", "Azar")}
      </button>
      <button type="button" onClick={() => open("")}>
        {t(g, "Cancel", "Cancelar")}
      </button>
    </form>
  );
}
function Modal(props: Props & { page: string }) {
  const ref = useRef<HTMLDialogElement>(null),
    { g, page, open } = props;
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={"panel " + (page === "rename" ? "narrow" : "")}
      aria-labelledby="panel-title"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          open("");
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        open("");
      }}
    >
      <div className="modal-header">
        <div
          className="modal-title"
          role="heading"
          aria-level={2}
          id="panel-title"
        >
          {title(g, page)}
        </div>
        <button aria-label={t(g, "Close", "Cerrar")} onClick={() => open("")}>
          ×
        </button>
      </div>
      <div className="body" key={page}>
        {page === "rename" ? (
          <Rename {...props} />
        ) : ["garden", "lab", "aroma", "market", "crystals"].includes(page) ? (
          <ActivitiesView {...props} />
        ) : ["events", "orders", "tasks", "dragon"].includes(page) ? (
          <EventsView {...props} />
        ) : (
          <Menus {...props} />
        )}
      </div>
    </dialog>
  );
}
function App() {
  const [, refresh] = useState(0),
    render = () => refresh((v) => v + 1),
    g = game,
    s = g.settings;
  function act(fn: () => void) {
    if (!storage.writer) return;
    settle();
    const claimed = JSON.stringify(g.events.claims);
    fn();
    recalc(g);
    dirty = true;
    if (claimed !== JSON.stringify(g.events.claims)) commit();
    render();
  }
  function open(k: string) {
    if (!command(g, { type: "navigate", page: k })) return;
    settle();
    page = k;
    render();
  }
  const props = { g, act, open };
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("input,select,textarea,[contenteditable]")
      )
        return;
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (["s", "o"].includes(k)) {
          e.preventDefault();
          if (k === "o") open("backup");
          else {
            commit();
            if (storage.saved && !storage.error && storage.writer)
              notify(g, t(g, "Saved", "Guardado"), g.name);
          }
          render();
        }
      }
    }
    function visibility() {
      settle();
      hidden = document.hidden;
      if (hidden) commit();
      render();
    }
    function warn(e: BeforeUnloadEvent) {
      if (g.settings.warn && storage.writer) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    document.addEventListener("keydown", keys);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", commit);

    window.addEventListener("beforeunload", warn);
    const timer = setInterval(() => {
      if (document.hidden) return;
      settle();
      if (storage.writer) {
        if (s.reminders && g.now - g.reminded >= 86400000) {
          notify(
            g,
            t(g, "Back up your save!", "Haz una copia"),
            t(
              g,
              "Export your progress in Options.",
              "Exporta tu progreso en Opciones.",
            ),
          );
          g.reminded = g.now;
        }
        if (
          performance.now() - last > 60000 ||
          (dirty && performance.now() - last > 2500)
        )
          commit();
      }
      if (standalone)
        document.title = num(g, new D(g.bank).floor()) + " · Candy Clicker";
      render();
    }, 250);
    return () => {
      clearInterval(timer);
      document.removeEventListener("keydown", keys);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", commit);

      window.removeEventListener("beforeunload", warn);
    };
  }, [s]);
  useEffect(() => {
    host.lang = s.lang;
    if (standalone) document.documentElement.lang = s.lang;
  }, [s.lang]);
  const total = new D(g.bank).floor(),
    bank =
      num(g, total) +
      " " +
      (total.eq(1) ? t(g, "candy", "dulce") : t(g, "candies", "dulces"));
  function menu(k: string) {
    return (
      <button className="bevel" onClick={() => open(k)}>
        {title(g, k)}
      </button>
    );
  }
  const theme = ["#ff8ebb", "#6ed6ff", "#d486fc", "#ffc58f"][s.theme];
  return (
    <div
      className={[
        "game",
        tab + "Tab",
        s.contrast ? "contrast" : "",
        s.reduced || !s.quality ? "reduced" : "",
        s.font ? "alternate-font" : "",
        s.filters ? "" : "plain",
        s.frames ? "" : "unframed",
      ].join(" ")}
      style={
        {
          "--accent": g.addons.find((a) => a.enabled)?.color || theme,
          "--wall": s.wall * 74 + "deg",
          "--skin": s.skin * 46 + "deg",
        } as CSSProperties
      }
    >
      <div className="utility">
        <div className="game-title" role="heading" aria-level={1}>
          Candy Clicker
        </div>
        <div className="mobile-total" title={g.bank}>
          {bank}
        </div>
        <button onClick={() => open("language")}>{title(g, "language")}</button>
      </div>
      {(!storage.writer || storage.error || storage.warn) && (
        <div className="warning">
          {!storage.writer ? (
            <button onClick={take}>
              {t(g, "Read only · Take over", "Solo lectura · Tomar control")}
            </button>
          ) : (
            <button onClick={() => open("backup")}>
              {storage.error
                ? t(g, "Save failed — export now", "Error al guardar — exporta")
                : t(
                    g,
                    "Check backup / storage",
                    "Revisar copia y almacenamiento",
                  )}
            </button>
          )}
        </div>
      )}
      <div className="game-layout" role="main">
        <div className={g.events.drops.length ? "play has-drops" : "play"}>
          <Frost quality={s.quality} />
          <div className="glow" />
          <div className="rays" />
          <div className={"counters " + (bank.length > 16 ? "long" : "")}>
            <button onClick={() => open("rename")}>{g.name}</button>
            <div
              className="game-counter"
              title={g.bank}
              aria-live={s.reader ? "polite" : "off"}
            >
              {bank}
            </div>
            <div className="game-rate" title={g.effective}>
              {t(g, "per second: ", "por segundo: ")}
              {num(g, g.effective)}
            </div>
          </div>
          <div className="sprite">
            <button
              id="candy"
              aria-label={t(g, "Make candy", "Hacer dulce")}
              onKeyDown={(e) => {
                if (e.repeat && [" ", "Enter"].includes(e.key))
                  e.preventDefault();
              }}
              onClick={async (e) => {
                const el = e.currentTarget,
                  rect = el.getBoundingClientRect();
                if (g.shield) {
                  if (
                    await ask(
                      g,
                      t(
                        g,
                        "Break the glaze shield? No candy from this tap.",
                        "¿Romper el escudo? Este toque no da dulces.",
                      ),
                    )
                  )
                    act(() => {
                      g.shield = false;
                    });
                  return;
                }
                act(() => {
                  const value = String(command(g, { type: "click" }));
                  pop(g);
                  burst(
                    g,
                    e.detail ? e.clientX : rect.x + rect.width / 2,
                    e.detail ? e.clientY : rect.y + rect.height / 2,
                    "+" + num(g, value),
                  );
                  if (
                    s.squash &&
                    !s.reduced &&
                    !matchMedia("(prefers-reduced-motion:reduce)").matches
                  )
                    el.animate(
                      [
                        { transform: "scale(1)" },
                        { transform: "scale(1.035,.93)" },
                        { transform: "scale(.99,1.02)" },
                        { transform: "scale(1)" },
                      ],
                      { duration: 210 },
                    );
                });
              }}
            >
              <img draggable="false" src={candy} alt="" />
            </button>
            {s.cursors && (
              <div className="hands">
                {Array.from({ length: Math.min(12, g.owned[0]) }, (_, i) => (
                  <span
                    key={i}
                    style={{ transform: "rotate(" + (-12 + i * 137) + "deg)" }}
                  >
                    <Icon i={0} size={31} />
                  </span>
                ))}
              </div>
            )}
          </div>
          <Targets {...props} />
          <div className="buffs">
            {g.buffs.map((b) => (
              <button
                key={b.id}
                title={
                  b.name +
                  " ×" +
                  b.factor +
                  " · " +
                  ((b.end - g.now) / 1000).toFixed(2) +
                  "s"
                }
                onClick={() => open("info")}
              >
                {b.name} {Math.ceil((b.end - g.now) / 1000)}s
              </button>
            ))}
          </div>
          {crystalsUnlocked(g) && (
            <button className="crystal" onClick={() => open("crystals")}>
              {crystalSummary(g)}
            </button>
          )}
          {s.glaze && (
            <div
              className="glaze"
              style={{
                height: Math.min(12, 1.2 + glaze(g) / 100) + "%",
                filter: "hue-rotate(" + s.flavor * 137 + "deg)",
              }}
            />
          )}
        </div>
        <div className="rail vertical" />
        <div className="workshop">
          <div className="toolbar">
            <div>
              {menu("options")}
              {menu("stats")}
            </div>
            <Headline {...props} />
            <div>
              {menu("info")}
              {menu("legacy")}
            </div>
          </div>
          <div className="rail" />
          <div className="gap" />
          <div className="rail" />
          <Strips {...props} />
        </div>
        <div className="rail vertical" />
        <Store {...props} />
      </div>
      <div role="navigation" className="game-nav">
        {["play", "workshop", "store", "more"].map((k, i) => (
          <button
            key={k}
            aria-pressed={tab === k}
            onClick={() => {
              settle();
              if (i === 3) open("info");
              else {
                tab = k;
                render();
              }
            }}
          >
            {t(
              g,
              ["Play", "Workshop", "Store", "More"][i],
              ["Jugar", "Taller", "Tienda", "Más"][i],
            )}
          </button>
        ))}
      </div>
      <canvas id="sparks" />
      <Toasts {...props} />
      {page && <Modal {...props} page={page} />}
    </div>
  );
}
const host = document.getElementById("candy-clicker-game")!;
const standalone = document.documentElement.hasAttribute(
  "data-candy-clicker-document",
);
texture(host);
const root = createRoot(host);
const take = acquire(
  (handoff) => {
    Object.assign(game, load(Date.now(), handoff));
    mono = performance.now();
    real = Date.now();
    if (storage.writer && !storage.warn) commit();
    root.render(<App />);
  },
  () => {
    commit();
    return encode(game);
  },
);
