# Production Supabase and Vercel setup

For the Phase 3 intelligence scope, implemented predictions, data limits, security boundaries, and follow-on stages, see [`PHASE3.md`](./PHASE3.md).
For Phase 4 personalisation, workspace sync, theme settings, workflows, and verification limits, see [`PHASE4.md`](./PHASE4.md).
For the Phase 5 technical audit, offline browser behavior, security notes, verification, and Android/push limitations, see [`PHASE5.md`](./PHASE5.md).

The app is prepared for Supabase Auth, a row-level-security-protected Supabase table, and Vercel API functions. No project credentials are included in source control.

## 1. Configure Supabase and Gemini for production

1. Create a Supabase project and save its project URL and publishable/anon key.
2. Create a Gemini API key in Google AI Studio. Keep it private; LifeOS sends relevant chat context to Google to generate replies.
3. Open **SQL Editor**, run [`supabase/schema.sql`](./supabase/schema.sql).
4. In **Authentication → URL Configuration**, set the Site URL to your production Vercel URL and allow the production origin and `/#reset-password` recovery redirect. The default `.vercel.app` address is fine; no custom domain is needed.
5. To let users create an account with name, email, and password and then sign in without an email or domain, turn off **Confirm email** under **Authentication → Providers → Email**. With this disabled, signup creates the account without an email-confirmation step. If confirmation remains enabled, Supabase will require SMTP delivery before users can sign in.
6. Copy the project URL and the server-side service-role key. Treat the service-role key as a secret; it bypasses row-level security.

## 2. Deploy to Vercel

1. Push this project to a Git provider supported by Vercel.
2. Import that repository into Vercel. Set the project root to the directory containing this `package.json` if the repository contains a parent folder.
3. Use the included `vercel.json` settings (`npm run build`, output directory `dist`).
4. Add these environment variables in **Vercel → Project → Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (optional; defaults to `gemini-2.5-flash`)
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` for Web Push
   - `CRON_SECRET` for the protected reminder dispatcher
5. Apply them to the Production environment, then redeploy after adding or changing them.
6. Test registration, sign-in, saving data, AI chat, and sign-out on the deployed site.

The `/api` handlers in `api/` run as Vercel Functions in production. No local server is required for the deployed app.

### Web Push reminders

1. Apply [`supabase/migrations/202612200001_web_push.sql`](./supabase/migrations/202612200001_web_push.sql) to the project. It creates private device subscription and reminder queue tables; the browser has no direct table grants.
2. Generate a VAPID key pair with `npx web-push generate-vapid-keys`. Set the public and private keys plus a contact `mailto:` address as the three server environment variables above. Keep the private key server-only.
3. Configure a scheduler to call `GET /api/push/dispatch` every minute with `Authorization: Bearer <CRON_SECRET>`. Vercel Hobby schedules are not frequent enough for minute-level reminders; use Vercel Pro Schedules or an external scheduler that supports this interval. The dispatcher route is included but is not enabled automatically.
4. In LifeOS Settings, select **Enable push on this device**, grant browser permission, then select **Schedule test reminder**. The test is queued for about one minute later and is delivered by the scheduler. Delivery also depends on browser/OS push support and network availability.

Web Push subscription setup and scheduled test reminders are implemented. Existing task and recurring alarm checks still run in the open app and have not yet been migrated to the server queue. Push delivery is not enabled until the database migration, VAPID keys, and minute-level scheduler are configured.

Automations currently run in the signed-in browser while LifeOS is open and online. Enable rules and notification preferences in **Settings**. Web Push delivery is a separate opt-in device registration and does not automatically convert existing automations into background reminders.

Never put `SUPABASE_SERVICE_ROLE_KEY` in a `VITE_` variable, client code, or a public repository.

## Install on phones and publish on Google Play

- On Android, open the production Vercel URL in Chrome and choose **Install LifeOS** when offered, or use the browser menu and select **Install app** / **Add to Home screen**.
- On iPhone or iPad, open the URL in Safari, tap **Share**, then **Add to Home Screen**.
- The PWA caches the app shell and static assets. After an authenticated workspace has been opened once, LifeOS keeps a user-scoped IndexedDB copy for offline viewing and editing. Server AI, account, and cross-device sync features require internet access. Local cache and conflict behavior are documented in [`PHASE5.md`](./PHASE5.md).
- This repository does not currently contain an Expo/React Native application. A PWA Trusted Web Activity can be packaged with Bubblewrap, but it is not a native Expo app and does not provide Android push support. See [`PHASE5.md`](./PHASE5.md) for Android release prerequisites.
- Use Capacitor instead of a TWA only if you later need deeper native Android integrations.

## Data and migration notes

- Supabase Auth owns accounts and sessions; application state is stored as one JSONB row per user, protected by RLS.
- Existing accounts and data in `backend/data/` are not migrated automatically. Export/import them only if they contain real user data you need to keep.
- AI chat uses Gemini 2.5 Flash by default through the server-side API. It sends task, habit, and goal summaries; financial summaries are sent only when the user asks a finance-related question. Keep `GEMINI_API_KEY` server-only and review Google AI Studio's current quota and billing requirements.
