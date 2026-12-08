-- Management-only access for the LawBull Insights dashboard.
-- Apply to the LawBull website/CRM Supabase project (tsyqqzakgpnpjjtaeajq), not ERP.
-- Owners always qualify. Staff users qualify only when explicitly granted admin or management access.

create table if not exists public.management_dashboard_grants (
  user_id uuid primary key references auth.users(id) on delete cascade,
  access_level text not null check (access_level in ('admin','management')),
  granted_by uuid not null references auth.users(id) on delete restrict,
  granted_at timestamptz not null default now(),
  is_active boolean not null default true
);

alter table public.management_dashboard_grants enable row level security;

drop policy if exists "management dashboard grants read own or owner" on public.management_dashboard_grants;
create policy "management dashboard grants read own or owner"
  on public.management_dashboard_grants
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_lawbull_owner()));

drop policy if exists "management dashboard grants owner manage" on public.management_dashboard_grants;
create policy "management dashboard grants owner manage"
  on public.management_dashboard_grants
  for all to authenticated
  using ((select public.is_lawbull_owner()))
  with check ((select public.is_lawbull_owner()));

grant select, insert, update, delete on public.management_dashboard_grants to authenticated;

create or replace function public.get_management_insights()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $function$
declare
  v_role text;
  v_allowed boolean := false;
begin
  if (select auth.uid()) is null then
    raise insufficient_privilege using message = 'Authentication required';
  end if;

  select p.role into v_role
  from public.profiles p
  where p.id = (select auth.uid());

  if v_role = 'owner' then
    v_allowed := true;
  elsif v_role = 'staff' then
    select exists (
      select 1
      from public.management_dashboard_grants g
      where g.user_id = (select auth.uid())
        and g.is_active = true
        and g.access_level in ('admin','management')
    ) into v_allowed;
  end if;

  if not v_allowed then
    raise insufficient_privilege using message = 'Management dashboard permission required';
  end if;

  return jsonb_build_object(
    'leads', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, company, stage, value, currency, owner_id, source, service, created_at
        from public.crm_leads order by created_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'invoices', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, amount, status, issued_on, created_at
        from public.crm_invoices order by created_at desc limit 2000
      ) r
    ), '[]'::jsonb),
    'calls', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, employee_id, lead_id, direction, call_status, duration_seconds, started_at, provider
        from public.crm_call_events order by started_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'touches', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, employee_id, lead_id, channel, outcome, created_at, next_follow_up_at
        from public.crm_lead_touches order by created_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'website_events', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, event_name, page_path, utm_source, utm_medium, utm_campaign, created_at
        from public.website_events order by created_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'page_views', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, route, viewed_at
        from public.page_views order by viewed_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'integrations', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select provider_key, display_name, category, connection_status, external_account_label, last_synced_at, last_error, updated_at
        from public.bi_integrations order by category
      ) r
    ), '[]'::jsonb),
    'targets', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, employee_id, revenue_target, leads_target, calls_target, period_start, period_end
        from public.crm_sales_targets order by period_start desc limit 500
      ) r
    ), '[]'::jsonb),
    'quotes', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, status, created_at
        from public.crm_quotes order by created_at desc limit 1000
      ) r
    ), '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.get_management_insights() from public;
revoke all on function public.get_management_insights() from anon;
grant execute on function public.get_management_insights() to authenticated;
