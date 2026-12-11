# Runki Feature and Product Research (2026-11-18)

Legend: **[Fact]** = sourced from a URL in section 7. **[Judgment]** = my own interpretation. Many review-analysis sources are AI-generated aggregators (Unstar, Marlvel, Kimola, Chrome-Stats); treat them as directional only. I did not invent any statistics.

## 1. Executive summary

- Runki's core (any two points, great-circle line, real GPS distance applied as progress) already works. The biggest gap is that the virtual route is **only a straight line with no "world" around it**. The competitor users praise most (The Conqueror) wins on what you see while progressing: Street View, virtual postcards, medals. [Fact: Trustpilot summaries, section 7] [Judgment: this is Runki's main opportunity.]
- Backend data model today: `Path` has only start/end/current coordinates plus completed/total distance. `Run` has distance, duration, started/ended. No waypoints, no run track, no milestones, no social tables. Most new features need 1-2 new tables.
- Cheapest high-impact wave: milestones and "passing near" place cards (Wikipedia GeoSearch is free and keyless), multi-stop routes (waypoints), audio cues (expo-speech), haptics (already installed), achievements and goals (no new services).
- Common complaints about mature apps: phantom GPS distance, drift under trees, audio cues desyncing or cutting out, battery drain on long runs, paywalls on basic features, and tracker-sync duplicates (Apple Health/Google Fit). Runki's GPS filter already addresses jitter and jumps; keep that as a strength.
- Play Store: background location needs a Permissions Declaration, prominent in-app disclosure and a demo video; a `location` foreground service is also reviewed. Runki enables both, so plan this before any public release.
- Health Connect / HealthKit are feasible with dev client config plugins but are not a priority: Runki measures its own GPS distance. Their value is importing watch/treadmill data, which brings duplication and anti-cheat problems. Defer.
- Recommended order: (1) content around the route, (2) retention loop, (3) social (friends, shared routes), (4) release readiness and integrations.

## 2. Competitive landscape

### 2.1 Virtual-distance / challenge apps
| App | Does well | Complaints / gaps | Source |
|---|---|---|---|
| The Conqueror | Route-based challenges with Street View, virtual postcards, physical medals, tracker sync (Fitbit etc.) | Navigation and clunky UI; Google Fit / Apple Health sync glitches (duplicates, missing posts); app going blank; sharing progress issues; limited content in some challenges; slow medal shipping (aggregator-sourced) | [Trustpilot](https://uk.trustpilot.com/review/www.theconqueror.events?page=3), [justuseapp](https://justuseapp.com/en/app/1539543704/the-conqueror-challenges/reviews), [Chrome-Stats](https://chrome-stats.com/d/id1539543704) |
| My Virtual Mission | User draws a route; snap-to-roads lets you see Street View along it; team progress, leaderboards, newsfeed; for individuals, companies, charities | Landmarks not confirmed; English only per a competitor page (interested source) | [How it works](https://www.myvirtualmission.com/how-it-works), [help](https://mvmhelp.myvirtualmission.com/en/articles/5357849-my-virtual-mission-app) |
| Remote Walk | Announces landmarks by audio as you pass them | Not examined in depth | [App Store](https://apps.apple.com/us/app/id1446750501) |
| Big Team Challenge | 300+ preset virtual routes, team step challenges | Corporate focus | [site](https://www.bigteamchallenge.com/info/step-challenge-app) |

[Judgment] These apps mostly sell preset routes or snapped drawn routes to teams. Runki's "any two places on Earth" is more personal, but lacks their journey feel. Do not clone them; borrow the pattern that the progress marker passes through recognisable places.

### 2.2 General running apps
- **Zombies, Run!**: audio drama while running; missions of about 30 min, radio messages between music tracks, supplies collected to build a base, interval and virtual race modes; first four missions free, rest paid. [Fact: [Sarasota Magazine](https://www.sarasotamagazine.com/health-and-fitness/2015/05/the-zombies-run-app), [App Store](https://apps.apple.com/au/app/zombies-run/id503519713)] [Judgment: narrative audio is a strong retention hook; a light version for Runki is a narrator announcing places you pass.]
- **Strava / Nike Run Club / Runkeeper**: complaints include phantom distance when standing still, drift under trees, audio cues cutting out or desyncing, battery drain on long runs, and monetization (Runkeeper moved pace zones/live tracking to a paid tier; Strava paywall; NRC described as fully free). [Fact, aggregator-sourced: [Unstar](https://unstar.app/blog/nike-run-club-strava-runkeeper-mapmyrun-adidas-running-apps-ranked-2026), [Kimola NRC](https://kimola.com/reports/unlock-insights-nike-run-club-app-user-feedback-report-google-play-en-us-145134), [Active.com](https://www.active.com/running/articles/the-pros-and-cons-of-the-top-rated-running-apps)]
- [Judgment] Avoid paywalling core tracking, GPS inflation and unreliable audio. Copy simple summaries, shareable cards and streaks.

## 3. Feature opportunities (prioritized)

Effort: S = days, M = 1-2 weeks, L = multi-week.

| # | Feature | Why for Runki | Value | Effort | Dependencies / cost | Risks |
|---|---|---|---|---|---|---|
| 1 | Milestones on the route (25/50/75/100 %, every N km, "crossed into X") with celebration, haptic, share card | Gives the straight line meaning; nearly free | H | S | Mobile logic from `virtualProgress.ts`; optional `path_milestones` table. No paid service | Low |
| 2 | "You are near X" place cards: sample points on the great circle, look up nearby Wikipedia articles / cities | Core of the journey feel | H | M | Wikipedia `list=geosearch` (free, no key, default 10 km radius, ~500 results/page, uses GeoData coordinates) [MediaWiki](https://www.mediawiki.org/wiki/API:Geosearch). Do it on the backend, precompute at route creation, cache. Nominatim reverse (already used) gives city/country; follow its usage policy | Uneven coverage; ocean stretches need fallback text; CC BY-SA attribution |
| 3 | Multi-stop routes (A->B->C) | Natural extension of "dream trip" | H | M | `path_waypoints` table; progress sums leg lengths; polyline on map. No external service | Migrating existing paths; UI |
| 4 | Imagery at the current virtual position | Answers The Conqueror's most-praised feature | M-H | M | Mapillary: documented as free, community coverage uneven [FAQ](https://help.mapillary.com/hc/en-us/articles/8348198426396-Mapillary-FAQ). Google Street View Static: pay-as-you-go, about $0.007 per panorama at low volume per Google's page (verify; the $200 credit ended 2025-03-01) [Google](https://developers.google.com/maps/documentation/streetview/usage-limits?hl=vi). Wikimedia Commons thumbnails: free | Great-circle points are often at sea or remote, so no imagery; Google cost and caching ToS. [Judgment] Start with Commons/Wikipedia thumbnails tied to #2 |
| 5 | Audio cues (TTS): km splits, "50 % reached", "passing X" | Hands-free; known pain point elsewhere | H | S-M | `expo-speech` (SDK 54, Android+iOS) [docs](https://docs.expo.dev/versions/v54.0.0/sdk/speech); silent on iOS devices in silent mode | Audio focus/ducking with music; behavior with screen off unverified, device test needed |
| 6 | Haptic cues (km, milestone, pause/resume) | `expo-haptics` already installed | M | S | None | Minimal |
| 7 | Achievements/badges, streak freezes, weekly goals, reminders | Retention without social | H | M | Backend `achievements` or derived from runs; `expo-notifications` local reminders [docs](https://docs.expo.dev/versions/v54.0.0/sdk/notifications) | Permission fatigue |
| 8 | Profile and friends (opened up by own Google OAuth + JWT: you now own the user table, name, photo) | See friends' progress | H | M-L | `friendships` table, invite code | Privacy: share only progress along the virtual line, never live location |
| 9 | Shared / team routes (several users contribute distance) | Main pattern of Conqueror / My Virtual Mission | H | L | `groups`, `group_paths`, `contributions`, leaderboards | Anti-cheat, moderation |
| 10 | Share card image after a run | Free marketing | M | S-M | `react-native-view-shot` + `expo-sharing` (SDK 54 compatibility not verified) | Low |
| 11 | Actual run track on a map in history | Users expect it | M | M | Store simplified polyline per run (not stored today) | Storage; privacy (offer start/end trimming) |
| 12 | Interval / pace goals | Parity | M | M | Local only | Scope creep |
| 13 | Health Connect / HealthKit | Watch users | M | L | `react-native-health-connect` (Expo plugin, dev build, minSdk 26) [GitHub](https://github.com/29ki/react-native-health-connect); iOS `react-native-health` or `@kingstinct/react-native-healthkit`, dev client [Expo.md](https://github.com/dimitris4/react-native-health/blob/master//docs/Expo.md). SDK 54 compatibility not confirmed | Sync duplicates (top Conqueror complaint); store review of health data |
| 14 | Offline maps | Weak-signal trails (GPS tracking already works offline) | L-M | L | `react-native-maps` only has `LocalTile`; real offline regions point to MapLibre RN (dev build) [guide](https://www.pkgpulse.com/guides/react-native-maps-vs-mapbox-rn-vs-maplibre-rn-mobile-2026); OSM public tiles forbid bulk download, so paid or self-hosted tiles | Large map-stack change; cost. [Judgment] Not now |
| 15 | Smartwatch companion | Phone-free runs | L | L | Native Wear OS / watchOS, outside Expo managed flow | Very high effort; skip until traction |

## 4. Improvements to existing features

Grounded in `mobile/src/features/*` and `backend/src/*`.

**Route creation (`paths/`)**
- Show ETA at a typical pace ("at 5 km/week about N months") so users calibrate ambition. [Judgment]
- Preset inspiration routes (capital to capital, coast to coast), static data on the backend; zero cost.
- Warn when the line is mostly ocean (affects place cards and imagery).
- Allow editing the end point or adding waypoints after creation (only rename exists via `PATCH`).
- Auto-suggest the route name from `start_label`/`end_label`.

**Run mode (`run/`)**
- GPS: the filter in `constants.ts` (50 m max accuracy, 8 m/s cap, 3 m jitter, jump re-anchor) is sensible and targets the industry's main complaint. Possible upgrades: auto-pause on prolonged standstill; prompt "Are you running?" if speed stays above a running cap (cycling/driving detection); adaptive filter. [Judgment]
- `BestForNavigation` with 5 m / 2 s intervals is battery-hungry on long runs. Offer a battery-saver mode (`Accuracy.High`, larger intervals) and measure. [Judgment; battery drain is a documented complaint elsewhere.]
- Show "distance to next milestone" on the active view and virtual map.
- Server-side plausibility checks in `runService` (average speed, duration vs distance) so future leaderboards are trustworthy.

**Stats (`stats/`)**
- Personal bests (fastest 1 km / 5 km), monthly view, goals with progress ring, "you have run the width of Europe" equivalents, streak freezes so an injury does not erase a streak.

**Home / Path detail**
- Next milestone, ETA at recent pace, timeline of crossed places, completed-routes trophy gallery (`completed_at` already exists).

**Resilience**
- Offline queue and crash recovery already exist and are a differentiator; keep sync state visible (`PendingRunsBanner`).

## 5. Technical notes for the stack (Expo SDK 54 dev client)

- **Background location / Play policy**: background location needs the Permissions Declaration with a video, prominent in-app disclosure and minimum-scope justification; a `location` foreground service on Android 14+ needs `FOREGROUND_SERVICE_LOCATION` and a demo video; without approval updates can be blocked. [Fact: [Play Console help](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en), [Radar guide](https://radar.com/blog/guide-to-play-store-background-location-approval)] [Judgment: a run tracker is a standard accepted use. Turn `PermissionGate` into the prominent disclosure, match wording to the `app.json` strings, and record a 30-60 s video before the first Play submission. Not a blocker for development.] No Expo-specific policy source found; verify the generated manifest.
- **TTS**: `expo-speech` exists for SDK 54. Unverified behavior with screen off under the foreground service; test on a device. Fallback: pre-recorded clips with `expo-audio`.
- **Notifications**: `expo-notifications` for local reminders/milestones; local-only use can skip push entitlement. Remote push needs EAS/FCM credentials; defer.
- **Haptics**: `expo-haptics` already installed.
- **Health**: dev client only; see #13; SDK 54 compatibility unconfirmed.
- **Wearables**: no managed Expo path.
- **Offline maps**: see #14; keep Google Maps for now.
- **Data services**: Wikipedia GeoSearch (free), Nominatim (keep proxied and cached on the backend), Mapillary (free per FAQ); Google Street View Static is paid.
- **Backend**: new tables (waypoints, place cache, achievements, friendships, groups). Keep layered architecture. With own JWT, add profile fields (display name, avatar url, handle) and a public id separate from email.

## 6. Suggested phased roadmap

**Phase 1: Make the line come alive.** Milestones, completion celebration, next-milestone display, place cards (Wikipedia GeoSearch + Nominatim, cached on the backend), share card, haptic cues, route creation previews (ETA, ocean warning). No paid services.

**Phase 2: Retention.** Achievements, weekly goals, streak freezes, local reminders, personal bests, stored run track + history map, TTS audio cues, battery-saver tracking mode.

**Phase 3: Bigger journeys.** Multi-stop routes, editable routes, preset routes, Commons/Mapillary imagery (optional Street View), richer stats.

**Phase 4: Together.** Profiles, friends by invite code, friends' progress on the same route, team routes with contribution leaderboards, server plausibility checks, privacy by default.

**Phase 5: Release readiness and integrations.** Play background-location declaration and video, privacy policy, optional Health Connect/HealthKit, evaluate MapLibre offline maps and watch support based on feedback.

## 7. Sources
- The Conqueror: https://uk.trustpilot.com/review/www.theconqueror.events?page=3 ; https://justuseapp.com/en/app/1539543704/the-conqueror-challenges/reviews ; https://chrome-stats.com/d/id1539543704
- My Virtual Mission: https://www.myvirtualmission.com/how-it-works ; https://mvmhelp.myvirtualmission.com/en/articles/5357849-my-virtual-mission-app
- Remote Walk: https://apps.apple.com/us/app/id1446750501 ; Big Team Challenge: https://www.bigteamchallenge.com/info/step-challenge-app
- Zombies, Run!: https://www.sarasotamagazine.com/health-and-fitness/2015/05/the-zombies-run-app ; https://apps.apple.com/au/app/zombies-run/id503519713
- Running app complaints (aggregators): https://unstar.app/blog/nike-run-club-strava-runkeeper-mapmyrun-adidas-running-apps-ranked-2026 ; https://kimola.com/reports/unlock-insights-nike-run-club-app-user-feedback-report-google-play-en-us-145134 ; https://www.active.com/running/articles/the-pros-and-cons-of-the-top-rated-running-apps
- Play location policy: https://support.google.com/googleplay/android-developer/answer/9799150?hl=en ; https://radar.com/blog/guide-to-play-store-background-location-approval
- Health: https://github.com/29ki/react-native-health-connect ; https://matinzd.github.io/react-native-health-connect/docs/get-started ; https://github.com/dimitris4/react-native-health/blob/master//docs/Expo.md
- Expo: https://docs.expo.dev/versions/v54.0.0/sdk/speech ; https://docs.expo.dev/versions/v54.0.0/sdk/notifications
- Imagery/pricing: https://developers.google.com/maps/documentation/streetview/usage-limits?hl=vi ; https://help.mapillary.com/hc/en-us/articles/8348198426396-Mapillary-FAQ
- Wikipedia GeoSearch: https://www.mediawiki.org/wiki/API:Geosearch ; https://www.mediawiki.org/wiki/Extension:Geodata
- Offline maps: https://www.pkgpulse.com/guides/react-native-maps-vs-mapbox-rn-vs-maplibre-rn-mobile-2026

Unverified before building: SDK 54 compatibility of health packages and view-shot/sharing; expo-speech with screen off; current Street View free threshold; GeoNames (not researched).
