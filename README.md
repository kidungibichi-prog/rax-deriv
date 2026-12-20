# RAX Deriv Builder

A multi-tenant website-building SaaS for creating, customizing and managing independent Deriv-related websites.

## Current implementation

- Responsive marketing homepage and dashboard shell
- Supabase email signup, login, confirmation callback, password recovery and reset
- Server-side session refresh and protected dashboard/editor routes
- Per-user website project creation and listing
- Persistent brand settings with live desktop/mobile preview
- PostgreSQL schema, profile-on-signup trigger, and ownership RLS policies
- Restricted profile updates so users cannot edit their role or suspension state
- Direct client access to the integrations table is disabled to keep credentials private
- Read-only public Deriv market feed with live symbol and tick data; no Deriv credentials required
- Supabase CLI project config, VS Code tasks, GitHub CI, and manually triggered migration workflow

Still to build: full drag-and-drop editor and templates marketplace, AI generation, Deriv account linking, M-Pesa billing, real publishing/custom domains, admin tools, and full production operations.

## Local setup

Requirements: Node.js 20 or newer, npm, and a Supabase project.

1. Install packages and create local secrets file:
   ```powershell
   npm install
   Copy-Item .env.example .env.local
   ```
2. In Supabase **Project Settings → API**, copy the project URL and public anon/publishable key to `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. Set `NEXT_PUBLIC_SITE_URL` to the canonical app origin (`http://127.0.0.1:3000` locally; your HTTPS site origin in deployment).
3. Run migrations from Supabase SQL Editor in order:
   - `supabase/migrations/202612070001_initial.sql`
   - `supabase/migrations/202612070002_auth_hardening.sql`
4. For local Supabase development, the config sets the Site URL to `http://127.0.0.1:3000` and allows these callback URLs. For a hosted project, keep Site URL set to the deployed app origin and add the local URLs only as additional redirects:
   - `http://127.0.0.1:3000/auth/callback`
   - `http://127.0.0.1:3000/reset-password`
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/reset-password`
5. Run the app:
   ```powershell
   npm run dev
   ```

The local Supabase config keeps email confirmation enabled. The app builds without credentials but displays a setup status; live auth and persistence require a configured Supabase project. Never put the service-role key in a `NEXT_PUBLIC_*` variable.

## Email confirmation and recovery

- Signup confirmation and password recovery redirect through `/auth/callback`. The callback supports the PKCE `code` flow and Supabase email-template `token_hash` links; recovery links continue to `/reset-password`.
- In a hosted Supabase project, keep **Confirm email** enabled. Set **Site URL** to the deployed app origin and add the exact deployed `/auth/callback` URL under **Redirect URLs**. For local testing, also allow both `http://127.0.0.1:3000/auth/callback` and `http://localhost:3000/auth/callback`.
- Keep the default confirmation and recovery templates using `{{ .ConfirmationURL }}`. If using a custom token-hash template, append `&token_hash={{ .TokenHash }}&type=email` to `{{ .RedirectTo }}` for confirmation and use `type=recovery` for password reset. The app supplies `next` in its redirect URL already.
- Supabase's built-in hosted email provider is best-effort, sends only to project team addresses, and is limited to two emails per hour per project. Configure a custom SMTP provider in **Authentication → SMTP Settings** to deliver to users and adjust sending limits. The app's 60-second countdown is a client-side duplicate-request guard, not a reset of the provider's rate limit; server-side limits may last longer.
- Do not repeatedly test confirmation emails against production. Use a dedicated staging project and disposable accounts. The hosted email provider, redirect allowlist, and delivery have not been verified by this repository's build checks.

## GitHub and Supabase

The local Git repository is initialized on `main` and its `origin` points to `https://github.com/briannyokangi/rax-deriv-builders.git`. The application source is published there; `.env.local` and other ignored environment files are excluded.

To enable Supabase’s native GitHub integration:

1. In Supabase Dashboard, open **Project Settings → Integrations → GitHub Integration** and authorize GitHub.
2. Select `briannyokangi/rax-deriv-builders`, set **Working directory** to `.`, then enable the integration. This dashboard OAuth step still needs to be completed.

The repository includes CI for lint/build on pushes and pull requests. A separate **Supabase migrations** workflow is manual and previews changes by default. To use it, configure GitHub Actions secrets:

- `SUPABASE_PROJECT_REF` (the supplied project ref is `hppcloxhortchlamxvfw`)
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`

Only select **Apply migrations** after reviewing the preview. If the SQL migrations were previously run manually, reconcile Supabase migration history before applying them through the CLI; otherwise, the initial migration may try to recreate existing objects.

The linked Supabase project has both migrations applied. The `profiles` and `projects` tables are available through the public Data API, and the Auth health endpoint responds successfully. Before any future migration change, compare local and remote migration history; do not blindly reapply migrations.

## VS Code

Open the workspace folder in VS Code, then use **Terminal → Run Task** (or `Ctrl+Shift+P` → **Tasks: Run Task**) for:

- App: Start development server / Lint / Production build
- Supabase: Login / Link project / Check migration status / Push migrations

The Supabase CLI is a project dev dependency. Run **Supabase: Login**, then **Supabase: Link project** and enter `hppcloxhortchlamxvfw` as the non-secret project ref. CLI authentication and database passwords are entered locally in the terminal, not committed to the repository. Check migration history before running **Supabase: Push migrations**.

## Security boundaries

- `.env.local` and other `.env*` files are ignored by Git; `.env.example` is safe to commit.
- The database enforces project ownership with Row Level Security. The authenticated user ID is used for project creation.
- Role and suspension fields are not user-editable.
- Deriv market data uses the unauthenticated public feed; account linking and trading are not implemented, and no Deriv credentials are collected or stored.
- The integrations table has no direct client access.
- Never ask for or store Deriv passwords. Do not present demo market data or integration status as live.
- M-Pesa subscriptions must only activate after trusted server-side callback verification.

## Validation

```powershell
npm run lint
npm run build
```
