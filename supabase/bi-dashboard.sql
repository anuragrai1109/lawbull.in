-- LawBull unified business intelligence: run after supabase/schema.sql and crm/crm.sql.
-- Stores operational events, not third-party credentials or call recordings.
create extension if not exists pgcrypto;

create table if not exists public.crm_call_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'manual' check (length(provider) between 1 and 80),
  external_call_id text,
  employee_id uuid not null references public.profiles(id) on delete restrict,
  lead_id uuid references public.crm_leads(id) on delete set null,
  direction text not null check (direction in ('inbound','outbound')),
  call_status text not null default 'completed' check (call_status in ('completed','missed','busy','no_answer','failed')),
  disposition text not null default '',
  phone_last4 text not null default '' check (phone_last4 = '' or phone_last4 ~ '^[0-9]{4}$'),
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 86400),
  started_at timestamptz not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique(provider, external_call_id)
);

create table if not exists public.crm_lead_touches (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads(id) on delete cascade,
  employee_id uuid not null references public.profiles(id) on delete restrict,
  channel text not null check (channel in ('call','email','whatsapp','meeting','note','other')),
  outcome text not null default '',
  next_follow_up_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_sales_targets (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  revenue_target numeric(14,2) not null default 0 check (revenue_target >= 0),
  leads_target integer not null default 0 check (leads_target >= 0),
  calls_target integer not null default 0 check (calls_target >= 0),
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  unique(employee_id, period_start, period_end)
);

create table if not exists public.website_events (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  event_name text not null check (event_name in ('page_view','cta_click','form_start','form_submit','phone_click','whatsapp_click')),
  page_path text not null default '/',
  page_title text not null default '',
  referrer_host text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.bi_integrations (
  provider_key text primary key,
  display_name text not null,
  category text not null check (category in ('seo','analytics','calling','crm','ads','payments')),
  connection_status text not null default 'not_connected' check (connection_status in ('not_connected','pending_setup','connected','error')),
  external_account_label text not null default '',
  last_synced_at timestamptz,
  last_error text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.bi_integrations(provider_key,display_name,category)
values
 ('google_search_console','Google Search Console','seo'),
 ('google_analytics_4','Google Analytics 4','analytics'),
 ('bing_webmaster','Bing Webmaster Tools','seo'),
 ('calling_provider','Calling provider (TBD)','calling'),
 ('odoo','Odoo CRM','crm'),
 ('lawbull_supabase','LawBull CRM / Supabase','crm')
on conflict(provider_key) do nothing;

alter table public.crm_call_events enable row level security;
alter table public.crm_lead_touches enable row level security;
alter table public.crm_sales_targets enable row level security;
alter table public.website_events enable row level security;
alter table public.bi_integrations enable row level security;

drop policy if exists "bi staff calls" on public.crm_call_events;
create policy "bi staff calls" on public.crm_call_events for all to authenticated
 using ((select public.is_lawbull_staff())) with check ((select public.is_lawbull_staff()));
drop policy if exists "bi sales read own calls" on public.crm_call_events;
create policy "bi sales read own calls" on public.crm_call_events for select to authenticated
 using (employee_id = (select auth.uid()) and (select public.is_lawbull_sales()));

drop policy if exists "bi staff lead touches" on public.crm_lead_touches;
create policy "bi staff lead touches" on public.crm_lead_touches for all to authenticated
 using ((select public.is_lawbull_staff())) with check ((select public.is_lawbull_staff()));
drop policy if exists "bi sales own lead touches" on public.crm_lead_touches;
create policy "bi sales own lead touches" on public.crm_lead_touches for select to authenticated
 using (employee_id = (select auth.uid()) and (select public.is_lawbull_sales()));
drop policy if exists "bi sales add own lead touches" on public.crm_lead_touches;
create policy "bi sales add own lead touches" on public.crm_lead_touches for insert to authenticated
 with check (employee_id = (select auth.uid()) and (select public.is_lawbull_sales()));

drop policy if exists "bi staff targets" on public.crm_sales_targets;
create policy "bi staff targets" on public.crm_sales_targets for all to authenticated
 using ((select public.is_lawbull_staff())) with check ((select public.is_lawbull_staff()));
drop policy if exists "bi sales read own targets" on public.crm_sales_targets;
create policy "bi sales read own targets" on public.crm_sales_targets for select to authenticated
 using (employee_id = (select auth.uid()) and (select public.is_lawbull_sales()));

drop policy if exists "website events public insert" on public.website_events;
create policy "website events public insert" on public.website_events for insert to anon, authenticated
 with check (true);
drop policy if exists "website events staff read" on public.website_events;
create policy "website events staff read" on public.website_events for select to authenticated
 using ((select public.is_lawbull_staff()));

drop policy if exists "bi integrations staff read" on public.bi_integrations;
create policy "bi integrations staff read" on public.bi_integrations for select to authenticated
 using ((select public.is_lawbull_staff()));
drop policy if exists "bi integrations owner update" on public.bi_integrations;
create policy "bi integrations owner update" on public.bi_integrations for all to authenticated
 using ((select public.is_lawbull_owner())) with check ((select public.is_lawbull_owner()));

grant select, insert, update, delete on public.crm_call_events to authenticated;
grant select, insert on public.crm_lead_touches to authenticated;
grant select, insert, update, delete on public.crm_sales_targets to authenticated;
grant insert on public.website_events to anon, authenticated;
grant select on public.website_events to authenticated;
grant select, insert, update, delete on public.bi_integrations to authenticated;

create index if not exists bi_calls_employee_date_idx on public.crm_call_events(employee_id, started_at desc);
create index if not exists bi_calls_lead_idx on public.crm_call_events(lead_id);
create index if not exists bi_touches_employee_date_idx on public.crm_lead_touches(employee_id, created_at desc);
create index if not exists bi_targets_employee_period_idx on public.crm_sales_targets(employee_id, period_start);
create index if not exists bi_web_events_date_idx on public.website_events(created_at desc);
create index if not exists bi_web_events_path_date_idx on public.website_events(page_path, created_at desc);
