# Proof run — Android 13, real backend code

Date: 2026-12-30
Device: Android 13 (API 33) x86_64 emulator, 540x1170.
App under test: build 15 (test APK, same JS as release build 12, API base pointed to the local backend at
`http://10.0.2.2:8455/api`). Release APK: `apk-r1.0.3-12`, 12,505,509 bytes, arm64-v8a, versionCode 11.
Backend under test: server `main` commit `660eb2f` (real `AppAPIHandler`, real SQLite schema, real
`app_features.py`), local temp DB with seeded app users (carol = new user, alice = paid + pending payment,
owner = admin, linked to `ADMIN_ID=900001`).
Limit: the sandbox has no systemd/Xray/Linux user tools, so OS steps inside `telegram_bot.create_account`
(useradd/chpasswd/chage/xray reload) were replaced with DB inserts in the local test server. Everything else
(HTTP routes, auth, limits, payments, trial, admin checks, health/sysinfo) is the real code.

## Install and update checks

| Check | Result | Proof |
|---|---|---|
| Update over previous APK (v1.0.2 build 10 → v1.0.3 build 11, same signing key) | Passed | `adb install -r` succeeded; `dumpsys package` shows versionName 1.0.3 / versionCode 11. `shots/e2e/00-before-update-v1.0.2.png`, `01-first-open.png` |
| Fresh data (`pm clear`) then first open | Passed | `shots/e2e/01-fresh-test-build.png` |
| OTA for runtime 1.0.3 published | Passed | OTA run #18, manifest group `e3c7518e-0cba-436f-ab90-93047c04ccba`, commit `04df29d`; app landing shows Update ID `a63ed6a2` |
| Check for updates button present | Passed (shown) | `shots/e2e/14-profile-bottom.png` |

## Server API test suite (`lib/stack/test_api/test_app_features.py`)

`python3 -m unittest lib.stack.test_api.test_app_features` → **Ran 10 tests — OK**.
Covered: signup auto-approval + 2-day trial; trial limits (1 SSH + 1 Xray, days capped); ownership (Bob gets 403 on
Alice's account); account actions (devices, speed limit 5 Mbps → 51200 kbps = 5*1024, delete needs confirm);
renew/top-up requests, M-Pesa code reuse blocked (409), admin approve extends expiry; orders (plans, M-Pesa number,
pay message, admin grant/reject, plan days); profile (timezone, alerts, terms, notifications, referrals, import ID);
servers + speed test run; admin (overview, users, block, accounts, days, payments, plans, sales, alerts, activity,
server, maintenance, notice, vps-expiry, torrent, backup/restore, broadcast, bot order/request decide);
non-admin gets 403 on every admin route.

## App checklist (on emulator)

| Feature (FEATURES.md) | As | Result | Notes / screenshot |
|---|---|---|---|
| Sign up with username + password, no approval | new user (carol) | Passed | `01-fresh-test-build.png`, `02-import-step.png` |
| Onboarding: profile step, import step (no "waiting for approval" text) | new user | Passed | `02-import-step.png` |
| Home: greeting, photo, plan, days, server health, online count, CPU/RAM/speed card | new user | Passed | `03-home-new-user.png` |
| Home: bell unread count, admin quick action | admin (owner) | Passed | `15-home-admin.png`, `16-home-admin-quick.png` |
| Home: protocols and quick actions tiles | admin | Passed | `16-home-admin-quick.png` |
| Create: protocol chips, days, GB, devices, speed, auto password, limits shown | new user | Passed | `04-create.png` |
| Create: receipt with password, expiry, bandwidth, both SSH payloads, WS/SSH rows | new user | Passed | `05-receipt.png` |
| Accounts list: search, filters All/On/Off/SSH/Xray, real rows | new user | Passed | `06-accounts-list.png` |
| Account detail: status, expiry, days, bandwidth, monitor, server message, device limit | new user | Passed | `07-account-detail.png` |
| Turn off → Turn on | new user | Passed | server log `ssh.off` / `ssh.on` |
| SSH speed limit saved (5 Mbps) | new user | Passed (DB + op log) | `08-speed-saved.png`; `operations`: `ssh.edit_limits … rate_limit_kbps: 5120`. Live `tc` shaping cannot run here |
| Payload copy, link copy, Receipt button | new user | Passed (shown) | `10-account-bottom.png` |
| History list (real operations) | new user | Passed | `10-account-bottom.png` |
| QR code view | new user | **Untested** | Button exists; the emulator tap landed on the on-screen keyboard, so the QR modal was not captured |
| Disconnect / Reset ID / Delete confirmation | new user | Untested in UI | Server side (confirm required for delete) passed in HTTP tests |
| Servers: status, health, domain, servers, online users, protocols, server message | new user | Passed | `12-servers-user.png` |
| Servers: speed test run + share link | — | **Untested** | UI shown; the speed-test engine needs the VPS network/tools |
| Profile: name, plan, days, trial, terms I Agree, M-Pesa 0114489522, plans with prices | new user | Passed | `13-profile-user.png` |
| Profile: update panel (Build 11, runtime 1.0.3, Update ID), Sign out | new user | Passed | `14-profile-bottom.png` |
| Profile: App ID import, notifications, time zone, alerts, referrals, help, owner card, admin | — | API-tested only | HTTP tests passed; screens exist in `ProfileScreen`/`MoreScreens` |
| Admin panel: all 10 tabs, overview real counts (1 payment, 1 renew, 5 accounts, 4 app users) | admin | Passed | `17-admin-overview.png` |
| Admin > Payments: app order with M-Pesa message, confirm dialog | admin | Passed | `18-admin-payments.png`, `18b-admin-confirm-dialog.png` |
| Confirm order → granted: alice plan `st14` expires 2027-01-13 | admin | Passed | `19-admin-payments-done.png`; DB `app_orders.status=granted` |
| Confirm renew → account 1 expiry 2027-02-12 (+30 days) | admin | Passed | DB `app_requests.status=approved`; `accounts.expires_at` +30 days |
| Admin > Users: search, days add/reduce control, list with Block / Suspend / +30 / -30 | admin | Passed (shown) | `20-admin-users.png` |
| Admin > Server: real OS, CPU/RAM/Disk bars, uptime, VPS expiry, torrent, maintenance, backups | admin | Passed | `21-admin-server.png`, `22-admin-server-bottom.png` |
| Servers tab admin: notice, VPS expiry date, torrent on/off, backup/restore | admin | Passed (shown) | `23-servers-admin.png`; real backup/restore not run here |
| Admin tabs Plans, Sales, Broadcast, Alerts, Activity | admin | API-tested only | HTTP tests passed; screens exist |
| Imported Telegram user (bot App ID → app) | — | API-tested only | HTTP test imports with a real `app_import_ids` row; the live bot is not reachable from the sandbox |
| Blocked user sees 403 | — | API-tested only | HTTP test `test_09_admin` / `test_10_non_admin_denied` |

## Phone push alerts (added after the first proof run)

| Check | Result | Proof |
|---|---|---|
| Server push tests (fake Expo endpoint) | Passed | `test_app_push.py`: Ran 9 tests — OK |
| Android 13 notification permission dialog on sign-in | Passed | `shots/e2e/24-push-launch.png` |
| Profile: alert switches + Phone alerts row + Turn on button + note | Passed | `shots/e2e/26-profile-alerts.png` |
| Build without `google-services.json`: clear "not set up" message, no token saved | Passed (expected) | `shots/e2e/27-push-not-set-up.png`; `app_push_tokens` = 0 |
| Real push delivered to a phone through Firebase | **Untested** | Needs the owner's Firebase project (see `docs/PUSH_SETUP.md`) |

## Not working or not verified here

1. **Production server not yet updated.** The live server does not have `/api/app/home` and the other new routes until
   the VPS command in the final report runs. The new APK will show errors against the old server.
2. **OS-level actions** (Linux users, Xray reload, `tc` speed limit, live SSH/Xray online counts and devices, speed test
   engine, backup/restore, torrent rules) only run on the VPS and were not executed here.
3. **Push alerts (Firebase)** are not set up; the bell uses in-app unread counts.
4. **QR modal, disconnect/reset/delete UI dialogs, Plans/Sales/Broadcast/Alerts/Activity tabs, Profile sub-screens,
   import by bot App ID, blocked-user screen** were not driven on the emulator; their server logic passed HTTP tests.
