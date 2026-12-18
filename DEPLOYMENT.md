# Supabase and Vercel setup

The app is prepared for Supabase Auth, a row-level-security-protected Supabase table, and Vercel API functions. No project credentials are included in source control.

## 1. Create and configure Supabase

1. Create a Supabase project and save its project URL and publishable/anon key.
2. Open **SQL Editor**, run [`supabase/schema.sql`](./supabase/schema.sql).
3. In **Authentication → URL Configuration**, use your assigned Vercel URL as the Site URL; the default `.vercel.app` address is fine, so you do not need to buy a custom domain. Add `http://localhost:3000` and the Vercel production/preview URLs to the redirect allow list.
4. To let users create an account with name, email, and password and then sign in without an email or domain, turn off **Confirm email** under **Authentication → Providers → Email**. With this disabled, signup creates the account without an email-confirmation step. If confirmation remains enabled, Supabase will require SMTP delivery before users can sign in.
5. Copy the project URL and the server-side service-role key. Treat the service-role key as a secret; it bypasses row-level security.

## 2. Configure local development

1. Copy `.env.example` to `.env.local`.
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` with the same project URL and the server-only key.
4. Run `npm run dev` in one terminal and `npm run dev:backend` in another. The Vite development server proxies `/api` requests to the local backend on port 4000.

Never put `SUPABASE_SERVICE_ROLE_KEY` in a `VITE_` variable, client code, or a public repository.

## 3. Deploy to Vercel

1. Push this project to a Git provider supported by Vercel.
2. Import that repository into Vercel. Set the project root to the directory containing this `package.json` if the repository contains a parent folder.
3. Use the included `vercel.json` settings (`npm run build`, output directory `dist`).
4. Add these environment variables in **Vercel → Project → Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Apply them to Production and Preview as appropriate, then redeploy after adding or changing them.
6. Add the deployed Vercel URL to Supabase's Site URL and redirect allow list.
7. Test registration, sign-in, saving data, AI chat, and sign-out on the deployed site.

The `/api` handlers in `api/` are deployed as Vercel Functions. The local Express backend is only for local development.

## Data and migration notes

- Supabase Auth owns accounts and sessions; application state is stored as one JSONB row per user, protected by RLS.
- Existing accounts and data in `backend/data/` are not migrated automatically. Export/import them only if they contain real user data you need to keep.
- AI chat currently uses the existing local rule-based recommendations. It does not call an external model or require a model API key.
