alter table public.projects
  add column if not exists description text not null default '';

alter table public.projects
  add constraint projects_name_length
  check (char_length(btrim(name)) between 2 and 60);

alter table public.projects
  add constraint projects_description_length
  check (char_length(description) <= 500);

drop policy if exists "Users manage own projects" on public.projects;

create policy "Users read own projects"
  on public.projects
  for select
  using (auth.uid() = owner_id);

create policy "Users insert own projects"
  on public.projects
  for insert
  with check (auth.uid() = owner_id);

create policy "Users update own projects"
  on public.projects
  for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users delete own projects"
  on public.projects
  for delete
  using (auth.uid() = owner_id);

drop policy if exists "Users manage own configurations" on public.website_configurations;

create policy "Users read own configurations"
  on public.website_configurations
  for select
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Users insert own configurations"
  on public.website_configurations
  for insert
  with check (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Users update own configurations"
  on public.website_configurations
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

create policy "Users delete own configurations"
  on public.website_configurations
  for delete
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );
