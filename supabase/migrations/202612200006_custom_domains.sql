alter table public.domains
  add column if not exists status text not null default 'pending',
  add column if not exists verification_token text,
  add column if not exists dns_cname_target text,
  add column if not exists provider text not null default 'staging',
  add column if not exists provider_domain_id text,
  add column if not exists ssl_status text not null default 'pending',
  add column if not exists is_primary boolean not null default false,
  add column if not exists verified_at timestamptz,
  add column if not exists last_checked_at timestamptz,
  add column if not exists error text,
  add column if not exists removed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.domains
  add constraint domains_status_check
  check (status in ('pending','awaiting_dns','verifying','verified','ssl_provisioning','active','failed','removed'));

alter table public.domains
  add constraint domains_ssl_status_check
  check (ssl_status in ('pending','provisioning','active','failed','not_required'));

alter table public.domains
  add constraint domains_hostname_length
  check (char_length(hostname) between 3 and 253);

update public.domains
set
  status = case when verified then 'verified' else 'awaiting_dns' end,
  verification_token = coalesce(verification_token, 'rax-' || md5(random()::text || clock_timestamp()::text)),
  dns_cname_target = coalesce(dns_cname_target, 'staging.raxderivbuilder.local'),
  ssl_status = case when verified then 'provisioning' else 'pending' end,
  verified_at = case when verified then coalesce(verified_at, created_at) else null end,
  updated_at = now();

alter table public.domains drop constraint if exists domains_hostname_key;
drop index if exists domains_hostname_key;

create unique index domains_active_hostname_unique
  on public.domains (hostname)
  where removed_at is null;

create unique index domains_one_primary_per_project
  on public.domains (project_id)
  where is_primary = true and removed_at is null;

create index domains_project_idx on public.domains(project_id);
create index domains_status_idx on public.domains(status);

drop policy if exists "Users manage own domains" on public.domains;

create policy "Users read own domains"
  on public.domains
  for select
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Users insert own domains"
  on public.domains
  for insert
  with check (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Users update own domains"
  on public.domains
  for update
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Users delete own domains"
  on public.domains
  for delete
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create or replace view public.published_custom_domains
with (security_invoker = false)
as
  select
    d.hostname,
    d.status,
    d.ssl_status,
    p.slug,
    p.name as project_name
  from public.domains d
  join public.projects p on p.id = d.project_id
  join public.website_configurations wc on wc.project_id = p.id
  where d.removed_at is null
    and d.status = 'active'
    and d.ssl_status = 'active'
    and d.verified = true
    and p.status = 'published'
    and wc.published_config is not null;

grant select on public.published_custom_domains to anon, authenticated;
