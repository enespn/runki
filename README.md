# Runki

Run anywhere, progress on your dream route. Pick two points on the map (e.g. Istanbul → Milan); the real distance you run with GPS moves you along the great-circle line between them, run after run, until the route is complete.

| Part | Stack |
|---|---|
| `backend/` | Node.js, Express 5, Sequelize, PostgreSQL 15, Docker |
| `mobile/` | React Native 0.81, Expo SDK 54 (dev client), expo-router, react-native-maps |

Sign-in: Google, or e-mail + password (sign-up requires a 6-digit e-mail code; forgot-password uses the same kind of code). One account per e-mail address.

## Prerequisites

- Docker Desktop
- Node.js LTS, Git
- For building the Android app: JDK 17 and the Android SDK (platform 36, build-tools 36.0.0, NDK 27.1.12297006), with `JAVA_HOME` and `ANDROID_HOME` set and `platform-tools` on `PATH`

## Backend

1. Copy `backend/.env.example` to `backend/.env` and fill it in. Required: `DB_*`, `POSTGRES_*`, `JWT_SECRET` (min. 32 chars), `GOOGLE_WEB_CLIENT_ID` (Google OAuth **Web** client id). For e-mail codes: `SMTP_USER`, `SMTP_PASS` (a Gmail **app password**), `MAIL_FROM`. Without SMTP credentials, codes are printed to the API log as `[DEV MAIL]` (non-production only).
2. Start it (migrations run automatically on start):
   ```
   docker compose up -d --build
   ```
3. Check: `http://localhost:3000` returns `{"message":"Backend çalışıyor."}`.

Useful commands:
```
docker compose logs -f api          # API log (dev e-mail codes appear here)
docker compose exec -T api npm test # backend tests (separate runki_test database)
docker compose stop                 # stop, data is kept
```

## Mobile app (Android, physical phone)

1. Create `mobile/.env.local`:
   ```
   EXPO_PUBLIC_API_URL=http://<your-PC-LAN-IP>:3000
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<same Web client id as the backend>
   ```
2. Google Cloud: create an OAuth client of type **Android** in the same project, package `com.runki.app`, SHA-1 of `mobile/android/app/debug.keystore` (`keytool -list -v -keystore mobile/android/app/debug.keystore -storepass android -alias androiddebugkey`). Without it Google sign-in fails with `DEVELOPER_ERROR`.
3. Connect the phone (same Wi-Fi as the PC): Developer options → Wireless debugging → *Pair device with pairing code*, then
   ```
   adb pair <ip>:<pairing-port> <code>
   adb connect <ip>:<connect-port>
   ```
   On Xiaomi/MIUI also enable *Install via USB*.
4. Allow the phone to reach the PC on ports 3000 (API) and 8081 (Metro) through Windows Firewall, limited to the local subnet.
5. First install (builds the dev client, ~15 min):
   ```
   cd mobile
   npm install
   npx expo run:android --device <device-model>
   ```
   `android/` is generated from `app.config.ts` (`npx expo prebuild --clean --platform android`); don't edit it by hand. Rebuild only when a native package or `app.config.ts` changes.
6. Daily use: start the backend, then
   ```
   cd mobile
   npx expo start --dev-client --lan
   ```
   and open Runki on the phone.

Checks: `npx tsc --noEmit`, `npx expo lint`, `npm test` (in `mobile/`).

## Project layout

- `backend/src`: `routes` → `validators` → `controllers` → `services` (business logic, DB) → `models`; migrations in `src/db/migrations`; geo math in `utils/geo.js`.
- `mobile/app`: thin expo-router route files; features in `mobile/src/features/{auth,home,paths,run,stats,history}`; API client in `mobile/src/services/api`; design tokens in `mobile/src/theme`.
- `docs/research`: product research notes.

## Account deletion (14-day grace) and restore

`DELETE /api/me` (and the public web flow below) deactivates the account (`users.deactivated_at`), revokes all sessions and pending e-mail codes, and answers `{ success: true, data: { deletion_scheduled_at } }`. A deactivated account cannot sign in and its e-mail cannot be re-registered (403 `ACCOUNT_DEACTIVATED`). After `ACCOUNT_DELETION_GRACE_DAYS` (default 14) the user and all data (routes, runs, tokens, codes) are permanently deleted by an hourly job in the API (also run at startup); the e-mail can then register again. Within the grace period support can restore it (DB only):

```
docker compose exec db psql -U <POSTGRES_USER> -d <POSTGRES_DB> -c "UPDATE users SET deactivated_at = NULL WHERE email = 'user@example.com';"
```

Public pages served by the API (use these URLs in the store listings): `/privacy` (EN), `/privacy/tr` (KVKK), `/account-deletion` (web account deletion with e-mailed code). Page content lives in `backend/public/`.

## Demo account (App Store review)

`DEMO_EMAIL=... DEMO_PASSWORD=... docker compose exec -T -e DEMO_EMAIL -e DEMO_PASSWORD api npm run seed:demo` (or set them in the environment) creates/updates a verified e-mail/password account with two sample routes and past runs. Idempotent; keep `DEMO_*` out of the production runtime env.

## Deploy

Image: `docker build --target prod backend` (non-root, runs migrations then `node src/server.js`; listens on `PORT`, default 3000; Cloud Run injects `PORT=8080`). Health check: `GET /health` (200, or 503 if the DB is down). Environment variables (names only):

- `NODE_ENV=production`, `PORT`, `TRUST_PROXY=1` (single proxy/tunnel in front)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true` (TLS with certificate verification, e.g. Neon; default off)
- `CRON_SECRET`: enables `POST /internal/purge-deactivated` (`Authorization: Bearer <CRON_SECRET>`, returns `{ success, data: { purged } }`); call it daily from Cloud Scheduler since Cloud Run may scale to zero. Without it the endpoint is 404
- `JWT_SECRET` (min. 32 chars), `GOOGLE_WEB_CLIENT_ID`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (required in production, otherwise codes cannot be sent)
- `ACCOUNT_DELETION_GRACE_DAYS` (default 14), `APP_DEVELOPER_NAME` (shown on the deletion page)
- `DEMO_EMAIL`, `DEMO_PASSWORD`: only when running `seed:demo`
