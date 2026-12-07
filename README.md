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
- Supabase CLI project config, VS Code tasks, GitHub CI, and manually triggered migration workflow

Still to build: full drag-and-drop editor and templates marketplace, AI generation, Deriv authorization/market data, M-Pesa billing, real publishing/custom domains, admin tools, and full production operations.

## Local setup

Requirements: Node.js 20 or newer, npm, and a Supabase project.

1. Install packages and create local secrets file:
   ```powershell
   npm install
   Copy-Item .env.example .env.local
   ```
2. In Supabase **Project Settings → API**, copy the project URL and public anon/publishable key to `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
3. Run migrations from Supabase SQL Editor in order:
   - `supabase/migrations/202612070001_initial.sql`
   - `supabase/migrations/202612070002_auth_hardening.sql`
4. In Supabase **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and add:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/reset-password`
5. Run the app:
   ```powershell
   npm run dev
   ```

The app builds without credentials but displays a setup status; live auth and persistence require a configured Supabase project. Never put the service-role key in a `NEXT_PUBLIC_*` variable.

## GitHub and Supabase

The local Git repository is initialized on `main` and its `origin` points to `https://github.com/briannyokangi/rax-deriv-builders.git`. The application source is published there; `.env.local` and other ignored environment files are excluded.

To enable Supabase’s native GitHub integration:

1. In Supabase Dashboard, open **Project Settings → Integrations → GitHub Integration** and authorize GitHub.
2. Select `briannyokangi/rax-deriv-builders`, set **Working directory** to `.`, then enable the integration. This dashboard OAuth step still needs to be completed.

The repository includes CI for lint/build on pushes and pull requests. A separate **Supabase migrations** workflow is manual and previews changes by default. To use it, configure GitHub Actions secrets:

- `SUPABASE_PROJECT_REF` (the supplied project ref is `heyubtogjtbwotambdbn`)
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`

Only select **Apply migrations** after reviewing the preview. If the SQL migrations were previously run manually, reconcile Supabase migration history before applying them through the CLI; otherwise, the initial migration may try to recreate existing objects.

The configured project endpoint responds to Supabase Auth health checks. The public Data API currently reports `PGRST205` for the app's `profiles` and `projects` tables, so the app schema is not visible there yet. Check migration history with the CLI before applying anything.

## VS Code

Open the workspace folder in VS Code, then use **Terminal → Run Task** (or `Ctrl+Shift+P` → **Tasks: Run Task**) for:

- App: Start development server / Lint / Production build
- Supabase: Login / Link project / Check migration status / Push migrations

The Supabase CLI is a project dev dependency. Run **Supabase: Login**, then **Supabase: Link project** and enter `heyubtogjtbwotambdbn` as the non-secret project ref. CLI authentication and database passwords are entered locally in the terminal, not committed to the repository. Check migration history before running **Supabase: Push migrations**.

## Security boundaries

- `.env.local` and other `.env*` files are ignored by Git; `.env.example` is safe to commit.
- The database enforces project ownership with Row Level Security. The authenticated user ID is used for project creation.
- Role and suspension fields are not user-editable.
- Integration credentials are not stored yet, and the integrations table has no direct client access.
- Never ask for or store Deriv passwords. Do not present demo market data or integration status as live.
- M-Pesa subscriptions must only activate after trusted server-side callback verification.

## Validation

```powershell
npm run lint
npm run build
```
