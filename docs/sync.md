# Optional save synchronization

The game ships **local only**. It neither configures an endpoint nor displays cloud controls. For manual transfer use Options → export and preview the backup on the other device.

[Reference integration](../src/sync.ts) is deliberately outside the runtime entry point. It is not an account system, hosted service, or background uploader. [Tests](../tests/sync.test.ts) use an in-process transport and isolated local data.

## Connecting a deployment

1. Operate your own authenticated HTTPS service on the game's origin. Only supply a trusted, fixed URL, never a location supplied in a save. Scope each record to its authenticated owner. Enforce CSRF protection, secure session cookies, request limits, rate limits, revocation, retention and a backup policy on the server. Do not log save contents.
2. GET returns the versioned save JSON and a strong quoted ETag, or 404 when absent. PUT accepts JSON; implement atomic compare-and-swap against If-Match, or If-None-Match: * for creation. Return 409/412 on version mismatch, otherwise a new strong ETag. Never reuse a revision, even for an identical payload. POST to the endpoint plus /sign-out revokes the session. Do not redirect these calls. Serve no-store responses, bounded to the save size limit.
3. After explicit opt-in, provide a SyncProvider (e.g. sameOriginProvider) and LocalReplica to optInSync. The local replica must take a stable committed snapshot, durably store each backup by side, and atomically replace progress through the game's writer-only replacement path. Return false on any storage error. Keep that committed snapshot stable during confirmation; if the underlying save changed, show a new preview. Do not silently overwrite uncommitted play.
4. Call preview and render the two returned summaries as plain text. Ask which save to keep. Call resolve with that exact preview and one of keep-local (upload), use-remote (replace locally) or cancel. Both versions are backed up before a replacement. Claim dates are merged; currency and achievements are never summed. On a conflict or network error call retry to read both versions again and ask again. Retry never blindly replays a write with an unknown result.
5. On signOut, discard the session. In-flight requests are aborted; the server must also revoke its session. Report a failed remote sign-out and allow the user to retry revocation. No local progress is removed.

Run `npx vitest run tests/sync.test.ts` to exercise the adapter. A real deployment must additionally verify its own authentication, compare-and-swap transaction, CORS/CSRF policies, storage limits, crash recovery and session revocation.
