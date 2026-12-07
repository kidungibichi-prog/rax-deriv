create extension if not exists "pgcrypto";

create type user_role as enum ('customer','admin','super_admin');
create type project_status as enum ('draft','published','archived');
create type deployment_status as enum ('queued','building','published','failed','unpublished');
create type subscription_status as enum ('active','expired','cancelled','pending');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role user_role not null default 'customer',
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  category text,
  preview_url text,
  config jsonb not null default '{}'::jsonb,
  premium boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  template_id uuid references public.templates(id),
  name text not null,
  slug text not null,
  status project_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, slug)
);

create table public.website_pages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  slug text not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  unique(project_id, slug)
);

create table public.website_configurations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.deployments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  status deployment_status not null default 'queued',
  url text,
  error text,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null,
  status subscription_status not null default 'pending',
  starts_at timestamptz,
  expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  provider_reference text,
  amount numeric(12,2) not null,
  currency text not null default 'KES',
  status text not null default 'pending',
  verified_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  encrypted_credentials text,
  status text not null default 'disconnected',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, provider)
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  subject text not null,
  message text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  hostname text not null unique,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index projects_owner_idx on public.projects(owner_id);
create index deployments_project_idx on public.deployments(project_id);
create index transactions_user_idx on public.payment_transactions(user_id);
create index activity_user_idx on public.activity_logs(user_id);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.website_pages enable row level security;
alter table public.website_configurations enable row level security;
alter table public.deployments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.integrations enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.domains enable row level security;
alter table public.templates enable row level security;

create policy "Users read own profile" on public.profiles for select using (auth.uid()=id);
create policy "Users update own profile" on public.profiles for update using (auth.uid()=id);
create policy "Users manage own projects" on public.projects for all using (auth.uid()=owner_id) with check (auth.uid()=owner_id);
create policy "Users manage own pages" on public.website_pages for all using (exists(select 1 from public.projects p where p.id=project_id and p.owner_id=auth.uid()));
create policy "Users manage own configurations" on public.website_configurations for all using (exists(select 1 from public.projects p where p.id=project_id and p.owner_id=auth.uid()));
create policy "Users read own deployments" on public.deployments for select using (exists(select 1 from public.projects p where p.id=project_id and p.owner_id=auth.uid()));
create policy "Users read own subscription" on public.subscriptions for select using (auth.uid()=user_id);
create policy "Users read own payments" on public.payment_transactions for select using (auth.uid()=user_id);
create policy "Users manage own integrations" on public.integrations for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "Users read own notifications" on public.notifications for select using (auth.uid()=user_id);
create policy "Users create support tickets" on public.support_tickets for insert with check (auth.uid()=user_id);
create policy "Users manage own domains" on public.domains for all using (exists(select 1 from public.projects p where p.id=project_id and p.owner_id=auth.uid()));
create policy "Everyone reads active templates" on public.templates for select using (active=true);
