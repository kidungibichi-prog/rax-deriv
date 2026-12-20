alter table public.website_configurations
  add column if not exists published_config jsonb,
  add column if not exists published_at timestamptz,
  add column if not exists published_version integer not null default 0;

alter table public.website_configurations
  drop constraint if exists website_configurations_published_version_positive;

alter table public.website_configurations
  add constraint website_configurations_published_version_positive
  check (published_version >= 0);

drop policy if exists "Public reads published projects" on public.projects;
drop policy if exists "Public reads published configurations" on public.website_configurations;
drop policy if exists "Users insert own deployments" on public.deployments;
drop policy if exists "Users update own deployments" on public.deployments;

create policy "Public reads published projects"
  on public.projects
  for select
  using (status = 'published');

create policy "Public reads published configurations"
  on public.website_configurations
  for select
  using (
    published_config is not null
    and exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.status = 'published'
    )
  );

create policy "Users insert own deployments"
  on public.deployments
  for insert
  with check (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Users update own deployments"
  on public.deployments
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
