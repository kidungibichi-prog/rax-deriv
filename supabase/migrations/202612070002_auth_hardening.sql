create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

revoke update on table public.profiles from authenticated;
grant update (full_name, avatar_url, updated_at) on table public.profiles to authenticated;

drop policy if exists "Users manage own integrations" on public.integrations;
drop policy if exists "Users read own integrations" on public.integrations;

revoke all on table public.integrations from anon, authenticated;

drop policy if exists "Users create support tickets" on public.support_tickets;
create policy "Users create support tickets"
  on public.support_tickets for insert
  with check (auth.uid() = user_id);
create policy "Users read own support tickets"
  on public.support_tickets for select
  using (auth.uid() = user_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute procedure public.touch_updated_at();

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute procedure public.touch_updated_at();

drop trigger if exists website_configurations_touch_updated_at on public.website_configurations;
create trigger website_configurations_touch_updated_at
  before update on public.website_configurations
  for each row execute procedure public.touch_updated_at();
