import { useRef, useState } from "react";
import { ask } from "./confirmation";
import { initial, sky, t, fmt, type Props, type Game } from "./state";
import {
  addon,
  code,
  decode,
  encode,
  limit,
  replaceGame,
  restore,
  save,
  storage,
} from "./save";
import { exported, setWall } from "./catalog";
import { advance, recalc } from "./engine";

type SwitchKey = {
  [K in keyof Game["settings"]]: Game["settings"][K] extends boolean
    ? K
    : never;
}[keyof Game["settings"]];
type Toggle = [SwitchKey, string, string];
const audio: Toggle[] = [
  ["mute", "Mute all sounds", "Silenciar todo"],
  ["alternate", "Alternate click sound", "Sonido alternativo al tocar"],
];
const graphics: Toggle[] = [
  ["quality", "High visual quality", "Alta calidad visual"],
  ["filters", "Glow and color filters", "Brillo y filtros de color"],
  ["particles", "Sparkle particles", "Partículas brillantes"],
  ["numbers", "Floating numbers", "Números flotantes"],
  ["glaze", "Show glaze", "Mostrar glaseado"],
  ["cursors", "Orbiting cursors", "Cursores orbitales"],
  ["squash", "Candy bounce", "Rebote del caramelo"],
  ["frames", "Badge frames", "Marcos de medallas"],
  ["named", "Named helpers", "Ayudantes con nombre"],
  ["gentle", "Gentle sour weather", "Tiempo ácido suave"],
];
const controls: Toggle[] = [
  ["font", "Alternate font", "Fuente alternativa"],
  ["compact", "Compact numbers", "Números compactos"],
  ["reduced", "Reduce motion", "Reducir movimiento"],
  ["contrast", "High contrast", "Alto contraste"],
  ["reader", "Screen reader mode", "Modo lector de pantalla"],
  ["short", "Shorter notifications", "Avisos más breves"],
  ["reminders", "Backup reminders", "Recordatorios de copias"],
  ["warn", "Warn before closing", "Avisar al cerrar"],
  ["extra", "Extra machine controls", "Controles adicionales de máquinas"],
  [
    "confirmCrystal",
    "Confirm crystal spending",
    "Confirmar gasto de cristales",
  ],
  ["sleep", "Sleep mode", "Modo de reposo"],
];
const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,215px),1fr))",
  gap: "5px 12px",
  margin: "8px 0",
};
const row = {
  display: "flex",
  flexWrap: "wrap",
  gap: "6px",
  alignItems: "center",
  margin: "8px 0",
} as const;
const date = (g: Game, time: number) =>
  new Date(time).toLocaleString(g.settings.lang === "es" ? "es-ES" : "en-US");

function Language({ g, act }: Props) {
  return (
    <div style={row}>
      {(["en", "es"] as const).map((lang, i) => (
        <button
          key={lang}
          lang={lang}
          aria-pressed={g.settings.lang === lang}
          onClick={() =>
            act(() => {
              g.settings.lang = lang;
            })
          }
        >
          {g.settings.lang === lang ? "✓ " : ""}
          {i ? "Español" : "English"}
        </button>
      ))}
    </div>
  );
}

function Addons({ g, act }: Props) {
  const tr = (en: string, es: string) => t(g, en, es);
  const [id, setId] = useState("local.bonbon");
  const [color, setColor] = useState("#e982b2");
  const entry = { id, color, enabled: true };
  const valid =
    addon(entry) && g.addons.length < 12 && !g.addons.some((a) => a.id === id);
  return (
    <details>
      <summary>
        {tr("Local color add-ons", "Complementos locales de color")} ·{" "}
        {g.addons.length}/12
      </summary>
      <div className="game-description">
        {tr(
          "Colors only. No scripts or gameplay bonuses. Use a unique lowercase name like local.bonbon.",
          "Solo colores. Sin código ni bonificaciones. Usa un nombre único en minúsculas, como local.bonbon.",
        )}
      </div>
      {g.addons.map((a, i) => (
        <div key={a.id} style={row}>
          <span
            style={{
              background: a.color,
              width: 22,
              height: 22,
              border: "1px solid currentColor",
            }}
          />
          <div style={{ overflowWrap: "anywhere" }}>
            {a.id} · {a.color}
          </div>
          <button
            onClick={() =>
              act(() => {
                a.enabled = !a.enabled;
              })
            }
          >
            {a.enabled ? tr("Disable", "Desactivar") : tr("Enable", "Activar")}
          </button>
          <button
            onClick={async () => {
              if (
                await ask(g, tr("Delete this color?", "¿Eliminar este color?"))
              )
                act(() => g.addons.splice(i, 1));
            }}
          >
            {tr("Delete", "Eliminar")}
          </button>
        </div>
      ))}
      <div style={row}>
        <input
          aria-label={tr("Add-on ID", "ID del complemento")}
          maxLength={56}
          style={{ maxWidth: "100%" }}
          value={id}
          onChange={(e) => setId(e.target.value)}
        />
        <input
          aria-label={tr("Add-on color", "Color del complemento")}
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />
        <button
          disabled={!valid}
          onClick={() =>
            act(() => {
              if (valid) g.addons.push(entry);
            })
          }
        >
          {tr("Add color", "Añadir color")}
        </button>
      </div>
    </details>
  );
}

function Backup({ g, act }: Props) {
  const tr = (en: string, es: string) => t(g, en, es);
  const [text, setText] = useState("");
  const [message, status] = useState("");
  const [preview, inspect] = useState<Game | null>(null);
  const [wiping, wipe] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const invalid = tr(
    "Could not validate this save. Check the version, size and contents. Your shop is unchanged.",
    "No se pudo validar la partida. Revisa versión, tamaño y contenido. Tu tienda no ha cambiado.",
  );
  const failed = tr(
    "Storage unavailable. Export a copy before leaving.",
    "Almacenamiento no disponible. Exporta una copia antes de salir.",
  );
  function download() {
    act(() => {
      exported(g);
      recalc(g);
    });
    const href = URL.createObjectURL(
      new Blob([encode(g)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.download =
      "candy-clicker-" + new Date(g.now).toISOString().slice(0, 10) + ".json";
    link.href = href;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 30000);
    status(tr("JSON download requested.", "Descarga JSON solicitada."));
  }
  function showCode() {
    act(() => {
      exported(g);
      recalc(g);
    });
    inspect(null);
    setText(code(g));
    status(
      tr(
        "Code ready. Copy it somewhere safe.",
        "Código listo. Guárdalo en un lugar seguro.",
      ),
    );
    requestAnimationFrame(() => ref.current?.select());
  }
  function check(source?: string) {
    wipe(false);
    status("");
    try {
      inspect(source === undefined ? restore() : decode(source));
    } catch {
      inspect(null);
      status(
        source === undefined
          ? tr(
              "No valid recovery snapshot found.",
              "No hay copia de recuperación válida.",
            )
          : invalid,
      );
    }
  }
  function replace() {
    if (!preview) return;
    act(() => {
      const next = structuredClone(preview);
      advance(next, Math.max(0, g.now - next.now), true);
      if (!replaceGame(g, next)) {
        status(failed);
        return;
      }
      inspect(null);
      setText("");
      status(
        tr(
          "Shop restored. A recovery snapshot was created.",
          "Tienda restaurada. Se creó una copia de recuperación.",
        ),
      );
    });
  }
  function startOver() {
    act(() => {
      const next = initial(g.now);
      recalc(next);
      if (!replaceGame(g, next, true)) {
        status(failed);
        return;
      }
      inspect(null);
      setText("");
      wipe(false);
      status(tr("Progress erased.", "Progreso eliminado."));
    });
  }
  return (
    <>
      <div className="game-description">
        {tr(
          "Local autosave every 60 seconds. Keep a separate backup before clearing browser data.",
          "Guardado local cada 60 segundos. Conserva una copia antes de borrar los datos del navegador.",
        )}
      </div>
      <div style={row}>
        <button
          onClick={() =>
            act(() =>
              status(save(g) ? tr("Game saved.", "Partida guardada.") : failed),
            )
          }
        >
          {tr("Save", "Guardar")}
        </button>
        <button onClick={showCode}>
          {tr("Export code", "Exportar código")}
        </button>
        <button onClick={download}>
          {tr("Download JSON", "Descargar JSON")}
        </button>
      </div>
      <label>
        {tr("Save code or JSON", "Código de partida o JSON")}
        <textarea
          ref={ref}
          rows={4}
          style={{
            display: "block",
            width: "100%",
            resize: "vertical",
            fontSize: 14,
            boxSizing: "border-box",
          }}
          value={text}
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
          onChange={(e) => {
            inspect(null);
            status("");
            setText(e.target.value);
          }}
        />
      </label>
      <div style={row}>
        <button
          disabled={!text}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              status(tr("Copied.", "Copiado."));
            } catch {
              ref.current?.select();
              status(
                tr(
                  "Copy the selection with Ctrl/Cmd+C.",
                  "Copia la selección con Ctrl/Cmd+C.",
                ),
              );
            }
          }}
        >
          {tr("Copy", "Copiar")}
        </button>
        <button
          onClick={async () => {
            try {
              const value = await navigator.clipboard.readText();
              inspect(null);
              status("");
              setText(value);
            } catch {
              ref.current?.focus();
              status(tr("Paste with Ctrl/Cmd+V.", "Pega con Ctrl/Cmd+V."));
            }
          }}
        >
          {tr("Paste", "Pegar")}
        </button>
        <button disabled={!text.trim()} onClick={() => check(text)}>
          {tr("Preview import", "Vista previa")}
        </button>
        <button onClick={() => check()}>
          {tr("Preview recovery", "Ver recuperación")}
        </button>
      </div>
      <label>
        {tr("Open JSON file", "Abrir archivo JSON")}{" "}
        <input
          type="file"
          accept=".json,application/json"
          style={{ maxWidth: "100%" }}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            inspect(null);
            try {
              if (file.size > limit * 1.5) throw Error("Size");
              const value = await file.text();
              setText(value);
              check(value);
            } catch {
              status(invalid);
            }
          }}
        />
      </label>
      {preview && (
        <fieldset style={{ minWidth: 0, margin: "1em 0" }}>
          <legend>{tr("Import preview", "Vista previa de importación")}</legend>
          <strong>{preview.name}</strong> · {date(g, preview.now)}
          <div className="game-description">
            {tr("Balance", "Saldo")}: {fmt(preview.bank, g.settings.lang)} ·{" "}
            {tr("Lifetime", "Total")}:{" "}
            {fmt(preview.life.produced, g.settings.lang)} ·{" "}
            {Object.keys(preview.awards).length} {tr("awards", "premios")}
          </div>
          <div className="game-description">
            {tr(
              "Replace your current shop? A local recovery snapshot is required first.",
              "¿Reemplazar la tienda actual? Antes se creará una copia de recuperación local.",
            )}
          </div>
          <div style={row}>
            <button onClick={replace}>
              {tr("Replace shop", "Reemplazar tienda")}
            </button>
            <button onClick={() => inspect(null)}>
              {tr("Cancel", "Cancelar")}
            </button>
          </div>
        </fieldset>
      )}
      <div className="game-description" role="status">
        {message}
      </div>
      <hr />
      {wiping ? (
        <fieldset style={{ minWidth: 0 }}>
          <legend>
            {tr("Erase all progress?", "¿Borrar todo el progreso?")}
          </legend>
          <div className="game-description">
            {tr(
              "This permanently removes the shop, badges, settings and all local recovery copies. Download a backup first.",
              "Esto elimina la tienda, medallas, ajustes y copias locales de recuperación. Descarga una copia antes.",
            )}
          </div>
          <div style={row}>
            <button onClick={download}>
              {tr("Download backup", "Descargar copia")}
            </button>
            <button onClick={() => wipe(false)}>
              {tr("Cancel", "Cancelar")}
            </button>
            <button
              onClick={async () => {
                if (
                  await ask(
                    g,
                    tr(
                      "Final confirmation: delete ALL progress on this device?",
                      "Confirmación final: ¿borrar TODO el progreso en este dispositivo?",
                    ),
                  )
                )
                  startOver();
              }}
            >
              {tr("Erase permanently", "Borrar definitivamente")}
            </button>
          </div>
        </fieldset>
      ) : (
        <button
          onClick={() => {
            wipe(true);
            inspect(null);
          }}
        >
          {tr("Wipe progress…", "Borrar progreso…")}
        </button>
      )}
    </>
  );
}

export function Options({ page, ...props }: Props & { page: string }) {
  const { g, open, act } = props;
  const tr = (en: string, es: string) => t(g, en, es);
  const s = g.settings;
  const switches = (rows: Toggle[]) => (
    <div style={grid}>
      {rows.map(([key, en, es]) => (
        <label
          key={key}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minHeight: 44,
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            style={{
              width: 19,
              height: 19,
              accentColor: "#c84086",
              flexShrink: 0,
            }}
            checked={s[key]}
            onChange={() =>
              act(() => {
                s[key] = !s[key];
              })
            }
          />
          {tr(en, es)}
        </label>
      ))}
    </div>
  );
  const select = (
    key: "theme" | "wall" | "skin",
    title: string,
    choices: string[],
  ) => (
    <label style={row}>
      {title}
      <select
        value={s[key]}
        onChange={(e) => {
          const n = Number(e.target.value);
          act(() => {
            if (key === "wall") setWall(g, n);
            else if (key === "theme" || !n || sky(g, 63 + n)) s[key] = n;
          });
        }}
      >
        {choices.map((choice, i) => {
          const locked = key === "skin" && i > 0 && !sky(g, i + 63);
          return (
            <option key={i} disabled={locked} value={i}>
              {choice}
              {locked ? tr(" · Sky ", " · Cielo ") + i : ""}
            </option>
          );
        })}
      </select>
    </label>
  );
  if (page === "language") return <Language {...props} />;
  if (page === "history")
    return (
      <>
        <button onClick={() => open("options")}>
          {tr("Options", "Opciones")}
        </button>
        {!g.notes.length ? (
          <div className="game-description">
            {tr("No notifications yet.", "Aún no hay avisos.")}
          </div>
        ) : (
          <ol>
            {[...g.notes].reverse().map((n) => (
              <li
                key={n.id}
                style={{ margin: "10px 0", overflowWrap: "anywhere" }}
              >
                <small>{date(g, n.time)}</small>
                <br />
                <strong>{n.title}</strong> · {n.body}
              </li>
            ))}
          </ol>
        )}
      </>
    );
  if (page === "backup")
    return (
      <>
        <button onClick={() => open("options")}>
          {tr("Options", "Opciones")}
        </button>
        <Backup {...props} />
      </>
    );
  return (
    <>
      <div style={row}>
        <button onClick={() => act(() => save(g))}>
          {tr("Save", "Guardar")}
        </button>
        <button onClick={() => open("backup")}>
          {tr("Backups & import", "Copias e importación")}
        </button>
        <button onClick={() => open("history")}>
          {tr("Notification history", "Historial de avisos")}
        </button>
        <button onClick={() => open("info")}>
          {tr("Controls & help", "Controles y ayuda")}
        </button>
      </div>
      <div className="game-description" role="status">
        {storage.error
          ? tr(
              "Cannot save. Export a backup.",
              "No se puede guardar. Exporta una copia.",
            )
          : storage.saved
            ? tr("Last saved: ", "Último guardado: ") + date(g, storage.saved)
            : tr("Not saved yet", "Aún sin guardar")}
      </div>
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Language", "Idioma")}
      </div>
      <Language {...props} />
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Sound", "Sonido")}
      </div>
      <label style={row}>
        {tr("Master volume", "Volumen general")}
        <input
          type="range"
          min={0}
          max={100}
          value={s.volume}
          onChange={(e) => {
            const v = Number(e.target.value);
            act(() => {
              s.volume = v;
            });
          }}
        />
        {s.volume}%
      </label>
      {switches(audio)}
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Appearance", "Apariencia")}
      </div>
      <div style={grid}>
        {select("theme", tr("Theme", "Tema"), [
          tr("Blackberry", "Mora"),
          tr("Sky", "Cielo"),
          tr("Lilac", "Lila"),
          tr("Apricot", "Albaricoque"),
        ])}
        {select("wall", tr("Wallpaper", "Papel de pared"), [
          tr("Violet", "Violeta"),
          tr("Cherry", "Cereza"),
          tr("Honey", "Miel"),
          tr("Mint", "Menta"),
        ])}
        {select("skin", tr("Candy skin", "Aspecto del caramelo"), [
          tr("Original", "Original"),
          tr("Tangerine", "Mandarina"),
          tr("Lemon", "Limón"),
          tr("Lime", "Lima"),
          tr("Pistachio", "Pistacho"),
          tr("Ice", "Hielo"),
          tr("Blueberry", "Arándano"),
          tr("Plum", "Ciruela"),
        ])}
      </div>
      {switches(graphics)}
      <Addons {...props} />
      <div className="game-heading" role="heading" aria-level={3}>
        {tr("Play & accessibility", "Juego y accesibilidad")}
      </div>
      {switches(controls)}
      <div className="game-description">
        {tr(
          "Closing warnings depend on your browser. Reduced motion also follows your device preference.",
          "Los avisos al cerrar dependen del navegador. Se respeta la preferencia de movimiento reducido del dispositivo.",
        )}
      </div>
    </>
  );
}
