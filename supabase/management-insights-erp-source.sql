-- Management insights (lawbull.in/crm/insights) read the same records as the ERP (erp.lawbull.in).
--
-- Before: leads, quotes, invoices and follow-ups came from the old public.crm_* tables, which hold
-- sample rows, so the insights page disagreed with the ERP. Visits were counted from two tables
-- (page_views + website_events), so every homepage view was counted twice.
-- After: leads/quotes/invoices/activities come from erp.*; visits come only from
-- public.website_events (one row per page view, with an anonymous session id and traffic source).
-- Calls and targets keep their existing tables (no call provider is connected yet).
--
-- Access is unchanged: the owner, or staff with an active admin/management grant. The function runs
-- as its owner (SECURITY DEFINER) because the browser role has no access to the erp schema; the
-- permission check below runs first and nothing else is exposed.

create or replace function public.get_management_insights()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_role text;
  v_allowed boolean := false;
  v_org uuid;
begin
  if (select auth.uid()) is null then
    raise insufficient_privilege using message = 'Authentication required';
  end if;

  select p.role into v_role from public.profiles p where p.id = (select auth.uid());

  if v_role = 'owner' then
    v_allowed := true;
  elsif v_role = 'staff' then
    select exists (
      select 1 from public.management_dashboard_grants g
       where g.user_id = (select auth.uid()) and g.is_active = true and g.access_level in ('admin','management')
    ) into v_allowed;
  end if;

  if not v_allowed then
    raise insufficient_privilege using message = 'Management dashboard permission required';
  end if;

  select o.id into v_org from erp.organizations o order by o.created_at limit 1;

  return jsonb_build_object(
    'generated_at', now(),
    'stages', coalesce((
      select jsonb_agg(jsonb_build_object('name', s.name, 'is_won', s.is_won, 'is_lost', s.is_lost) order by s.sequence)
        from erp.lead_stages s where s.organization_id = v_org and s.active
    ), '[]'::jsonb),
    'leads', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select l.id, l.lead_number,
               coalesce(c.name, l.customer_name) as company,
               s.name as stage, coalesce(s.is_won, false) as is_won, coalesce(s.is_lost, false) as is_lost,
               l.expected_value as value, l.currency, l.owner_id,
               initcap(coalesce(nullif(l.source, ''), 'unknown')) as source, l.campaign,
               coalesce(nullif(l.service_code, ''), l.title) as service,
               l.website_enquiry_id is not null as from_website, l.created_at
          from erp.leads l
          left join erp.lead_stages s on s.id = l.stage_id
          left join erp.companies c on c.id = l.company_id
         where l.organization_id = v_org and l.archived_at is null
         order by l.created_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'invoices', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select i.id, i.invoice_number, i.total as amount,
               coalesce((select sum(p.amount) from erp.payments p where p.invoice_id = i.id and p.status = 'verified'), 0) as paid,
               initcap(replace(i.status, '_', ' ')) as status, i.issue_date as issued_on, i.created_at
          from erp.invoices i
         where i.organization_id = v_org and i.status <> 'cancelled'
         order by i.created_at desc limit 2000
      ) r
    ), '[]'::jsonb),
    'quotes', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select q.id, q.quote_number, initcap(q.status) as status, q.total, q.created_at
          from erp.quotations q where q.organization_id = v_org
         order by q.created_at desc limit 1000
      ) r
    ), '[]'::jsonb),
    'touches', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select a.id, coalesce(a.assigned_to, a.created_by) as employee_id, a.lead_id,
               a.activity_type as channel, coalesce(a.outcome, a.status) as outcome, a.created_at, a.due_at as next_follow_up_at
          from erp.activities a where a.organization_id = v_org
         order by a.created_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'calls', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, employee_id, lead_id, direction, call_status, duration_seconds, started_at, provider
          from public.crm_call_events order by started_at desc limit 2500
      ) r
    ), '[]'::jsonb),
    'website_events', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select id, session_id, event_name, page_path, referrer_host, utm_source, utm_medium, utm_campaign, created_at
          from public.website_events
         where created_at >= now() - interval '30 days'
           and page_path !~* '(access_token|refresh_token|type=recovery|code=|error_description)'
         order by created_at desc limit 10000
      ) r
    ), '[]'::jsonb),
    'enquiries', coalesce((
      select jsonb_agg(to_jsonb(r)) from (
        select e.id, e.form_type, e.session_id, e.created_at
          from public.enquiries e where e.created_at >= now() - interval '30 days'
         order by e.created_at desc limit 2000
      ) r
    ), '[]'::jsonb),
    'page_views', '[]'::jsonb,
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
    ), '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.get_management_insights() from public, anon;
grant execute on function public.get_management_insights() to authenticated;
