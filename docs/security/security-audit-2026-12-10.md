# Runki Pre-Release Security Audit - 2026-12-10

Auditor: runki-security agent. Authorized testing of the owner's local development environment. No code, `.env` or compose file was modified.

## 1. Scope and method

- Target: backend API at `http://localhost:3000` (Docker `api` + `db`), local Postgres for verification only. Nothing was sent to tunnels, Google, Nominatim, or Gmail. `/api/geocode/*` was probed only with requests the validator rejects (10 requests, none reached Nominatim). Path creation in tests always supplied both labels, so no reverse-geocode call was triggered.
- Method: read all backend source (`backend/src/**`), then black-box tests with throw-away scripts (kept outside the repo, in the session scratchpad). Service-level tests were run inside the container (`passwordAuthService`, `authService`) to avoid the auth rate limiter (20 req/15 min/IP) and to capture codes via the mail-sender hook. HTTP tests covered JWT forgery, IDOR, injection, body handling, rate limiting, business logic and load.
- Test users: `secaudit-{a,b,c,d,g}@example.invalid` (created directly via models / register flow). All removed at the end (section 8).
- Static reviews: git history, `docker-compose.yml`, `Dockerfile`, `app.json`, generated Android manifest, mobile token/cache handling. `npm audit --omit=dev` in the backend container (run once, JSON summary) and in `mobile/`.

## 2. Summary of findings

| ID | Title | Severity | Area | Status |
|----|-------|----------|------|--------|
| H-1 | Postgres published on 0.0.0.0:5432 with a superuser and an 8-character password | High | Config / Docker | Confirmed |
| H-2 | No `trust proxy`: all clients behind a tunnel/proxy share one auth rate-limit bucket (global auth lock-out, includes `/auth/refresh`) | High | Rate limiting | Confirmed (bucket keyed by socket IP, X-Forwarded-For ignored); proxy impact inferred |
| M-1 | Pending sign-up password can be overwritten by anyone who knows the e-mail (verification-flow account takeover) | Medium | AuthN | Confirmed |
| M-2 | Run "cheating": identical/overlapping time windows accepted, 200 km credited in a 4 h window; unlimited paths/runs; arbitrary past dates | Medium | Business logic | Confirmed |
| M-3 | `body-parser` high advisory reachable: gzip body with trailing bytes returns 500 (and any body-parse error is a 500) | Medium | Dependencies | Confirmed (500), DoS impact suspected |
| M-4 | Account enumeration via register (409 `EMAIL_EXISTS`), login (`USE_GOOGLE_OR_RESET`) and forgot-password timing | Medium | AuthN | Confirmed |
| M-5 | Weak password policy (min 8 only, `12345678`/`password` accepted) and no per-account login throttle | Medium | AuthN | Confirmed |
| M-6 | Container runs as root, nodemon (dev) + source bind mount, `NODE_ENV` defaults to development (codes printed to logs, request logger on) | Medium | Config / Docker | Confirmed |
| M-7 | Two Google Maps API keys committed to git (`mobile/app.json`); restrictions unknown | Medium | Secrets | Confirmed (keys in history); restriction suspected |
| M-8 | Geocode: unbounded serial queue, no per-user limit; path creation without labels triggers outbound Nominatim calls | Medium | DoS / third party | Suspected (code review; not load-tested by design) |
| L-1 | Body errors (413 too large, 415 bad encoding, bad gzip) all return 500 and log stack traces | Low | Error handling | Confirmed |
| L-2 | No security headers; `X-Powered-By: Express` exposed | Low | Config | Confirmed |
| L-3 | Unbounded list responses (`GET /api/paths/:id/runs` = 758 KB for 4,084 runs; `GET /api/paths`) | Low | DoS | Confirmed |
| L-4 | Default Node request timeout (slow body kept open > 20 s, up to 300 s) | Low | DoS | Confirmed |
| L-5 | `DELETE /api/me` needs only an access token (no re-authentication) | Low | AuthZ | Confirmed |
| L-6 | Access token stays valid up to 15 min after logout / password reset / reuse detection (stateless) | Low | Session | Confirmed |
| L-7 | Android: `allowBackup=true`, unneeded permissions (`SYSTEM_ALERT_WINDOW`, `READ/WRITE_EXTERNAL_STORAGE`) | Low | Mobile | Confirmed |
| I-1 | `proxy-addr` (critical advisory) and `qs`/`uuid`/`moment` advisories are not reachable today | Info | Dependencies | Confirmed |
| I-2 | Mobile `npm audit`: 45 advisories, all in build/dev tooling pulled by Expo, none in the runtime bundle | Info | Dependencies | Confirmed |
| I-3 | Request logger logs full URLs (token passed as query param is logged) | Info | Logging | Confirmed |
| I-4 | JWT secret: min-length 32 enforced, no entropy check; same secret also keys the e-mail-code HMAC | Info | Config | Confirmed |
| I-5 | Name fields accept control characters / bidi overrides (NUL stored as literal text) | Info | Input handling | Confirmed |
| I-6 | Release manifest has no cleartext opt-in (only debug builds do); release builds need an https API URL | Info | Mobile | Confirmed |

Counts: Critical 0, High 2, Medium 8, Low 7, Info 6.

## 3. Findings in detail

### H-1 Database exposed on all interfaces with weak credentials
- Evidence: `docker compose ps` shows `0.0.0.0:5432->5432/tcp`; `pg_hba.conf` ends with `host all all all scram-sha-256`; the DB user is a Postgres **superuser** (`rolsuper = t`); `POSTGRES_PASSWORD` is 8 characters long (value not printed).
- Impact: anyone on the same LAN/Wi-Fi can try to log in to the DB and, if the password falls, read all users and password hashes or run OS-level actions via superuser features.
- Fix (runki-backend, `docker-compose.yml`): bind to loopback only (`"127.0.0.1:5432:5432"`) or remove the `ports:` entry (the API reaches `db` over the compose network). Use a long random `POSTGRES_PASSWORD`/`DB_PASSWORD`; for production use a non-superuser application role.

### H-2 Shared rate-limit bucket behind a proxy/tunnel
- Evidence: `backend/src/app.js` does not set `trust proxy`; `authRateLimiter` keys on the socket IP. Test: requests with different `X-Forwarded-For` values all decremented the same counter (`remaining=19,18,17,...`), and the 21st request returned 429 for every route under `/api/auth`, including a valid login and `/auth/refresh`.
- Impact: with the Cloudflare tunnel or any reverse proxy all users appear as one IP. 20 requests per 15 minutes in total (every app token refresh counts) means the app breaks with a handful of users, and one attacker can lock everyone out of sign-in/refresh at will.
- Fix (runki-backend): `app.set("trust proxy", <exact hop count or proxy subnet>)` in `backend/src/app.js` so `req.ip` is the real client (do NOT use `true`; see I-1), and update `proxy-addr`/`express` first. Consider a separate, higher limit for `/auth/refresh`, and a per-account key (email) for `/login` and the code endpoints in addition to the per-IP key.

### M-1 Pending sign-up can be hijacked (latest register wins)
- Evidence (service-level test): `register(email, PW_victim)` -> 202; then `register(email, PW_attacker)` for the same unverified e-mail -> 202. Code reissued to the e-mail owner; after the owner verifies, only `PW_attacker` works. Code: `passwordAuthService.register`, "Pending (unverified) sign-up: ... latest attempt wins" (`existing.update({ password_hash, name })`).
- Impact: an attacker who knows a victim's e-mail and registers while the victim is mid-sign-up gets the victim's fresh code mailed to the victim, who enters it as normal; the account is then verified with the attacker's password (account takeover, also name overwrite).
- Fix (runki-backend, `passwordAuthService.js`, `EmailCode` model/migration): store the pending password hash (and name) on the `email_codes` row (or a pending table) and apply it only when the code is verified; do not overwrite `users.password_hash` for an unverified account. Alternatively require the new code to be verified against the password supplied at verification time.

### M-2 Run submission cheating and missing quotas
- Evidence: two identical runs (100 km, 14,286 s, same 4 h window) were both accepted (201); a 139 km path was completed by two requests. Same-window duplicates of 100 m runs were also accepted. Runs dated `0001-01-01` and `1900-01-01` were accepted and affect stats/history. One user created 4,084 runs and 20+ paths without any cap.
- Caveat: the speed cap (7 m/s) and duration checks work as designed (`7.0` accepted, `7.01` rejected; future `ended_at`, `duration > span` rejected). Idempotency by `client_id` and the path row lock work (20 concurrent submits: exactly one 201, no over-credit).
- Fix (runki-backend, `runValidator.js`/`runService.js`): reject runs whose `[started_at, ended_at]` overlaps an existing run of the same user (check inside the locked transaction); require `started_at` within a sane window (e.g. last 30 days); cap runs per day and paths per user (e.g. 100). Accept that client-side GPS data cannot be verified server-side.

### M-3 body-parser advisory is reachable
- Evidence: `npm audit --omit=dev` (backend): `body-parser` high ("DoS via trailing bytes after a compressed request body", range 2.0.0-2.3.0). Test: gzip JSON + trailing bytes -> 500 `Server Error`; a 49 KB gzip of a 50 MB body -> 500 (the limit triggers, but is reported as 500, see L-1). The process did not crash in my tests.
- Fix (runki-backend): `npm update body-parser express` (inside `backend/`, commit the lockfile); pass `express.json({ limit: "20kb", inflate: false })` unless clients send gzip (the mobile app does not).

### M-4 Account enumeration
- Evidence: `register` for an existing verified e-mail returns 409 `EMAIL_EXISTS` (even with the right password it returns 409 in the tested state); `login` for a Google-only account returns 401 `USE_GOOGLE_OR_RESET` without needing a password, while unknown e-mail returns the generic message. `forgotPassword` takes 1.4 ms (unknown) vs 11.7 ms (existing; DB write, and a real SMTP send would add hundreds of ms because it is awaited). Login timing itself is equalized (median 116 ms vs 112 ms): this part is good.
- Fix (runki-backend, `passwordAuthService.js`): always answer register with 202 "verification_required" and send an "already registered" e-mail for existing addresses; return the generic 401 for Google-only accounts on login; send mail without awaiting it (fire-and-forget with logging) in `forgotPassword`/`resendVerification`/`register`.

### M-5 Password policy and brute-force surface
- Evidence: `12345678`, `password`, `aaaaaaaa` pass `registerSchema`. The only brute-force control on `/login` is 20 requests per IP per 15 min; there is no per-account counter, so a distributed attack against one account is unthrottled.
- Fix (runki-backend, `authValidator.js`, `authRateLimiter.js`): reject top-common passwords / require a minimum entropy check (e.g. zxcvbn-style list), add per-email limiter or progressive delay on `/login`.

### M-6 Container and environment hardening
- Evidence: `docker compose exec api id` -> `uid=0(root)`; `Dockerfile` ends with `npm run migrate && npm run dev` (nodemon) and `COPY . .` with a source bind mount; `NODE_ENV` is not set, so `config.nodeEnv` defaults to `development`: request logger is on and `[DEV MAIL] ... code=...` prints verification/reset codes to the log when SMTP is not configured.
- Fix (runki-backend, `Dockerfile`, compose): add a production stage with `USER node`, `CMD ["node","src/server.js"]`, `NODE_ENV=production` (which also makes mail sending fail loudly instead of logging codes), no bind mount. Keep the dev setup in a separate compose override.

### M-7 Google Maps keys in git
- Evidence: `mobile/app.json` (ios `googleMapsApiKey`, android `googleMaps.apiKey`) is tracked; the keys appear in commit `a2f6902` and in the locally generated Android manifest. Keys are `AIza...` (redacted here). Whether they are restricted could not be checked (no external access).
- Impact: abuse and billing if unrestricted. Maps SDK keys are embedded in any APK by design, so the real control is restriction.
- Fix (owner / runki-frontend): in Google Cloud restrict the Android key to package `com.runki.app` + signing SHA-1 and the iOS key to bundle id `com.runki.app`, API restriction to Maps SDK only; set quotas/budget alerts; rotate both keys if they were ever unrestricted (they remain in git history); move them to `EXPO_PUBLIC_*`/EAS secrets via `app.config.js`.

### M-8 Geocode proxy amplification (not load-tested by design)
- Evidence (code): `geocodeService.js` queues every cache-missing lookup in one serial queue (1 req/s) with no maximum queue length and no per-user limit; `pathService.create` calls `reverse` for each missing label (with a 3.5 s deadline, but the queued job still runs). Validation and auth on `/api/geocode/*` were verified (401 without token, 400 for all 9 invalid inputs).
- Impact: any signed-up user can fill the queue with unique queries (memory, latency for every other user) and push the server's public IP over Nominatim's usage policy (ban).
- Fix (runki-backend): per-user rate limiter on `/api/geocode` and on path creation, cap queue length (reject with 429/503 when > N waiting), and cache negative results.

### L-1 500s for client body errors
- Evidence: body > 100 KB, unsupported `Content-Encoding: foo`, and corrupt gzip all return `500 {"message":"Server Error"}`; stack traces are written to the log. Fix (runki-backend, `errorHandler.js`): honour `err.status`/`err.statusCode` for `http-errors` instances (413, 415, 400) and log them at a lower level.

### L-2 Missing security headers
- Evidence: response headers contain `X-Powered-By: Express`; no `X-Content-Type-Options`, `Strict-Transport-Security`, `Cache-Control` on authenticated JSON. CORS is not enabled (OPTIONS with an `Origin` header gets no `Access-Control-*`), which is correct for a mobile-only API. Fix (runki-backend): `app.disable("x-powered-by")`, add `helmet()`, and `Cache-Control: no-store` for `/api`.

### L-3 Unbounded lists
- Evidence: `GET /api/paths/21/runs` returned 758,591 bytes for 4,084 runs. `GET /api/paths` and `listByPath` have no limit/cursor. Fix (runki-backend): paginate (reuse the cursor from `/api/runs`) or cap with a limit, together with the quotas in M-2.

### L-4 Slow-request handling
- Evidence: a connection that announced a body and never sent it stayed open for 20 s (test limit); Node's default `requestTimeout` is 300 s. Fix (runki-backend, `server.js`): set `server.requestTimeout`, `headersTimeout` and `keepAliveTimeout` explicitly (e.g. 15-30 s).

### L-5 Account deletion without re-authentication
- Evidence: `DELETE /api/me` with only a bearer token deleted the account and cascaded all data (verified). A stolen access token can irreversibly delete an account. Fix (runki-backend/runki-frontend): require password (or fresh Google token) in the request body, or a recent-login claim.

### L-6 Stateless access token outlives revocation
- Evidence: after `logout`, reuse detection, and password reset, `verifyAccessToken` still accepts the old access token until `exp` (15 min). Refresh tokens are correctly revoked (rotation, reuse detection revoking all sessions, logout and reset all verified). Fix (optional, runki-backend): add a `token_version`/`password_changed_at` check in `requireAuth` (already doing one DB lookup per request), or keep the TTL short.

### L-7 Android configuration
- Evidence: generated `AndroidManifest.xml` has `allowBackup="true"` (AsyncStorage holds the cached profile, path cache, active run with location track and pending runs; the referenced `secure_store_backup_rules` XML files are not present in the local `res/xml`, they are produced at build time) and requests `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, which the app does not need (dev-client/default additions). `ACCESS_BACKGROUND_LOCATION` is justified (run tracking with screen off) but requires the Play Store background-location declaration.
- Fix (runki-frontend, `app.json`): set `android.allowBackup: false` (or exclude AsyncStorage), add `android.blockedPermissions` for the three unneeded permissions, verify the generated release manifest.

### Info items
- I-1: `proxy-addr` critical advisory (IPv4-mapped IPv6 subnet spoofing) matters only once `trust proxy` is configured (see H-2): upgrade first. Express 5 uses the simple query parser (`tz[a]=b` is not parsed into objects), so the `qs` advisories are not reachable. `uuid` (v3/v5/v6 with `buf`) and `moment` (locale path traversal) are transitive through Sequelize and not reachable.
- I-2: `mobile/` `npm audit --omit=dev`: 45 advisories (2 critical: `shell-quote`, `decode-uri-component`; 18 high), all in Expo/Metro build and dev-server tooling (`tar`, `node-forge`, `ws`, `postcss`, `undici`, ...), not shipped in the app bundle. Run `npx expo install --fix` / upgrade the SDK patch release when convenient.
- I-3: `requestLogger` prints `req.originalUrl`; a client sending `?access_token=` would have the JWT logged (the API itself rejects query tokens, 401). Strip query strings or never log them.
- I-4: JWT secret is 64 characters (strong in practice); add an entropy check and derive a separate key for code HMACs.
- I-5: `name`/labels accept NUL, bidi override (U+202E), emoji. React Native does not render HTML, so no XSS, but reject control characters in `pathValidator.js`.
- I-6: Debug builds allow cleartext (`usesCleartextTraffic=true` in `src/debug`); the release manifest does not. A release build with an `http://` `EXPO_PUBLIC_API_URL` will fail; use https (tunnel/real domain).

## 4. Load test (local, Docker on Windows, nodemon dev server, single Node process)

Method: custom Node script, keep-alive HTTP, 10 s per step, ramp 10 -> 50 -> 100 concurrent connections, 0 errors in every step so no ramp was stopped. Test user had ~20 paths, `POST` targeted one 18,903 km path (worst case: all requests contend for the same row lock). Latency includes the client on the same machine, so absolute rps is conservative.

| Endpoint | Conc. | req/s | p50 ms | p95 ms | p99 ms | Errors |
|----------|------:|------:|-------:|-------:|-------:|-------:|
| `GET /` (baseline) | 10 | 754 | 12 | 27 | 38 | 0 |
| `GET /` | 50 | 828 | 54 | 102 | 141 | 0 |
| `GET /` | 100 | 649 | 121 | 248 | 459 | 0 (max 5.3 s once) |
| `GET /api/paths` | 10 | 148 | 60 | 114 | 187 | 0 |
| `GET /api/paths` | 50 | 140 | 342 | 554 | 688 | 0 |
| `GET /api/paths` | 100 | 251 | 401 | 505 | 602 | 0 |
| `GET /api/stats` | 10 | 145 | 66 | 100 | 134 | 0 |
| `GET /api/stats` | 50 | 169 | 292 | 368 | 414 | 0 |
| `GET /api/stats` | 100 | 120 | 747 | 1837 | 2098 | 0 |
| `GET /api/runs?limit=50` | 10 | 272 | 36 | 49 | 56 | 0 |
| `GET /api/runs?limit=50` | 50 | 240 | 196 | 310 | 389 | 0 |
| `GET /api/runs?limit=50` | 100 | 267 | 373 | 464 | 615 | 0 |
| `POST /api/paths/:id/runs` | 10 | 134 | 74 | 96 | 108 | 0 |
| `POST /api/paths/:id/runs` | 50 | 140 | 361 | 434 | 474 | 0 |
| `POST /api/paths/:id/runs` | 100 | 135 | 760 | 1128 | 1190 | 0 |

Observations: authenticated endpoints plateau at ~120-270 req/s because every request does a user-existence query plus the endpoint query, behind Sequelize's default pool of 5 connections; latency grows linearly with concurrency (queueing, not errors). `/api/stats` is the first to degrade (7 queries per call; p95 1.8 s at 100 connections). `POST` runs serialize on the path row lock at ~135/s, which is far above realistic use. API CPU peaked around 25%, memory 74 -> 189 MB; the machine was never stressed, no crash or restart. Auth endpoints were not load-tested (limiter, bcrypt cost; also would lock the dev app out). Suggestions: raise the Sequelize pool (`max: 20`) and cache the `exists` lookup for a few seconds; add an index review for stats if user history grows.

## 5. What passed

- JWT: missing, garbage, `alg:none` (with/without trailing dot), wrong secret, tampered `sub` with the original signature, wrong issuer, wrong audience, wrong algorithm (HS512 with the right secret) and expired tokens were all rejected with 401. Tokens in the query string are ignored.
- Account deletion: the access token stops working immediately (401), and `paths`, `runs`, `refresh_tokens`, `email_codes` rows cascade-delete (verified with counts).
- IDOR: user B got 404 for GET/PATCH/DELETE/runs list/run submit on user A's path; B's lists, history and stats stayed empty. Ids are validated (`^[1-9]\d{0,9}$`).
- Mass assignment: `user_id`, `completed_distance`, `total_distance`, `completed`, `id`, `path_id`, `created_at` in path/run bodies were ignored (total computed server-side). `role` and `email_verified` are not accepted by any schema. `__proto__`/`constructor` payloads did not pollute (verified, server unaffected).
- Injection: SQL/operator payloads in path ids, `tz`, `before` cursor, `limit`, names and labels were rejected by validators or stored as plain text; stats SQL uses bind parameters; `tz` is allow-listed. Arrays/objects where scalars are expected give 400. NaN/Infinity/1e999, out-of-range lat/lng, tiny/huge numbers, antipodal and polar paths were handled (no 500).
- Refresh tokens: opaque, hashed, rotated; reuse of a rotated token revoked all sessions; logout and password reset revoked refresh tokens; unknown tokens get a generic 401.
- E-mail codes: 6 digits, HMAC-hashed, constant-time compare, 5 attempts then the code is burned (HTTP 429 persisted, even the right code is refused), resend cap 5/h for verification and 3/h for reset (further requests silently skipped), codes single-use, 15 min TTL. Login timing equalized with a dummy hash.
- Google linking: an unverified password pre-registration is stripped of its password and sessions when Google proves ownership (code review), and a second account for one e-mail is prevented (unique lower-case index).
- Business logic: speed cap, duration vs span, future dates, `client_id` replay (same body returned, different path 409, other user's id unaffected), 20 concurrent submits with the same `client_id` (one 201), progress clamped to `total_distance`, completed path rejects new runs.
- Responses never contained `password_hash`; 500 responses do not leak stack traces to the client; CORS is closed by default; secrets are not tracked in git (`.env`, `.env.local` ignored; no JWT/DB/SMTP secrets in history).
- Mobile: refresh token only in SecureStore, access token in memory, per-user AsyncStorage keys cleared on sign-out, no token logging (`console.*` only for a dev warning), API client sends tokens only in the `Authorization` header, deep link scheme `runki` only opens existing authenticated routes.

## 6. Not tested / limits

- Real SMTP, Google ID-token verification, Nominatim behavior and the Cloudflare tunnel (out of scope: no external traffic). H-2's proxy impact and M-8 are therefore based on code and local behavior.
- Auth-endpoint load/stress (rate limiter makes it meaningless and would lock the dev app); distributed brute force.
- Google Maps key restrictions (needs Google Cloud console).
- Dynamic mobile testing (static review only); iOS (no `ios/` directory); Play/App Store release configuration.
- Side effect to note: the rate-limit test (H-2) exhausted the auth limiter for the local IP for 15 minutes; the dev app cannot sign in or refresh until the window resets.

## 7. Recommended order of work

1. runki-backend: H-1, H-2 (+ proxy-addr/body-parser/express upgrades, M-3, I-1), M-1, M-6, M-4, M-5, M-2, M-8, L-1..L-6.
2. runki-frontend: M-7 (with the owner in Google Cloud), L-7, L-5 (re-auth UI), adapt to the register/login response changes from M-4.

## 8. Test-data cleanup (verified)

Deleted via the Sequelize models in the container: users `secaudit-{a,b,c,d,g}@example.invalid` (a, b, c, g by cleanup script; d by `DELETE /api/me` during the test) with all their paths, runs, refresh tokens and e-mail codes (cascade). Verification: `users` total 5 -> 1 (4 test users removed, 0 rows matching `secaudit%` remain), zero orphan rows in `paths`, `runs`, `refresh_tokens`, `email_codes`; the one pre-existing user and their 1 path were not touched. No containers were restarted; `GET /` returns 200. Scripts and tokens live only in the session scratchpad (outside the repo); `git status` shows only the pre-existing untracked agent file plus this report.
