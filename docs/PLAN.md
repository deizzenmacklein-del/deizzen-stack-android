# Deizzen Stack Android — Stage 2 Plan

Status: approved (Stage 2). Owner: DEIZZEN. Builder: Freebuff (Buffy). Review: Claude.

## Goal
Sign-in with a one-time code from the Telegram bot, then show a real home screen. Keep the exact Stage 1 design and every item. Show "Not available" after sign-in or on errors — never sample data. Build the backend API in `deizzen-stack` on branch `app-api` only; no merge to `main` and no deploy without DEIZZEN's approval.

## Repositories and access
- `deizzenmacklein-del/deizzen-stack-android` — Freebuff CAN push to `preview`.
- `deizzenmacklein-del/deizzen-stack` — Freebuff CANNOT push. DEIZZEN (or a backend admin) approves and pushes to branch `app-api`.
- Freebuff identity on GitHub: `deizzenmacklein-del` (id 365097170).

## API host and port (proposed)
- Host: `https://panel.deizzen.net`
- Today: nginx on port 443 serves a static page; no `/api` exists (returns 404). Port 80 is used by `deizzen-ssh-http`; ports 443 and the tunnel ports stay untouched.
- Proposed: add the app API behind nginx on port 443 at path `/api`, proxied to a new local service on a free local port. Recommended local port: `8443`. If `8443` is already in use on the VPS, pick the next free one from `9443`, `9090`, `10086` (check with `ss -tlnp` or `lsof -i` on the VPS before choosing). Do not change ports 80, 443, or any tunnel port.
- App base URL: `https://panel.deizzen.net/api`.

## Endpoints (backend, `app-api` branch)
All behind HTTPS only. Normal users get server totals only — never other users' details. Verify the online-user count before returning it.

- `POST /api/pair/start` — create a one-time code. Returns `{ code, expires_at, attempt_allowed }`. Code is single-use, 5-minute TTL, rate-limited per source.
- `POST /api/pair/confirm` — called by the bot after the user approves in Telegram. Marks the pairing confirmed and bound to the Telegram user.
- `POST /api/token` — exchange a confirmed pairing for a per-device access token. Only the phone that started pairing gets the token. Returns `{ token }`.
- `POST /api/token/revoke` — revoke a device token (sign-out / revoke).
- `GET /api/me` — signed-in user identity: name, plan/subscription status, days left, tier. Normal user sees only their own.
- `GET /api/health` — server health from the existing health score + last recorded speed result.
- `GET /api/stats` — server totals only: online users (verified), active accounts, server count. No other users' details.
- `GET /api/notifications/unread` — unread notification count for the signed-in user (if available); otherwise 0 or "Not available".

## Mobile changes (android repo, `preview`)
### New files
- `src/api.ts` — HTTPS-only fetch wrapper, base URL `https://panel.deizzen.net/api`, `Authorization: Bearer`, timeout, 401 clears token and returns to sign-in.
- `src/auth/` — auth state, sign-in screen, token storage with `expo-secure-store`, sign-out, revoke.
- `src/data/` — hooks that call `/api/me`, `/api/health`, `/api/stats`, `/api/notifications/unread`. Replace sample values behind the existing component props so the design is unchanged. On loading, error, or signed-in-but-no-data: show "Not available".
- `docs/PLAN.md` — this plan (created now).

### Existing files changed
- `App.tsx` — add auth gate: show sign-in screen when not signed in; otherwise the existing app.
- `package.json` — add `expo-secure-store` and `expo-image-picker` dependencies.
- `app.json` — add network security config that denies cleartext traffic (HTTPS only). This is a native config change.
- Possibly `src/components/Avatar.tsx` + a profile photo picker (if approved as part of Stage 2 sign-in). Today the avatar is the sample photo `assets/avatar.jpg`.

### APK impact
- Adding `expo-secure-store` and `expo-image-picker` adds native modules → `runtimeVersion` must bump and a new APK is built. Keep the build arm64-only and small (same plugin settings). Tell DEIZZEN the new size before publishing.

## Sign-in UX
1. App shows a one-time code and a button to open the bot (`https://t.me/deizzen`).
2. Bot asks "Link this phone?" and warns not to approve someone else's code.
3. User approves in the bot. Code is single-use, 5 minutes, rate-limited.
4. Only the phone that started pairing gets the token.
5. Store token with `expo-secure-store`.
6. Allow sign-out (`POST /api/token/revoke`) and revoke.

## Backend changes (deizzen-stack, `app-api` branch, not merged/deployed without approval)
- Add a small Python API service that runs on the VPS and reads the existing DB + config. Store secrets in `bot.env` (or a new app section), never committed.
- Add pairing table and token table with hashed tokens, single-use codes, 5-minute TTL, rate limiting, per-source limits, revocation.
- Add the bot handler that confirms the code and warns about approving someone else's code.
- Add the endpoints listed above, scoped to the authenticated Telegram user via `bot_ownership`.
- Reuse existing `health.py` score and last recorded speed result for `/api/health`.
- Verify online-user count from `online.py` (or the bot's overview) before returning it in `/api/stats`.

## Test plan
### Backend (on `app-api` branch)
- Unit: code uniqueness, 5-minute expiry, single-use, rate limit, token hash/verify/revoke, user isolation (user A cannot see user B).
- Integration: simulate bot confirming a code, then app exchange, then `/me`, `/health`, `/stats`, `/notifications/unread` for that user against a test DB (reuse `tests/test_suite.py` setup).
- Negative: wrong/expired/reused code, exchange before bot confirms, revoked token returns 401.

### Mobile
- `npx tsc --noEmit` passes.
- Module tests with a fake `api.ts` for: sign-in flow, token stored/read/cleared, 401 → sign-in, loading + error → "Not available", signed-in home renders same design with real-shaped data.
- Design unchanged: compare home screen to Stage 1 screenshots / `design/home.png`.
- OTA still works after JS changes.

### End-to-end (needs running backend + bot)
- Install APK → sign-in screen → pair via bot → real profile/accounts/rules → sign-out → back to sign-in. Confirm no made-up numbers anywhere.

## Deploy (VPS, only with DEIZZEN's approval)
1. On `app-api` branch, have DEIZZEN or a backend admin merge/apply to the VPS (not from Freebuff).
2. Pick a free local port for the API service (try `8443` first, else `9443`/`9090`/`10086`). Confirm free with `ss -tlnp` or `lsof -i`.
3. Run the API service on that local port, behind nginx on 443 at `/api` (proxy_pass to `http://127.0.0.1:<chosen>`). Do not change ports 80, 443, or tunnel ports.
4. Store API secrets in `bot.env` (or a new app section), mode 600, never committed.
5. Verify from mobile data: `curl -sI https://panel.deizzen.net/api/health` returns 200 before shipping the app.

## Rollback
- Mobile: revert JS via OTA update if JS-only; if native deps/config changed, revert to the previous APK. Stage 1 design is untouched, so reverting returns to the exact current app.
- Backend: disable the `/api` nginx location and stop the API service; the bot keeps running. Revoke any issued tokens via the revoke endpoint before disabling. Revert `bot.env` app-section secrets as needed.
- Keep the sample-data fallback so a bad release does not show fake numbers — signed-in with no valid data shows "Not available", and signed-out shows the sign-in screen.

## Scope boundaries (do not change without approval)
- Design and all items unchanged.
- No other tabs/features beyond sign-in + real home screen in Stage 2.
- `expo-image-picker` added only if approved as part of Stage 2 (avatar/photo picker). Ask before publishing any APK that includes it.
- No merge to `main` and no deploy of the backend API without DEIZZEN's approval.
