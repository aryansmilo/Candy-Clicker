import { afterEach, expect, it, vi } from "vitest";
import { initial } from "../src/state";
import { encode, decode } from "../src/save";
import {
  optInSync,
  sameOriginProvider,
  SyncConflict,
  type LocalReplica,
} from "../src/sync";
afterEach(() => vi.unstubAllGlobals());

function fixture() {
  const url = "https://candy.test/saves/me";
  vi.stubGlobal("location", new URL(url));
  let body: string | null = null,
    revision = 0,
    fail = false,
    signedOut = false;
  const transport = vi.fn<typeof fetch>(async (input, init) => {
    expect(init?.redirect).toBe("error");
    expect(init?.credentials).toBe("same-origin");
    if (fail) throw Error("Network unavailable");
    if (init?.method === "POST") {
      expect(input).toBe(url + "/sign-out");
      signedOut = true;
      return new Response(null, { status: 204 });
    }
    expect(input).toBe(url);
    if (init?.method === "PUT") {
      const h = new Headers(init.headers);
      if (
        body === null
          ? h.get("If-None-Match") !== "*"
          : h.get("If-Match") !== '"' + revision + '"'
      )
        return new Response(null, { status: 412 });
      body = String(init.body);
      revision++;
    }
    if (body === null) return new Response(null, { status: 404 });
    return new Response(body, { headers: { ETag: '"' + revision + '"' } });
  });
  const local = initial(1000),
    backups = new Map<string, string>();
  const replica: LocalReplica = {
    snapshot: () => encode(local),
    backup: (side, copy) => {
      backups.set(side, copy);
      return true;
    },
    replace: (save) => {
      Object.assign(local, save);
      return true;
    },
  };
  const session = optInSync(
    sameOriginProvider(new URL(url), transport),
    replica,
  );
  return {
    transport,
    session,
    replica,
    local,
    backups,
    remote: () => body,
    offline: (value: boolean) => {
      fail = value;
    },
    loggedOut: () => signedOut,
    publish: (data: string) => {
      body = data;
      revision++;
    },
  };
}
it("makes no requests before preview; requires a decision; creates and updates conditionally", async () => {
  const { session, transport, remote, local, backups } = fixture();
  expect(transport).not.toHaveBeenCalled();
  const view = await session.preview();
  expect(view.remote).toBeNull();
  await session.resolve(view, "cancel");
  expect(remote()).toBeNull();
  await expect(session.resolve(view, "keep-local")).rejects.toThrow(
    SyncConflict,
  );
  expect(await session.resolve(await session.preview(), "keep-local")).toBe(
    '"1"',
  );
  const before = remote();
  local.name = "Second batch";
  expect(await session.resolve(await session.preview(), "keep-local")).toBe(
    '"2"',
  );
  expect(backups.get("remote")).toBe(before);
  expect(decode(remote()!).name).toBe(local.name);
});
it("protects stale revisions in both directions, handles failed transport via fresh preview, and keeps claim high-water marks", async () => {
  const { session, publish, local, backups, offline } = fixture();
  const other = initial(3000);
  other.name = "Their jar";
  publish(encode(other));
  const stale = await session.preview();
  expect(stale.remote?.name).toBe("Their jar");
  publish(encode(other));
  await expect(session.resolve(stale, "keep-local")).rejects.toThrow(
    SyncConflict,
  );
  const staleRemote = await session.retry();
  publish(encode(other));
  await expect(session.resolve(staleRemote, "use-remote")).rejects.toThrow(
    SyncConflict,
  );
  offline(true);
  await expect(session.retry()).rejects.toThrow("Network unavailable");
  offline(false);
  local.events.claims.daily = "2026-08-10";
  const prior = encode(local);
  await session.resolve(await session.retry(), "use-remote");
  expect(backups.get("local")).toBe(prior);
  expect(local.name).toBe("Their jar");
  expect(local.events.claims.daily).toBe("2026-08-10");
});
it("stops on invalid input, backup failure or changed local save, and rejects requests after sign-out", async () => {
  const { session, publish, local, replica, loggedOut } = fixture();
  publish("broken");
  await expect(session.preview()).rejects.toThrow();
  publish(encode(initial(5000)));
  const old = await session.preview();
  local.name = "New local";
  await expect(session.resolve(old, "use-remote")).rejects.toThrow(
    SyncConflict,
  );
  replica.backup = () => false;
  await expect(
    session.resolve(await session.retry(), "use-remote"),
  ).rejects.toThrow("Backup failed");
  expect(local.name).toBe("New local");
  await session.signOut();
  expect(loggedOut()).toBe(true);
  await expect(session.preview()).rejects.toThrow();
  expect(() =>
    sameOriginProvider(new URL("https://elsewhere.test/profile")),
  ).toThrow();
});
