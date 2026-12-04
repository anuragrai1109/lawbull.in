-- LawBull CRM: leads, quotations, invoices, campaigns and activity.
-- Run AFTER ../supabase/schema.sql (it reuses public.profiles and public.is_lawbull_staff()).
-- Safe to re-run. Only owner/staff accounts can read or write any CRM table.

create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  company text not null check (length(company) between 1 and 200),
  contact_name text not null default '',
  email text not null default '',
  phone text not null default '',
  market text not null default 'India' check (market in ('India', 'Global')),
  service text not null default '',
  value numeric(14,2) not null default 0 check (value >= 0),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  stage text not null default 'New' check (stage in ('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')),
  owner_id uuid references public.profiles(id) on delete set null,
  source text not null default 'Website',
  enquiry_id uuid unique references public.enquiries(id) on delete set null,
  notes text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crm_quotes (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  lead_id uuid references public.crm_leads(id) on delete set null,
  client text not null check (length(client) between 1 and 200),
  market text not null default 'India' check (market in ('India', 'Global')),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  status text not null default 'Draft' check (status in ('Draft', 'Sent', 'Accepted', 'Declined')),
  invoice_number text,
  is_demo boolean not null default false,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  quote_id uuid references public.crm_quotes(id) on delete set null,
  client text not null check (length(client) between 1 and 200),
  market text not null default 'India' check (market in ('India', 'Global')),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  amount numeric(14,2) not null check (amount >= 0),
  issued_on date not null default current_date,
  due_on date not null default (current_date + 15),
  status text not null default 'Due' check (status in ('Due', 'Paid', 'Cancelled')),
  paid_on date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  channel text not null check (channel in ('Email', 'SMS', 'WhatsApp')),
  audience text not null check (audience in ('India', 'Global')),
  audience_size integer not null default 0 check (audience_size >= 0),
  message text not null default '',
  status text not null default 'Draft',
  sent integer not null default 0,
  opened_pct numeric(5,2) not null default 0,
  clicked_pct numeric(5,2) not null default 0,
  leads integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_activity (
  id bigint generated always as identity primary key,
  actor uuid default auth.uid() references public.profiles(id) on delete set null,
  action text not null check (length(action) between 1 and 300),
  created_at timestamptz not null default now()
);

-- keep updated_at fresh on leads
create or replace function public.crm_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists crm_leads_touch on public.crm_leads;
create trigger crm_leads_touch before update on public.crm_leads
  for each row execute procedure public.crm_touch_updated_at();

-- Every website enquiry becomes a New lead in the CRM pipeline.
create or replace function public.crm_lead_from_enquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p jsonb := coalesce(new.payload, '{}'::jsonb);
  v_country text := coalesce(p->>'Country / city', '');
  v_email text;
  v_phone text;
begin
  select value into v_email from jsonb_each_text(p) where value ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' limit 1;
  select value into v_phone from jsonb_each_text(p) where value ~ '^[+0-9 ()-]{8,20}$' limit 1;
  insert into public.crm_leads (company, contact_name, email, phone, market, service, source, enquiry_id, notes)
  values (
    left(coalesce(nullif(p->>'Company name', ''), nullif(p->>'Company name & type', ''),
                  nullif(p->>'Business name & type (e.g. retail, services)', ''),
                  nullif(p->>'Full name', ''), 'Website enquiry'), 200),
    left(coalesce(p->>'Full name', ''), 200),
    left(coalesce(v_email, ''), 200),
    left(coalesce(v_phone, ''), 40),
    case when v_country <> '' and v_country !~* 'india' then 'Global' else 'India' end,
    left(coalesce(nullif(p->>'Service', ''), new.form_type), 200),
    'Website',
    new.id,
    left((select string_agg(key || ': ' || value, E'\n') from jsonb_each_text(p)), 4000)
  )
  on conflict (enquiry_id) do nothing;
  return new;
end;
$$;

drop trigger if exists crm_enquiry_to_lead on public.enquiries;
create trigger crm_enquiry_to_lead
  after insert on public.enquiries
  for each row execute procedure public.crm_lead_from_enquiry();

-- Backfill: turn enquiries received before the CRM existed into leads (once).
do $$
declare e record;
begin
  for e in select * from public.enquiries where id not in (select enquiry_id from public.crm_leads where enquiry_id is not null) loop
    insert into public.crm_leads (company, contact_name, email, market, service, source, enquiry_id, created_at, notes)
    values (
      left(coalesce(nullif(e.payload->>'Company name', ''), nullif(e.payload->>'Full name', ''), 'Website enquiry'), 200),
      left(coalesce(e.payload->>'Full name', ''), 200),
      left(coalesce(e.payload->>'Email address', ''), 200),
      case when coalesce(e.payload->>'Country / city', '') <> '' and e.payload->>'Country / city' !~* 'india' then 'Global' else 'India' end,
      left(coalesce(nullif(e.payload->>'Service', ''), e.form_type), 200),
      'Website', e.id, e.created_at,
      left((select string_agg(key || ': ' || value, E'\n') from jsonb_each_text(e.payload)), 4000)
    )
    on conflict (enquiry_id) do nothing;
  end loop;
end $$;

alter table public.crm_leads enable row level security;
alter table public.crm_quotes enable row level security;
alter table public.crm_invoices enable row level security;
alter table public.crm_campaigns enable row level security;
alter table public.crm_activity enable row level security;

do $$
declare t text;
begin
  foreach t in array array['crm_leads', 'crm_quotes', 'crm_invoices', 'crm_campaigns', 'crm_activity'] loop
    execute format('drop policy if exists "crm staff only" on public.%I', t);
    execute format('create policy "crm staff only" on public.%I for all to authenticated using ((select public.is_lawbull_staff())) with check ((select public.is_lawbull_staff()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Live updates for everyone with the CRM open.
do $$
declare t text;
begin
  foreach t in array array['crm_leads', 'crm_quotes', 'crm_invoices', 'crm_campaigns', 'crm_activity'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object or undefined_object then null;
    end;
  end loop;
end $$;

create index if not exists crm_leads_stage_idx on public.crm_leads (stage);
create index if not exists crm_quotes_created_idx on public.crm_quotes (created_at desc);
create index if not exists crm_invoices_due_idx on public.crm_invoices (due_on);
create index if not exists crm_activity_created_idx on public.crm_activity (created_at desc);
