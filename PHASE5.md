# Phase 5: Cross-platform readiness, offline web, security, and operations

## Technical audit

- The repository is a single React 19 + TypeScript + Vite web client, Express development API, and Vercel API handlers. There was no Expo or React Native application, shared mobile package, or Android build configuration.
- Supabase Auth is the identity provider. User data lives in one `lifeos_user_data` JSONB row per account. The schema enables RLS and scopes select/insert/update policies to `auth.uid()`. No Supabase Storage buckets or additional data tables are defined in this repository.
- The PWA already had a standalone manifest, 192/512 icons, and a generated Workbox service worker. Registration previously used automatic updates. Existing notification delivery uses the browser Notification API while the app is running; there is no push subscription or delivery service.
- The web client persisted workspace state to Supabase only. There was no local database, offline write queue, global React error boundary, or password recovery flow. The main JavaScript entry exceeded the build's 500 kB advisory threshold.
- Production configuration is documented for Vercel and Supabase, but no live production domain/project or Android signing credentials are configured in this checkout.

## Implemented

### Web offline storage and synchronization

- Authenticated workspace snapshots are kept per Supabase user ID in IndexedDB. A saved snapshot supports offline viewing and editing of tasks, events, habits, finances, goals, intelligence, and personalisation.
- Local writes carry the server revision and a pending-sync flag. When connectivity returns while LifeOS is open, or at the next online open, LifeOS retries synchronization with exponential backoff. The browser Background Sync API is not used. The header shows synced, syncing, waiting, offline, offline-with-pending-changes, or conflict status.
- Server writes still use the existing `updated_at` compare-and-set check. Duplicate initial row creation is treated as a conflict. Simultaneous device edits are not automatically merged: the user can export the local copy, explicitly replace the server copy after confirmation, or explicitly reload the server copy. The last option warns before replacing pending offline edits.
- IndexedDB storage is browser-profile scoped and is not separately encrypted. The Settings privacy section explains this and offers a control to clear this device's cached workspace. Account deletion also clears its local cache.
- A cached account session is needed to open the offline workspace. Signing in for the first time, AI requests, account management, and server-backed notifications require a connection.

### Notification pop-ups and alarms

- Settings include in-app pop-ups, three built-in LifeOS chimes, silent mode, and the option to select a short audio file from this device. The custom file is stored locally in this browser and is not synced to other devices. Weekly alarms use East Africa time, repeat their sound while displayed, and offer snooze for five minutes or stop.
- LifeOS chimes are synthesized in the browser and custom files play locally; both require browser audio permission/user engagement. Browser notification sounds are controlled by the operating system/browser; LifeOS cannot read the device's private ringtone list directly.
- Scheduled alarms and reminder pop-ups run only while LifeOS is open. They do not wake a closed browser, and Web Push/background scheduling is not configured.

### PWA and navigation

- The app shell and static assets are precached, and SPA navigation uses the cached index document. `/api` paths are excluded from navigation fallback.
- Updates now wait for the user to accept an update prompt, avoiding surprise reloads during editing. IndexedDB data is independent of service-worker cache cleanup.
- Install controls appear only for browsers with the install prompt event, or recognized Safari/Chromium cases with manual installation guidance. Unsupported browsers do not get a misleading install button.
- Dashboard sections use URL hashes so links and browser back/forward navigation can reopen a LifeOS section.

### Security, recovery, and reliability

- Supabase client creation is shared, and API operations verify that the token being used belongs to the currently active account. Auth refresh and sign-out events update app state; expired sessions return to sign-in.
- Added email password-reset and new-password flows using Supabase Auth. Production Supabase redirect allowlists must include the deployed origin and `/#reset-password`.
- Added a React error boundary and sanitized background/API error logging. User-facing sync errors preserve local state and offer retry or conflict recovery actions.
- Added Vercel security headers for content-type sniffing, framing, referrer policy, browser permissions, and a content security policy that permits the app's Supabase connection and hosted fonts.
- Account data remains protected by the existing own-row RLS policy. No service-role key is bundled into the browser. AI and account deletion server logs no longer print raw provider errors or request details.
- No SQL migration was needed. There are no Storage buckets or native database records to migrate in this project.

### Performance

- `ReferenceDashboard` is loaded as a separate chunk. The production entry chunk decreased from 649.12 kB (178.12 kB gzip in the preceding build) to 586.18 kB (163.42 kB gzip); the dashboard chunk is 78.27 kB (20.45 kB gzip).
- The entry is still above Vite's 500 kB advisory threshold. More splitting or a shared vendor strategy remains useful before broad production rollout.

## Verification

- `npm.cmd run lint` — passed.
- `npm.cmd run test` — 39 tests passed, including offline pending-state, workflow, workspace validation, and existing regression coverage.
- `npm.cmd run build` — passed and generated the PWA manifest and service worker.
- `npm.cmd audit --omit=dev --audit-level=high` — zero production dependency advisories reported.
- `git diff --check` — passed.
- A local production-preview smoke check returned HTTP 200 for `/`, `/manifest.webmanifest`, `/sw.js`, and the deep link `/tasks`. The separately started Express backend returned HTTP 200 from `/api/health`.

No browser automation, Android devices, live Supabase credentials, or production domain were available. IndexedDB outage/restart behavior, live RLS isolation, real multi-device conflicts, browser installation, and production deployment still need environment-level verification.

## Not delivered in this repository

- **Expo Android application and signed APK/AAB:** no mobile project or EAS configuration existed. This change does not invent a native app shell and claim feature parity. A native app, Android identifiers, EAS credentials, device testing, and release signing are still required.
- **Web Push and Android push:** there is no VAPID key, push subscription store, Expo push token service, scheduler, or delivery backend. Browser notifications, scheduled alarms, and workflows run only while the app is open; offline alarms can still run in the cached workspace.
- **Application-level distributed API rate limiting:** Supabase Auth and provider controls remain available, but no shared rate-limit store/service is configured for serverless AI endpoints.
- **Live production deployment, monitoring integration, and backup verification:** there are no configured deployment credentials or project to operate against.

## Operations and release checklist

1. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` in the hosting provider. Keep service-role and Gemini keys server-side.
2. Apply and review `supabase/schema.sql` in the production Supabase project; verify the own-row RLS policies with two separate test accounts before release.
3. Set the production Auth Site URL and allowlist both the production origin and its password recovery redirect. Test registration, password reset, sign-in, expiry, account deletion, and sign-out.
4. Before database changes, create a project backup using the backups available for the selected Supabase plan or a protected `supabase db dump`. Store exports encrypted and outside the repository. Test restoring a backup to a staging project before relying on it.
5. Monitor Vercel deployment/function logs, `/api/health`, Supabase Auth/Database usage and errors, and Gemini usage/quota. Do not log user workspace payloads or prompts. `/api/health` is a process health response, not a database connectivity check.
6. For an Android release, first add and verify a React Native/Expo app that shares the existing types, validation, and Supabase account model. Then configure a permanent Android application ID and EAS project, store signing credentials in EAS, build a signed AAB, install and test it on supported Android versions, and review the artifact before Play Console submission. No release is published automatically.
7. Configure a real Web Push/Android push provider and server-side scheduler before describing reminders as background notifications. Ask permission only from a user-initiated notification setting and retain category-level opt-outs.
