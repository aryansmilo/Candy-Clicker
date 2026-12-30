import D from "decimal.js";
import { initial, defaults, type Game } from "./state";
import { awards, perks } from "./catalog";
import { validateActivities } from "./activities";
import { validateEvents, mergeClaims } from "./events";
import { recalc, advance } from "./engine";
const key = "candy.clicker",
  prior = key + ".previous",
  backup = key + ".backup";
const eventIds = new Set(
  awards.filter((a) => a.scope === "event").map((a) => a.metric.slice(5)),
);
const perkIds = new Set(perks.map((p) => p.id)),
  awardIds = new Set(awards.map((a) => a.id));
function checksum(text: string) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++)
    n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return (n >>> 0).toString(16);
}
export const limit = 3000000;
export function encode(game: Game) {
  const data = JSON.stringify(game);
  return JSON.stringify({ version: 2, checksum: checksum(data), data: game });
}
export function code(game: Game) {
  const bytes = new TextEncoder().encode(encode(game));
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return "CC2:" + btoa(raw);
}
const integer = (n: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
const amount = (v: string) =>
  typeof v === "string" &&
  v.length < 256 &&
  /^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(v) &&
  new D(v).isFinite() &&
  Math.abs(new D(v).e) <= 500;
export function addon(a: Game["addons"][number]) {
  return (
    !!a &&
    Object.keys(a).sort().join() === "color,enabled,id" &&
    typeof a.id === "string" &&
    /^[a-z]+\.[a-z0-9-]{1,32}$/.test(a.id) &&
    typeof a.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(a.color) &&
    typeof a.enabled === "boolean"
  );
}
function validate(g: Game) {
  const list = (v: string[]) =>
    Array.isArray(v) &&
    new Set(v).size === v.length &&
    v.every((k) => perkIds.has(k));
  const indices = (a: number[], max = 19) =>
    Array.isArray(a) && a.length <= max + 1 && a.every((n) => integer(n, max));
  if (
    !g ||
    typeof g !== "object" ||
    !Object.keys(initial()).every((k) => Object.hasOwn(g, k))
  )
    return false;
  if (
    ![g.awards, g.flags, g.streams, g.run, g.life, g.settings].every(
      (x) => x !== null && !Array.isArray(x),
    ) ||
    !Object.keys(g.flags).every((k) => eventIds.has(k))
  )
    return false;
  if (
    ![g.paid, g.levels, g.owned, g.addons, g.notes, g.buffs, g.rapid].every(
      Array.isArray,
    )
  )
    return false;
  if (
    !integer(g.purchases) ||
    !integer(g.maxOwned) ||
    !integer(g.seed, 4294967295) ||
    !integer(g.seq) ||
    g.rapid.length > 10
  )
    return false;
  for (const [k, v] of Object.entries(initial()))
    if (
      typeof g[k as keyof Game] !== typeof v ||
      (typeof v === "number" &&
        !(
          Number(g[k as keyof Game]) >= 0 && Number.isFinite(g[k as keyof Game])
        ))
    )
      return false;
  if (
    !amount(g.bank) ||
    !/^\d{1,250}$/.test(g.stars) ||
    !g.name.trim() ||
    [...g.name].length > 32 ||
    !g.now ||
    g.now > 8640000000000000 ||
    g.start > g.now ||
    g.born > g.now
  )
    return false;
  if (
    ![g.run, g.life].every(
      (r) =>
        Object.keys(initial().run).every((k) => Object.hasOwn(r, k)) &&
        Object.values(r).every(amount),
    ) ||
    !/^\d{1,250}$/.test(g.life.prestigeTotal ?? "0")
  )
    return false;
  if (
    ![g.perks, g.ever, g.seen, g.pins, g.bought].every(list) ||
    g.pins.length > 5 ||
    ![...g.pins, ...g.perks, ...g.bought].every((id) => g.ever.includes(id)) ||
    !Object.entries(g.awards).every(
      ([id, date]) => awardIds.has(id) && Number.isFinite(date) && date >= 0,
    )
  )
    return false;
  if (
    g.owned.length !== 20 ||
    g.paid.length !== 20 ||
    g.levels.length !== 20 ||
    !g.levels.every((n) => integer(n, 100000)) ||
    !g.owned.every(
      (n, i) =>
        integer(n, 100000) &&
        Array.isArray(g.paid[i]) &&
        g.paid[i].length <= n &&
        g.paid[i].every((v) => amount(v) && new D(v).gt(0)),
    )
  )
    return false;
  if (
    ![g.hidden, g.used, g.known].every((v) => indices(v)) ||
    !indices(g.flavors, 24) ||
    !indices(g.portrait, 5) ||
    g.portrait.length !== 3 ||
    !integer(g.fortunes, 20)
  )
    return false;
  if (
    !Object.keys(defaults).every(
      (k) =>
        typeof g.settings[k as keyof typeof defaults] ===
        typeof defaults[k as keyof typeof defaults],
    ) ||
    !["es", "en"].includes(g.settings.lang) ||
    ![100, 3, 3, 7, 24].every((max, i) =>
      integer(
        [
          g.settings.volume,
          g.settings.theme,
          g.settings.wall,
          g.settings.skin,
          g.settings.flavor,
        ][i],
        max,
      ),
    )
  )
    return false;
  if (
    new Set(g.buffs.map((b) => b.id)).size !== g.buffs.length ||
    g.buffs.length > 100 ||
    !g.buffs.every(
      (b) =>
        ["rate", "tap", "discount"].includes(b.kind) &&
        typeof b.factor === "number" &&
        b.factor > 0 &&
        b.factor <= 1e6 &&
        Number.isFinite(b.end) &&
        typeof b.id === "string" &&
        typeof b.name === "string",
    ) ||
    g.addons.length > 12 ||
    !g.addons.every(addon)
  )
    return false;
  if (
    !g.notes.every(
      (n) =>
        typeof n.title === "string" &&
        typeof n.body === "string" &&
        integer(n.id) &&
        Number.isFinite(n.time),
    ) ||
    g.notes.length > 100 ||
    !g.rapid.every(Number.isFinite) ||
    !Object.values(g.streams).every((n) => integer(n, 4294967295)) ||
    !Object.values(g.flags).every((v) => typeof v === "boolean")
  )
    return false;
  return validateActivities(g.activities) && validateEvents(g.events);
}
export function decode(input: string): Game {
  if (input.length > limit * 1.5) throw Error("Size");
  let s = input.trim();
  if (s.startsWith("CC2:"))
    s = new TextDecoder().decode(
      Uint8Array.from(atob(s.slice(4)), (c) => c.charCodeAt(0)),
    );
  if (s.length > limit) throw Error("Size");
  const obj = JSON.parse(s, (k, v) => {
    if (["__proto__", "prototype", "constructor"].includes(k))
      throw Error("Key");
    return v;
  });
  if (obj.version !== 1 && obj.version !== 2) throw Error("Version");
  if (checksum(JSON.stringify(obj.data)) !== obj.checksum)
    throw Error("Checksum");
  if (obj.version === 1)
    obj.data = {
      ...initial(obj.data.now),
      ...obj.data,
      settings: { ...defaults, ...obj.data.settings },
    };
  if (!validate(obj.data)) throw Error("Invalid");
  recalc(obj.data);
  return obj.data;
}
export const storage = {
  writer: false,
  error: false,
  recovered: false,
  saved: 0,
  warn: false,
};
export function save(g: Game, replace = false) {
  if (!storage.writer || !ownsLease()) return false;
  try {
    const next = encode(g);
    if (next.length > limit || !validate(g)) throw Error("Invalid state");
    const old = localStorage.getItem(key);
    if (!replace && old && !storage.recovered && old !== next)
      localStorage.setItem(prior, old);
    localStorage.setItem(key, next);
    storage.saved = g.now;
    storage.error = false;
    storage.recovered = false;
    if (replace) localStorage.removeItem(prior);
    return true;
  } catch {
    storage.error = true;
    return false;
  }
}
export function load(now = Date.now(), handoff?: string) {
  if (handoff) {
    try {
      const g = decode(handoff);
      advance(g, now - g.now, true);
      return g;
    } catch {
      storage.warn = true;
    }
  }
  try {
    for (const k of [key, prior, backup]) {
      const text = localStorage.getItem(k);
      if (!text) continue;
      try {
        const g = decode(text);
        storage.saved = g.now;
        advance(g, now - g.now, true);
        return g;
      } catch {
        storage.recovered = true;
        storage.warn = true;
      }
    }
  } catch {
    storage.error = true;
  }
  const g = initial(now);
  recalc(g);
  return g;
}
export function restore() {
  return decode(
    localStorage.getItem(backup) ?? localStorage.getItem(prior) ?? "",
  );
}
export function replaceGame(g: Game, next: Game, wipe = false) {
  if (!storage.writer) return false;
  try {
    if (!wipe) {
      localStorage.setItem(backup, encode(g));
      mergeClaims(next, g);
    }
    if (!save(next, true)) return false;
    if (wipe) localStorage.removeItem(backup);
    Object.assign(g, next);
    return true;
  } catch {
    storage.error = true;
    return false;
  }
}
// Nonsecure older deployments may not expose Web Locks. Check a short
// renewable lease again at every write, including after background throttling.
const leaseKey = key + ".lease";
let owner = "";
function ownsLease() {
  if (!owner) return true;
  try {
    if (localStorage.getItem(leaseKey)?.split(":")[0] === owner) return true;
    storage.writer = false;
    return false;
  } catch {
    storage.error = true;
    return false;
  }
}
function lease(start: (handoff?: string) => void) {
  owner = String(Math.random()).slice(2) + "-" + Date.now();
  const renew = () =>
    localStorage.setItem(leaseKey, owner + ":" + (Date.now() + 15000));
  function join(force = false, handoff?: string) {
    try {
      const current = localStorage.getItem(leaseKey);
      if (force || !current || Number(current.split(":")[1]) < Date.now())
        renew();
      storage.writer = ownsLease();
    } catch {
      owner = "";
      storage.writer = true;
      storage.error = true;
    }
    start(handoff);
  }
  join();
  window.addEventListener("storage", (e) => {
    if (e.key === leaseKey && storage.writer) ownsLease();
  });
  window.setInterval(() => {
    if (owner && storage.writer && ownsLease())
      try {
        renew();
      } catch {
        storage.error = true;
      }
  }, 5000);
  return (handoff?: string) => join(true, handoff);
}
export function acquire(
  start: (handoff?: string) => void,
  flush: () => string,
) {
  let locks: LockManager | undefined;
  try {
    locks = navigator.locks;
  } catch {
    // Some embedded browsers throw rather than returning undefined.
  }
  let release: undefined | (() => void);
  let channel: BroadcastChannel | undefined;
  try {
    channel = new BroadcastChannel(key);
  } catch {
    /* The Web Lock still guards the save. */
  }
  const token = String(Math.random()) + "-" + Date.now();
  let receive: ((data?: string) => void) | undefined;
  let handoff: Promise<string | undefined> | undefined;
  // localStorage changes can propagate after Web Lock release in another
  // renderer. Deliver the exact committed revision to the requesting tab.
  function handOver(to: string) {
    if (!storage.writer || !ownsLease()) return;
    const text = flush();
    channel?.postMessage({ type: "revision", to, text });
    storage.writer = false;
    release?.();
  }
  const takeKey = key + ".take";
  if (!channel)
    window.addEventListener("storage", (e) => {
      if (e.key === takeKey && e.newValue) handOver(e.newValue);
    });
  channel?.addEventListener("message", ({ data }) => {
    if (data?.type === "revision" && data.to === token) {
      receive?.(data.text);
      return;
    }
    if (data?.type === "take") handOver(data.from);
  });
  const takeLease = locks ? undefined : lease(start);
  async function getRevision() {
    if (!handoff) return;
    const timer = window.setTimeout(() => receive?.(), 400);
    const revision = await handoff;
    window.clearTimeout(timer);
    handoff = undefined;
    receive = undefined;
    return revision;
  }
  function request(wait = false) {
    if (!locks) {
      if (wait) void getRevision().then(takeLease);
      return;
    }
    void locks
      .request(key, { ifAvailable: !wait }, async (lock) => {
        if (!lock) {
          start();
          return;
        }
        const revision = await getRevision();
        storage.writer = true;
        start(revision);
        await new Promise<void>((resolve) => (release = resolve));
      })
      .catch(() => {
        storage.writer = true;
        storage.error = true;
        start();
      });
  }
  request();
  return () => {
    if (storage.writer || handoff) return;
    handoff = new Promise((resolve) => (receive = resolve));
    if (channel) channel.postMessage({ type: "take", from: token });
    else {
      try {
        localStorage.setItem(takeKey, token);
        localStorage.removeItem(takeKey);
      } catch {
        storage.error = true;
      }
    }
    request(true);
  };
}
