# Phone push alerts — what is built and what you must do

## What the code now does

- App registers this phone for push after sign-in (asks Android 13 notification permission once) and removes it on
  sign out. Profile > Alert settings shows "Phone alerts: On/Off" and a "Turn on phone alerts" button.
- Alerts sent to the phone:
  - **Account expiry**: 12 hours before an account expires, when it expires (sessions ended), and 12 hours before a paid
    plan or free trial ends. Sent by the expiry worker (`lib/stack/expiry_worker.py` → `app_push.run_expiry_alerts`).
  - **Data**: at 80 % and 100 % of an account's data (`lib/stack/bandwidth_worker.py` → `app_push.run_data_alerts`).
    A top-up or renewal re-arms the alert. Sent once per level per quota period.
  - **Announcements**: admin broadcast and admin notice.
  - **Payment decisions**: order granted/rejected, renew/top-up approved/rejected (always sent; no switch).
    Bot-side decisions also push to the app account linked to that Telegram ID (`bot_store.notify` hook).
- Alert switches (Expiry / Data / Announcements) in Profile control the push, not only the in-app list.
- Server: `lib/stack/app_push.py`, tables `app_push_tokens` and `app_push_log`, routes
  `POST /api/app/push/register`, `POST /api/app/push/unregister`; `GET /api/app/profile` includes `push.devices`.
- Delivery uses the Expo push service (free). The server needs no Firebase key. The phone build needs Firebase config
  so Android can receive pushes.
- Tests: `python3 -m unittest lib.stack.test_api.test_app_push -v` (9 tests, fake Expo endpoint, no account needed).

## What only you can do (Firebase steps)

1. Go to https://console.firebase.google.com and sign in. Click **Create a project** (any name, e.g. Deizzen Stack).
   Google Analytics is not needed.
2. In the project, click the Android icon (**Add app**). Use package name exactly:
   `com.deizzen.stack`. Give any nickname (e.g. Deizzen Stack). Register the app.
3. Click **Download google-services.json**. Save the file as `google-services.json` in the **root of the
   `deizzen-stack-android` repo** (same folder as `app.json`). This file is app configuration, not a password, but do
   not paste it in chat. Commit and push it to `preview` (or send it to me through the project files, and I will
   commit it). The build plugin already picks it up when the file is in the root.
4. Upload the FCM V1 key for the Expo push service. Expo sends the push to Firebase, so Expo needs permission:
   - Firebase console → gear icon → **Project settings** → **Service accounts** tab → **Generate new private key**.
     A JSON file (private key — keep it secret) downloads.
   - Open https://expo.dev/settings/credentials (or run `eas credentials`, choose the Android app, then
     Push Notifications → FCM V1 → upload the JSON key). Upload the private key JSON for the `com.deizzen.stack` app.
   - Do not commit the private key. It is only uploaded to Expo.
5. Tell me after steps 3 and 4 are done (or just push the repo with `google-services.json`). The push of
   `google-services.json` triggers the Build APK workflow automatically. New APK: version 1.0.4, versionCode 12,
   runtime 1.0.4. Install it once, open the app, sign in, allow notifications.
6. Test: Profile → "Phone alerts" should show `On (1 device)`. Use Admin → Broadcast to send an announcement; the
   phone should show a notification. Tap it: the app opens the Notifications screen.

## Until step 3 and 4 are done

- The current app (1.0.3) has no phone push. The 1.0.4 build without `google-services.json` still builds and runs,
  and Profile shows "Phone alerts are not set up in this app build yet" when you tap "Turn on phone alerts".
- In-app notifications (bell + Notifications screen) work now.
- The server side must be deployed with the VPS command in the final report before any push can be sent, because
  `/api/app/push/register` and the workers live in the new server `main`.

## What was verified (and what was not)

Verified on 2026-12-30:
- Server: `python3 -m unittest lib.stack.test_api.test_app_push -v` → 9 tests OK (fake Expo endpoint):
  token register/validate/replace/unregister, payment decision push (grant/reject), broadcast and notice push,
  alert switches (announcements/data/expiry off stops push; payments always pass), data 80 %/100 % once per level
  and re-armed by top-up, 12-hour expiry + expired + plan-ending alerts, dead token (`DeviceNotRegistered`) removed,
  bot `bs.notify` push hook for a Telegram-linked app account, and network failure never breaking an API request.
  Existing `test_app_features` (10 tests) still pass.
- App on Android 13 emulator (test APK build 17, version 1.0.4 / versionCode 12, installed over 1.0.3):
  system notification permission dialog appears after sign-in (`shots/e2e/24-push-launch.png`), Profile shows the
  Phone alerts row, switches, note and "Turn on phone alerts" (`shots/e2e/26-profile-alerts.png`). Without
  `google-services.json` the app shows "Phone alerts are not set up in this app build yet" and registers no token
  (`shots/e2e/27-push-not-set-up.png`, DB `app_push_tokens` = 0). Expected.
- Release APK build 16 (arm64) built without `google-services.json`: 13,072,001 bytes.

Not verified here (needs your Firebase project and the VPS):
- A real notification arriving on a phone through Firebase. That needs `google-services.json` in the build and the
  FCM V1 key in Expo credentials. After those are in place, rebuild the APK and send a test broadcast.
- Real worker runs on the VPS (`deizzen-stack-expiry.timer`, `deizzen-stack-bandwidth.timer`); the new calls are in
  place, and the tests call the same functions directly.
