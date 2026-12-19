# Phase 4: Personalisation and adaptive experience

## What changed

- The Settings page now contains a personalisation centre for dashboard layouts, life modes, themes, planning preferences, adaptive suggestions, workflows, and account data controls.
- Layouts store widget visibility, order, and size. The editor supports drag-and-drop plus keyboard accessible up/down controls. Dashboard panels use responsive sizes and collapse to one column on small screens.
- Built-in modes include Personal, Student, Professional, Business, Fitness, and Finance. A user can create additional modes and choose their dashboard, quick actions, and visible navigation for each.
- Theme choices include dark, light, and system appearance, an accent colour, background style, density, text size, and animation controls. Changes can be previewed before saving.
- General preferences include timezone, date/time format, week start, landing page, navigation, calendar view, event length, working days, and work hours. Planning preferences include task target, reminder interval, focus/break lengths, task ordering preference, and weekly planning day.
- Adaptive suggestions use recorded module interaction counts and appear after repeated use. They require an explicit accept or dismiss action; they do not rearrange the dashboard automatically.
- Quick actions can be selected and reordered, including a shortcut to add a personal note.
- Workflows support templates, editable steps, step reordering, schedules, daily progress, completion history, and deletion. Scheduled workflows create in-app reminders through the existing notification preferences. They do not make changes to tasks or other records automatically.
- Users can export their workspace as JSON or request account and data deletion. Deletion requires typing DELETE.

## Storage and sync

Personalisation is stored in the existing `lifeos_user_data.state` JSONB row for the authenticated user. The row already has a foreign key to `auth.users`, `ON DELETE CASCADE`, and RLS policies restricting reads and writes to `auth.uid()`. No new table or migration is required.

Writes now use `updated_at` as an optimistic revision. Each update must match the revision that the app loaded. If another device has saved a newer revision, the stale write is rejected and the user can reload the latest workspace. Saves are serialized within the current browser session to avoid self-conflicts.

This is refresh-based cross-device sync: another authenticated device loads the saved configuration at sign-in or reload. There is no live realtime subscription or offline edit queue. Scheduled reminders run in the signed-in browser while the app is open and online.

## Validation and deployment

Older accounts without personalisation data receive validated defaults on load. No new environment variables are needed. Keep using the existing Supabase Auth, RLS table, and server-only service-role configuration described in [DEPLOYMENT.md](./DEPLOYMENT.md).

Checks run:

- `npm.cmd run lint` — passed.
- `npm.cmd run test` — 38 tests passed.
- `npm.cmd run build` — passed. Vite reports the existing single JavaScript bundle exceeds its 500 kB advisory threshold.
- `git diff --check` — passed with line-ending notices only.

No live Supabase project credentials were available here, so cross-account RLS isolation and multi-device revision conflicts were not exercised against a deployed database.
