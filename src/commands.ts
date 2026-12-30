import type { Game } from "./state";
import { buy, sell, purchase, click, reset, recalc } from "./engine";
import { cast, equipSpirit } from "./activities";
import { claimTask, equipAura } from "./events";
import { replaceGame, save } from "./save";
import { perks } from "./catalog";

export type Command =
  | { type: "click" }
  | { type: "buy" | "sell"; index: number; quantity: number }
  | { type: "purchase"; id: string }
  | { type: "claim"; slot: keyof Game["events"]["claims"] }
  | { type: "cast"; index: number }
  | { type: "equip"; index: number; socket?: number }
  | { type: "save" }
  | { type: "reset"; fresh: boolean; challenge: boolean }
  | { type: "navigate"; page: string };

const screens = new Set([
  "",
  "options",
  "stats",
  "info",
  "legacy",
  "rename",
  "language",
  "events",
  "tasks",
  "dragon",
  "orders",
  "crystals",
  "garden",
  "market",
  "aroma",
  "lab",
  "maker",
  "history",
  "backup",
  "sky",
]);
export function command(g: Game, c: Command) {
  switch (c.type) {
    case "click":
      return click(g);
    case "buy":
      return buy(g, c.index, c.quantity);
    case "sell":
      return sell(g, c.index, c.quantity);
    case "purchase":
      return purchase(g, c.id);
    case "claim":
      return claimTask(g, c.slot);
    case "cast":
      return cast(g, c.index);
    case "equip":
      return c.socket === undefined
        ? equipAura(g, c.index)
        : equipSpirit(g, c.socket, c.index);
    case "save":
      return save(g);
    case "navigate":
      return (
        screens.has(c.page) ||
        /^machine(?:[0-9]|1[0-9])$/.test(c.page) ||
        perks.some((p) => p.id === c.page)
      );
    case "reset": {
      if (
        typeof c.challenge !== "boolean" ||
        typeof c.fresh !== "boolean" ||
        (c.fresh && !c.challenge)
      )
        return false;
      const next = structuredClone(g);
      if (!reset(next, c.fresh, c.challenge)) return false;
      recalc(next);
      return replaceGame(g, next);
    }
    default:
      return false;
  }
}
