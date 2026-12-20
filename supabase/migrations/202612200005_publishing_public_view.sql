drop policy if exists "Public reads published configurations" on public.website_configurations;

create or replace view public.published_website_configurations
with (security_invoker = false)
as
  select
    wc.project_id,
    p.slug,
    p.name as project_name,
    wc.published_config,
    wc.published_at,
    wc.published_version
  from public.website_configurations wc
  join public.projects p on p.id = wc.project_id
  where p.status = 'published'
    and wc.published_config is not null;

grant select on public.published_website_configurations to anon, authenticated;
