# LifeOS Phase 3 implementation notes

## Existing architecture

LifeOS uses React 19, TypeScript, and Vite. Supabase Auth manages identity. The workspace is stored as one JSONB `state` value per user in `public.lifeos_user_data`; the table's RLS policies restrict direct authenticated reads and writes to `auth.uid() = user_id`. Existing workspace modules are tasks, calendar events, habits, goals, finance, and profile preferences. The UI already has dashboard, reports, settings, notifications, and an assistant entry point.

The browser uses the Supabase anon key and its authenticated session for normal data access. The assistant endpoint validates the bearer token with Supabase Auth, resolves that token to a user ID, and loads only that user's row. Gemini is called from the server; `GEMINI_API_KEY` must remain server-only. The local API is in `backend/`; Vercel's chat function is in `api/ai/chat.ts`.

## Implemented in Phase 3

- `frontend/data/intelligence.ts` is a pure, reusable analysis service. It reports overdue one-off tasks, dense near-term deadlines, overlapping same-day calendar events, habit consistency drops when both weeks have sufficient records, budget threshold warnings, and goal pace estimates when start and target dates are present.
- The dashboard's Life intelligence panel presents up to five prioritized findings with the reason and a link to the relevant existing module. It does not create, edit, or delete user records.
- Predictions now include a task-completion time-of-day pattern when at least seven marked completions show a clear enough sample, and an end-of-month expense estimate only when current-month transactions, at least two earlier months, and a budget are present. The estimate is labeled uncertain and compared with recorded budgets.
- The assistant now selects context by request topic. It can receive relevant task, upcoming calendar, habit history, goal milestone, budget, and aggregate financial information. It does not send transaction descriptions. Legacy financial summaries are labeled as undated. Productivity questions are told that historical task completion timestamps are not stored.
- Task completion, reopen, and later-deadline reschedule events are stored in the user's existing workspace, capped at 500. Productivity comparisons are shown only after at least two weeks of recorded completions and are explicitly limited to tasks completed in LifeOS. Repeated reschedules can surface as a review suggestion.
- Settings include an AI on/off control, browser notification preference, category controls, immediate or daily digest timing, and enable/disable controls for six automation rules. The server also enforces the AI preference.
- Automation rules cover deadlines, daily briefings, evening habit check-ins, budget thresholds, goal pace reviews, and prior-month financial summaries. They only create reminders; they do not alter tasks, finances, or goals. Notifications are deduplicated by stable source keys, capped at 200, and can be marked read or cleared. Execution history is capped at 500 and can be cleared.
- Notifications use the existing per-user `lifeos_user_data` JSONB row and RLS boundary. New workspace fields are normalized with safe defaults for older accounts, so no migration or extra environment variable is required.
- The Reports page now shows task completion and reschedule history. Users can clear activity history and automation history in Settings.

Predictions are heuristics over saved records, not guarantees. Missing history is not filled with generated or sample data. Rescheduling detection only counts later due-date changes made through the current task editor; it does not reconstruct older changes. Calendar overlap checks currently inspect same-day saved events; recurring event expansion and task-based schedule availability need further work before LifeOS can reliably recommend free time.

## Assistant integration and configuration

The provider call remains behind the existing server API. `GEMINI_API_KEY` is required on the server; `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. Supabase server configuration uses `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Frontend configuration uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Never prefix secrets with `VITE_`.

The assistant is read-only. Any future write action must be exposed as a separately authorized command with a confirmation step; a model response alone must never mutate workspace state. Keep provider-specific code behind the assistant service boundary in `backend/ai.ts` when adding another provider.

## Runtime and remaining platform work

The automation engine checks once per minute while the authenticated app is open and online. It does not run while the app is closed, and browser notifications are foreground/browser notifications rather than web push. Reliable background execution requires a deployed scheduler and a push-delivery configuration; neither is assumed or enabled by this source change. The local engine does not perform work in the background or claim delivery while offline.

Assistant record-changing actions remain out of scope: the assistant is read-only, so there are no consequential AI actions to confirm or undo. Automations likewise only create notifications, so clearing/dismissing a reminder is their available undo path.

Before claiming full cross-device automation delivery, add normalized notification/run tables with strict RLS and unique `(user_id, source_key)` constraints, then connect a secured scheduled function and push subscription service. This avoids concurrent whole-JSON-row writes overwriting notification history. Task edit/defer history and recurring free-time analysis also need separate work if those predictions are required.

Do not enable scheduled jobs or claim notifications/automations are active until their durable storage, authorization, and execution paths are deployed and verified.

## Deployment

Apply the existing `supabase/schema.sql` to a new project. No Phase 3 migration is needed for the implemented features. Configure the existing frontend Supabase variables and the server-only Supabase/Gemini variables described in `DEPLOYMENT.md`. Local API development uses `npm run dev:backend` alongside Vite; production chat uses the Vercel function under `api/`.
