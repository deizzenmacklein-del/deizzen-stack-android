# Deizzen Stack — Bot to App Feature Map

Source read: `deizzenmacklein-del/deizzen-stack` `main` (`lib/stack/telegram_bot.py`, `bot_store.py`,
`paid_flow.py`, `account_limits.py`, `account_ux.py`, `ssh_accounts.py`, `xray_accounts.py`, `trial.py`,
`referrals.py`, `maintenance_notice.py`, `server_alerts.py`, `vps_expiry.py`, `sales.py`, `backup_manager.py`,
`torrent.py`, `sysinfo.py`, `speed_live.py`, `online.py`, `health.py`, `app_api.py`).

The app uses the same database and storage helpers through new `/api/app/*` and `/api/admin/*` endpoints in
`lib/stack/app_features.py` (server commit on `main`). The server enforces every rule; the app only shows it.
Admin is the app account linked to the Telegram ID in `ADMIN_ID` (bot rule `_is_owner`).

## 1. User menu (bot `mn` / `up`) and where it goes in the app

| Bot button / callback | Bot function | App place | App API |
|---|---|---|---|
| Main menu `m:main` | `menu_text/menu_markup` | Home tab | `GET /app/home` |
| My Accounts `ma` | `_show_accounts` / `ac:<id>` | Accounts tab + account detail | `GET /app/accounts`, `GET /app/accounts/<id>` |
| Monitor `mon` (`mon:ssh`, `mon:xr`) | `monitor_home_text` | Account detail > Monitor row; Servers > Protocols | `GET /app/accounts/<id>/monitor`, `GET /app/servers` |
| My Data & Days `md` | `_show_data_days` | Home plan card, Account detail (bandwidth/days) | `GET /app/home`, `GET /app/accounts/<id>` |
| Renew `ren` / `ren:<id>` | renew request | Account detail > Renew (days + M-Pesa message) | `POST /app/accounts/renew` |
| Top Up `top` / `top:<id>` | top-up request | Account detail > Top up (GB + M-Pesa message) | `POST /app/accounts/topup` |
| Create account `db`, `c:ssh`, `c:trojan`, `c:vless`, `c:vmess` | creation wizard | `+` tab and Home Protocols tiles | `POST /app/create` |
| Can't Connect? `hc` | `cant_connect_intro_text` | Profile > Help > Can't Connect? | `GET /app/profile` + static text |
| Usage History `uh` | `usage_history_intro_text` | Account detail > History | `GET /app/accounts/<id>` (`history`) |
| Setup Guide `sg` | `setup_guide_text` | Profile > Help > Setup Guide | static text |
| Server Status `ss` | `_server_text` | Servers tab | `GET /app/servers` |
| Support `sp` / `spx` | `support_intro_text` | Profile > Help > Support (owner card, Telegram, WhatsApp) | static text + `GET /app/profile` |
| Tips & FAQ `tf` | `tips_faq_text` | Profile > Help > Tips & FAQ | static text |
| Notifications `nt` | inbox | Bell on Home → Notifications screen | `GET /app/notifications` |
| Alert Settings `as` (`as:exp`, `as:dat`, `as:ann`) | `alert_settings_*` | Profile > Alert settings | `POST /app/profile/alerts` |
| My Profile `pf` | `user_panel_text` | Profile tab | `GET /app/profile` |
| Time Zone `tz` / `tz:i:<n>` / `tz:t` | `timezone_*` | Profile > Time zone (Nairobi default) | `POST /app/profile/timezone` |
| Invite a Friend `iv` | `referrals` | Profile > Referrals | `GET /app/referrals` |
| Get App ID / import `gaid` / `iv:` | App ID import | Onboarding and Profile > Connect Telegram bot | `POST /app/import` |
| Request Access `ra` | approval flow | **Removed per rule:** no access request or join approval | signup auto-approves app accounts |
| How It Works `h` | `how_text` | Profile > Help > How It Works (also on landing) | static text |
| Contact / Chat `ct:*` | owner contact | Profile > Owner card @deizzen, Support | `GET /app/profile` |
| View Plans `py` / `py:p:<key>` | paid plans | Profile > Plans and M-Pesa | `GET /app/plans`, `POST /app/orders` |
| Starter / Full plan pick `py:s`, `py:x`, `py:xv` | order wizard | Profile > plan picker (access + Xray type) | `POST /app/orders` |
| Pay via M-Pesa / I Have Paid / Submit `py:go`, `py:paid`, `py:sub` | `paid_pay_text`, `paid_msg_*` | Profile > order box (paste M-Pesa code/message) | `POST /app/orders/<id>/message` |
| Cancel order `py:c` | `cancel_order` | Profile > order box > Cancel order | `POST /app/orders/cancel` |
| Terms / I Agree / Decline `ag:c`, `ag:y`, `ag:n` | `paid_terms_*` | Profile > Subscription and days; Profile > Terms | `POST /app/profile/terms` |

## 2. Account detail actions

| Bot button / callback | Bot function | App control | App API |
|---|---|---|---|
| Turn off / Turn on `mo:offy:<id>`, `mo:ony:<id>` | `account_limits.turn_off_ssh/turn_on_ssh`, `set_xray_account_enabled` | Account detail > Turn off / Turn on (confirmation for off not needed; button is explicit) | `POST /app/accounts/<id>/action` `{action:'off'|'on'}` |
| End sessions `disconnect` | `disconnect_ssh_sessions` | Account detail > Disconnect (confirm) | action `disconnect` |
| Change SSH password `mo:pwy/pwa/pwk` | `change_ssh_password` | Account detail > SSH password > Change / Auto | action `ssh_password` |
| Device limit 1 / 2 / other / unlimited `mo:devs`, `mo:devo`, `mo:devy` | `edit_limits(device_limit=)` | Account detail > Device limit chips | action `devices` |
| Speed limit | `edit_limits(speed_mbps=)` + `apply_ssh_speed_limit` | Account detail > Speed limit + Save | action `speed` |
| Reset ID / password `mo:rsty:<id>` | `_reset_xray_credential`, `change_ssh_password` | Account detail > Reset ID (confirm) | action `reset_id` |
| Copy all / Links / QR `cp:<proto>`, `lk:<proto>` | receipt / share link | Account detail > Copy all, Copy link, Show QR, payload copy | `GET /app/accounts/<id>` |
| Delete account `cd:<id>` | `delete_ssh_account` / `delete_xray_account` | Account detail > Delete account (confirm) | action `delete` with `confirm:true` |
| Server message | stack.conf `SERVER_MESSAGE` | Account detail + Home banner | `GET /app/accounts/<id>` |
| Monitoring `mo:*` | `online.snapshot`, `ssh_usage` | Account detail > Monitor, live devices | `GET /app/accounts/<id>/monitor` |
| Bandwidth | `accounts.used_bytes/quota_bytes` | Account detail > Bandwidth row; list | `GET /app/accounts` |

Both SSH payloads (Reverse Proxy + WebSocket) are returned exactly as `account_ux.ssh_payloads()` builds them from
`stack.conf`. Xray accounts return the share link/QR from `xray_accounts.share_link()` and the stored credential.

## 3. Create account (`+`)

| Bot step | Rule | App field |
|---|---|---|
| Protocol pick | SSH, Trojan, VLESS, VMess | Protocol chips (pre-selected from Home tile) |
| Username | SSH: 1–32 letters, digits, `. _ -`; Xray: validated by `xray_accounts._validate_name` | Optional (auto if empty, server generates) |
| Days | ≤ plan `max_days`, ≤ trial/plan days left | Days (default = max allowed) |
| Data | GB, capped by plan `quota_gb`; 0 = unlimited | Data in GB |
| Devices | Capped by plan `max_devices`; 0 = unlimited; SSH only | Device limit |
| Speed | Mbps, SSH only, 0 = unlimited, capped by plan | Speed limit |
| Password | Auto or custom 3–12 chars, no colon/newline | Auto / My password |
| Review + create | Server enforces everything | Create button → receipt |
| Receipt + Create another / Done | Receipt text + copy + QR | Result view: Copy all, Show QR, Create another, Done |

## 4. Servers

| Bot button / callback | Bot function | App place | App API |
|---|---|---|---|
| Server status `sv` | `_server_text`, `health.score`, `state.snapshot` | Servers tab > Server status, Protocols | `GET /app/servers` |
| Speed test `sv:sp`, `sv:spy` | `speed_live.begin_run/execute_run`, `speedtest_ui` | Servers tab > Speed test (start, live phase/result, share link, copy link) | `POST /app/servers/speedtest`, `GET /app/servers/speedtest/<id>` |
| Admin: CPU/disk/RAM bars | `sysinfo.collect` | Servers tab > Admin: server load bars | `GET /admin/server` |
| Admin: maintenance `mt`, `mt:off`, `mt:on`, `mt:go:*` | `bot_store.maintenance_on`, setting `maintenance` | Servers tab > Admin: Turn maintenance on/off | `POST /admin/maintenance` |
| Admin: notice `mnt`, `mnt:d:*`, `mnt:a:*` | `maintenance_notice.create_notice` | Servers tab > Admin: Send notice (message, minutes, audience); also appears in app notifications | `POST /admin/notice` |
| Admin: VPS expiry `vx`, `vx:date`, `vx:add`, `vx:renew` | `vps_expiry` | Servers tab > Admin: VPS expiry (set/clear date) | `POST /admin/vps-expiry` |
| Admin: backup/restore `bk`, `bu:*`, `br:*`, `bf:*` | `backup_manager` | Servers tab > Admin: Back up now, backup list with Restore (confirm) | `POST /admin/server/action` |
| Admin: torrent blocking `tb`, `tb:on`, `tb:off` | `torrent.set_blocking` | Servers tab > Admin: BitTorrent blocking on/off | `POST /admin/torrent` |

## 5. Profile

| Bot button / callback | Bot function | App place | App API |
|---|---|---|---|
| Profile card | `user_panel_text`, `me_data_account` | Profile header (photo, name, plan, days) | `GET /app/profile` |
| Subscription / days | `paid_flow.get_subscription`, `days_left` | Profile > Subscription and days | `GET /app/profile` |
| M-Pesa | `paid_flow.M_PESA_NUMBER` | Profile > Plans and M-Pesa (copy number) | `GET /app/plans` |
| Plans / order | `paid_flow.submit_order`, `grant_order` | Profile > plan list, order box, order history | `POST /app/orders`, `/message`, `/cancel` |
| App ID import | `app_accounts.redeem_import_id` | Profile > Connect Telegram bot (App ID screen) | `POST /app/import` |
| Notifications | `bot_notifications` + `app_notifications` | Profile > Notifications; Home bell unread count | `GET /app/notifications`, `POST /app/profile/notifications/seen` |
| Time zone (Nairobi default) | `telegram_bot.valid_timezone`, `bot_store.set_user_timezone` | Profile > Time zone chips | `POST /app/profile/timezone` |
| Referrals | `referrals.py` | Profile > Referrals (copy link, share on Telegram) | `GET /app/referrals` |
| How It Works / Setup Guide / Can't Connect / Tips / Support | bot text functions | Profile > Help > Info screens | static text (from bot messages) |
| Owner card @deizzen | `OWNER_USERNAME`, `OWNER_LINK` | Profile > Owner; Support screen | `GET /app/profile` |
| Terms with I Agree | `paid_terms_text`, `set_terms_accepted` | Profile > Subscription and days, Terms screen | `POST /app/profile/terms` |
| Log out | `revokeToken` | Profile > Sign out | `POST /app/logout` / `/pair/revoke` |
| Check for updates | `expo-updates` | Profile > App updates; landing | `update-manifest.json` + EAS Update |

## 6. Admin panel (bot `ap`)

| Bot button / callback | Bot function | App place | App API |
|---|---|---|---|
| Dashboard `ap`, pending counters | `admin_panel_text` | Admin > Overview | `GET /admin/overview` |
| Users `us:<page>`, `us:s` | `_show_admin_users` | Admin > Users (search) | `GET /admin/users` |
| User block / suspend / unblock `ua:*` | `set_user_status` | Admin > Users > Block / Suspend / Unblock | `POST /admin/users/action` |
| All accounts `aa:<page>` | `_show_admin_accounts` | Admin > Accounts | `GET /admin/accounts` |
| Add / reduce days `aa:add*` | `account_limits.adjust_expiry` | Admin > Users and Accounts (`+N days`, `-N days`) | `POST /admin/accounts/action` |
| Renewals `rn:*`, Top Ups `tp:*` | `bot_store.decide_renewal/decide_topup` | Admin > Payments (app requests + bot requests) | `POST /admin/requests/<id>/decide` |
| Paid Requests `pr:*` | `paid_flow.grant_order/reject_order` | Admin > Payments (app orders + bot orders) | `POST /admin/orders/<id>/decide` |
| Plans `pl:*` | `bot_store.create_plan/update_plan`, `apply_plan_speed` | Admin > Plans (view, edit limits, prices) | `GET /admin/plans`, `POST /admin/plans/<id>` |
| Sales `sl:*` | `sales.totals/history` | Admin > Sales (bot + app totals, history) | `GET /admin/sales` |
| Broadcast `bc` | admin broadcast flow | Admin > Broadcast (app + bot notifications) | `POST /admin/broadcast` |
| Alerts `alrt`, `sa:*` | `server_alerts`, `health.checks` | Admin > Alerts; Servers > Admin load | `GET /admin/alerts`, `POST /admin/alerts/prefs` |
| Activity log `lg:<page>` | `operations` table | Admin > Activity | `GET /admin/activity` |
| Requests `rq:*` (approve/reject) | `pending_users`, `bs.decide_subscription` | **Not shown per rule:** no access request or join approval. Bot setting kept unchanged; app signup is auto-approved. | — |
| App Users `apu:*` | `list_app_accounts`, `approve_app_account` | Admin > Users (kind app) | `GET /admin/users?kind=app` |
| VPS expiry `vx`, Torrent `tb`, Backup `bk`, Maintenance `mt`, Notice `mnt` | see Servers table | Servers tab (admin) / Admin > Server | `/admin/vps-expiry`, `/admin/torrent`, `/admin/server/action`, `/admin/maintenance`, `/admin/notice` |

## 7. Rules enforced on the server (`app_features.py`)

- **No access request or join approval**: `POST /api/app/signup` approves the app account at once and grants the trial.
  Imported Telegram accounts keep their bot status; the app does not create bot access requests.
- **One 2-day trial per phone/account or imported Telegram account**: one SSH plus one Trojan/VLESS/VMess slot.
  Trial clock starts with the first trial account. `trial_ended` / trial end time is enforced; due trials are
  expired through `trial.end_due_trials` (bot users) or `trial.end_trial_account` (app-only users).
  12-hour warning text/message is kept from the bot reminder worker (`paid_flow.reminder_kind`). Sessions end at expiry
  via the existing expiry worker (`ssh_accounts.expire_due_accounts`, `xray_accounts.expire_due_accounts_xray`).
- **Standard allows 2 accounts per user**: `bot_plans.Standard.max_accounts` (default 2). Account limit, protocol,
  devices, data, speed and days are capped in `_post_create` with values from the plan; client values are never trusted.
- **Renew / top up**: `POST /app/accounts/renew|topup` stores the request with the M-Pesa message/code
  (`paid_flow.extract_code`). The same code cannot be used twice across app orders, app requests and bot orders.
  Admin confirms in Admin > Payments; only then are days added (`adjust_expiry`) or GB added (`edit_limits` + re-enable).
  Users without Telegram do all of this in the app.
- **Payments**: plans/prices come from `paid_flow.PLANS` and `paid_flow.M_PESA_NUMBER` = 0114489522 (Pochi la Biashara).
  Starter plans allow SSH or Xray; full plans allow SSH + Xray. Order → pay → paste code → admin confirm → applied.
  App-order confirmation extends `bot_paid_subs` for Telegram-linked users and `app_accounts.plan_expires_at` for app-only users.
- **Bot orders/requests still work**: Admin > Payments shows both app and bot pending orders/requests and can confirm them
  (`paid_flow.grant_order`, `bot_store.decide_renewal/decide_topup`).
- **Admin role**: everything under `/api/admin/*` requires the signed-in app account's `tg_id` to equal `ADMIN_ID`
  (same rule as bot `_is_owner`). Non-admin gets 403. The owner account cannot block itself.
- **Users see only their own data**: account list/detail/action check ownership (`bot_ownership` for Telegram users,
  `app_account_owner` for app accounts). Admin sees all.
- **Confirm before permanent actions**: delete, reset ID, block, reduce days, confirm payment, restore backup and
  backup creation show a confirmation; the server requires `confirm:true` for delete, backup and restore.
- **Blocked users**: blocked/suspended/rejected Telegram users and blocked app accounts get 403 on every app feature.
- **SSH speed limit**: written by `account_limits.edit_limits(speed_mbps=…)` → `apply_ssh_speed_limit` (same code the
  bot uses). Stored value (`rate_limit_kbps`) and UI are tested; live enforcement needs the VPS (tc + relay token buckets
  in `ssh_http.py`, unchanged).
- **Never changed**: `ssh_http.py`, ports 80/443, tunnelling, `deizzen-hostintel`, `neverbandits`. The server update
  script explicitly skips `ssh_http.py`.

## 8. Messages

Bot text functions map to app copy in these places:

- Welcome / How It Works / pending / approved / rejected → app landing, Profile > Help, no approval states in app.
- Trial texts (trial ready, 12-hour warning, trial ended) → Home trial card, Profile trial card, notifications.
- Plan/order texts (plans, order, pay via M-Pesa, send payment message, received, could not confirm, cancelled,
  congrats, terms, declined, ready, limit) → Profile > Plans and M-Pesa + order box + notifications.
- Account wizard texts (intro, password, expiry, data, devices, review, creating, success, done, receipt) → `+` screen
  and receipt result view.
- Account controls (locked, password confirm, devices confirm, turn off/on confirm, disconnect confirm, reset confirm) →
  Account detail confirmation dialogs and rows.
- Profile texts (time zone, alerts, setup guide, tips, support, top up) → Profile and Help screens.
- Admin texts (dashboard, requests, users, accounts, plans, payments, server, broadcast, alerts, sales, VPS expiry,
  torrent, referrals, activity, backup, maintenance, notice) → Admin panel sections and Servers admin section.
- Top-up/renew approved/declined texts → notifications after admin decision.

## 8b. Admin (all accounts), Telegram admin roles, Members Chat, auto update

- **Admin manages every account**: the admin role opens any member's account from Admin > Accounts > **Manage**
  (Account detail in admin mode, back returns to Admin). On any account the admin can do everything the owner can:
  turn on/off, devices, speed limit, password, reset ID, disconnect, delete (with confirm), add or reduce days, and a
  direct **top-up (GB)** without payment. Server side `_owns()` returns true for admin, `/api/admin/accounts/action`
  accepts the same actions as `/api/app/accounts/<id>/action`, plus `topup`. Members still get 403 on other accounts.
- **Telegram admin roles apply in the app**: `_admin_tg_ids()` = `ADMIN_ID` plus every `bot_users` row with status
  `owner` or `admin`. An app account linked to such a Telegram ID signs in with `me.is_admin = true` and gets Admin.
  Promoting/demoting in Telegram takes effect at the next sign-in/refresh.
- **Members Chat**: one community room (`general`, "Members Chat") for signed-in app accounts.
  - Chat tab in the bottom bar (and Chat tile on Home) with an unread badge (`/app/home` → `chat_unread`).
  - `GET /api/app/chat[?after=<id>]` (latest 100, poll for new), `POST /api/app/chat` (`text`, max 1000 chars,
    10 messages per 30 s), `POST /api/app/chat/read` (`last_id`), `POST /api/app/chat/<id>/delete`.
  - Members remove their own messages; the admin removes any message (soft delete: "Message removed").
    Deleted rows stay in the room for context. No per-message push alerts.
  - Tables `chat_messages`, `chat_reads`, created by `app_chat.ensure_tables`.
- **Auto update**: the app checks for an over-the-air update on every start (`autoApplyUpdate` in `src/updates.ts`),
  downloads it and reloads at once, so current users get JS changes without downloading a new APK and without using
  the Profile update panel. The Profile panel still shows the update button as a manual fallback.
  The latest release APK is rebuilt after JS changes so new users who download the link get everything embedded;
  their app then keeps itself updated the same way.

## 9. Known gaps or not working (honest list)

1. **Phone push alerts (Firebase)**: server + app code are built (see `docs/PUSH_SETUP.md`). Push delivery still
   needs the owner's Firebase project: `google-services.json` in the repo root and the FCM V1 key uploaded to Expo
   credentials. Until then the app shows "Phone alerts are not set up in this app build yet"; in-app bell works.
2. **OS-level actions cannot be tested off the VPS**: real `useradd/chpasswd/chage/userdel`, Xray config reload,
   `tc` speed limits, torrent blocking, backup create/restore, speed test engine, live SSH/Xray online counts and
   protocol checks depend on the server's systemd/Xray/Linux tools. The API code calls the same bot helpers; the
   final proof marks these honestly.
3. **App-only payments are in `app_orders`, not `bot_paid_orders`**: they show in the app Admin > Payments; the bot's
   old Paid Requests screen only shows bot orders. Bot orders still show in the app Admin > Payments and can be confirmed there.
4. **Referrals** need a Telegram account (link uses Telegram start payload), same as the bot.
5. **Terms acceptance** for app-only users is stored as a setting acceptance (`terms:<id>`); for Telegram-linked users it
   also updates `bot_paid_subs.terms_accepted`.
6. **Chat and admin account changes depend on the server**: they are live only after the VPS runs the stage2 update
   with server `main` commit `f8e5199` or later. Admin OS actions (password, reset ID, delete) call the same VPS helpers
   as the owner flow and cannot run in the sandbox; API tests cover auth, ownership, days, top-up, speed, devices and
   chat. Chat has no push alert per message; unread badge updates on Home refresh and every 4 s while Chat is open.
