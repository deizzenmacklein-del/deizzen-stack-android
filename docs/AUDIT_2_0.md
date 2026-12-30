# DEIZZEN STACK 2.0 — Audit (Phase A)

Date: 2026-12-30
Branch: preview (app) / main (server copy in `.work/stack`)
Scope: source audit only. No production deploy was done from this chat.

## 1. What this repo is

- Android app: Expo + React Native (`expo` 58, RN 0.88, React 19).
- Backend/server code snapshot: `.work/stack` (Python, SQLite, Telegram bot, app API, workers).
- App talks to `https://panel.deizzen.net/api` (`EXPO_PUBLIC_API_BASE` can override).
- OTA updates: EAS Update, branch/channel `preview`, runtime `1.0.4`.
- APK build: EAS Build, package `com.deizzen.stack`.

## 2. Existing app features (confirmed in code)

| Area | Status | Evidence |
|---|---|---|
| Auth landing / sign up / log in | Existing | `src/screens/AuthLandingScreen.tsx`, `SignUpScreen.tsx`, `LoginScreen.tsx`, `src/auth/useAuth.ts` |
| Telegram import (App ID) | Existing | `src/screens/ImportScreen.tsx`, `/api/app/import` |
| Profile setup / photo / name | Existing | `ProfileSetupScreen.tsx`, `ProfileScreen.tsx`, `useProfilePhoto.ts` |
| Token storage | Existing | `src/auth/tokenStore.ts` (SecureStore) |
| Home dashboard | Existing | `HomeScreen.tsx`, `/api/app/home` |
| Accounts list/detail/actions | Existing | `AccountsScreen.tsx`, `/api/app/accounts*` |
| Create account | Existing | `CreateScreen.tsx`, `/api/app/accounts/create` |
| Servers/health | Existing | `ServersScreen.tsx`, `/api/health`, `/api/stats` |
| Notifications | Existing | `MoreScreens.tsx` Notifications, `/api/notifications/*` |
| Admin panel | Existing | `AdminScreen.tsx`, `/api/admin/*` |
| Members chat (single room) | Existing | `ChatScreen.tsx`, `/api/app/chat*` |
| Push token register | Existing | `src/push.ts`, `/api/app/push/register` |
| OTA update check | Existing | `src/updates.ts`, `ProfileScreen` |

## 3. Existing backend features (confirmed in `.work/stack`)

- App API + auth + pairing + import: `lib/stack/app_api.py`, `app_accounts.py`.
- Plan/trial/account/admin features: `lib/stack/app_features.py`.
- Members chat (one room): `lib/stack/app_chat.py`.
- Push registration: `lib/stack/app_push.py`.
- SSH/Xray account creation and limits: `ssh_accounts.py`, `xray_accounts.py`, `account_limits.py`.
- Telegram bot, sales, referrals, notifications, workers: present in `lib/stack/`.

## 4. Gaps vs the 2.0 request

Not implemented (real, not mocked):
- Full social network (profiles, posts, feed, likes, comments, follows, bookmarks, reports).
- Reels (vertical video feed, upload, playback lifecycle).
- Stories (24h server-enforced expiry, viewer, reactions).
- Private 1:1 messaging and group messaging with real-time transport.
- WebSocket authenticated real-time layer.
- Media upload/storage pipeline, thumbnails, video processing.
- Community moderation admin (posts/comments/stories/videos/groups/reports).
- Unified search/discovery backend.
- End-to-end device tests for new social features.

## 5. Constraints found

- No Android device/emulator in this workspace.
- No running backend connected to this workspace.
- Expo free Android build quota was hit earlier (resets Jan 1 2027).
- Real-time messaging, push delivery, and media processing need server-side deployment and infra.
- This chat can change code in the app repo and `.work/stack` snapshot; it cannot safely deploy production backend.

## 6. Safe increment delivered in this pass

- Design tokens refreshed toward the requested blue identity.
- Navigation moved to 5 tabs: Home, Accounts, Community, Messages, Profile.
- Existing features kept reachable (Create, Admin, Servers, Notifications, Import).
- Home/Accounts/Profile visuals refreshed without removing data/actions.
- Community and Messages screens added as real app screens.
- Backend: community posts/messages foundation started only where safe and testable; no fake endpoints.

## 7. Blocked / next

- Deploy backend changes to VPS and run migrations.
- Add real media storage and video processing service.
- Add authenticated WebSocket transport and message delivery state.
- Add device tests on Android.
- Build and publish APK when Expo quota/plan allows.
