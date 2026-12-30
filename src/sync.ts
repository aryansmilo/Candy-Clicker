/**
 * Optional integration only. No provider is constructed by the shipped client.
 * The server owns authentication and generates a new opaque ETag per revision.
 */
import { decode, encode, limit } from "./save";
import { mergeClaims } from "./events";
import type { Game } from "./state";

export type Revision = Readonly<{ version: string; body: string }>;
export interface SyncProvider {
  read(signal: AbortSignal): Promise<Revision | null>;
  write(
    body: string,
    expected: string | null,
    signal: AbortSignal,
  ): Promise<string>;
  signOut(): Promise<void>;
}
export interface LocalReplica {
  snapshot(): string;
  backup(side: "local" | "remote", body: string): boolean;
  replace(game: Game): boolean;
}
export class SyncConflict extends Error {
  constructor() {
    super("Save changed since preview; review both versions again.");
  }
}
function summary(body: string) {
  const g = decode(body);
  return Object.freeze({
    name: g.name,
    asOf: g.now,
    produced: g.life.produced,
    awards: Object.keys(g.awards).length,
  });
}
export type SyncPreview = Readonly<{
  local: ReturnType<typeof summary>;
  remote: ReturnType<typeof summary> | null;
  version: string | null;
  differs: boolean;
}>;

export function optInSync(provider: SyncProvider, local: LocalReplica) {
  const controller = new AbortController();
  const signal = controller.signal;
  let current:
    | { preview: SyncPreview; localBody: string; remote: Revision | null }
    | undefined;
  let busy = false;
  async function operation<T>(fn: () => Promise<T>) {
    signal.throwIfAborted();
    if (busy) throw Error("Sync already in progress");
    busy = true;
    try {
      return await fn();
    } finally {
      busy = false;
    }
  }
  async function preview() {
    return operation(async () => {
      current = undefined;
      const remote = await provider.read(signal);
      signal.throwIfAborted();
      const localBody = local.snapshot();
      const result = Object.freeze({
        local: summary(localBody),
        remote: remote ? summary(remote.body) : null,
        version: remote?.version ?? null,
        differs: remote?.body !== localBody,
      });
      current = { preview: result, localBody, remote };
      return result;
    });
  }
  async function resolve(
    view: SyncPreview,
    choice: "keep-local" | "use-remote" | "cancel",
  ) {
    return operation(async () => {
      if (!current || current.preview !== view) throw new SyncConflict();
      const { localBody, remote } = current;
      current = undefined;
      if (choice === "cancel") return null;
      if (choice !== "keep-local" && choice !== "use-remote")
        throw Error("Explicit choice required");
      if (choice === "use-remote" && !remote) throw Error("No remote save");
      if (choice === "use-remote") {
        // Recheck the revision immediately before an incoming replacement.
        const latest = await provider.read(signal);
        signal.throwIfAborted();
        if (latest?.version !== view.version || latest?.body !== remote?.body)
          throw new SyncConflict();
      }
      if (local.snapshot() !== localBody) throw new SyncConflict();
      if (!view.differs) return view.version;
      if (
        !local.backup("local", localBody) ||
        (remote && !local.backup("remote", remote.body))
      )
        throw Error("Backup failed");
      const ours = decode(localBody),
        theirs = remote ? decode(remote.body) : null;
      if (choice === "use-remote" && theirs) {
        mergeClaims(theirs, ours);
        if (!local.replace(theirs)) throw Error("Local save failed");
        return view.version;
      }
      if (theirs) mergeClaims(ours, theirs);
      const version = await provider.write(encode(ours), view.version, signal);
      signal.throwIfAborted();
      return version;
    });
  }
  async function signOut() {
    controller.abort();
    current = undefined;
    await provider.signOut();
  }
  // A lost acknowledgement must never replay a blind write.
  return { preview, resolve, retry: preview, signOut };
}

function etag(response: Response) {
  const value = response.headers.get("ETag");
  if (!value || !/^"[!#-~]{1,128}"$/.test(value))
    throw Error("Expected a strong revision ETag");
  return value;
}
export function sameOriginProvider(
  endpoint: URL,
  request: typeof fetch = fetch,
): SyncProvider {
  if (
    endpoint.protocol !== "https:" ||
    endpoint.origin !== location.origin ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  )
    throw Error("Configure a trusted same-origin HTTPS endpoint");
  const target = endpoint.href;
  const options = {
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
  } as const;
  return {
    async read(signal) {
      const response = await request(target, { ...options, signal });
      if (response.status === 404) return null;
      if (
        !response.ok ||
        Number(response.headers.get("Content-Length")) > 4 * limit
      )
        throw Error("Read failed");
      const body = await response.text();
      decode(body);
      return { version: etag(response), body };
    },
    async write(body, expected, signal) {
      decode(body);
      const headers = new Headers({ "Content-Type": "application/json" });
      if (expected === null) headers.set("If-None-Match", "*");
      else headers.set("If-Match", expected);
      const response = await request(target, {
        ...options,
        signal,
        method: "PUT",
        headers,
        body,
      });
      if ([409, 412].includes(response.status)) throw new SyncConflict();
      if (!response.ok) throw Error("Write failed");
      return etag(response);
    },
    async signOut() {
      const response = await request(target.replace(/\/$/, "") + "/sign-out", {
        ...options,
        method: "POST",
      });
      if (!response.ok) throw Error("Server sign-out failed");
    },
  };
}
