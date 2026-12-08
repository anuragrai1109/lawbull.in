create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, -- null for customers who signed up with only a mobile number
  role text not null default 'customer' check (role in ('owner', 'staff', 'customer')),
  created_at timestamptz not null default now()
);
alter table public.profiles alter column email drop not null; -- ERP migration 0042

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  form_type text not null check (length(form_type) between 1 and 80),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 12000),
  status text not null default 'new' check (status in ('new', 'in_review', 'responded', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  route text not null check (length(route) between 1 and 200),
  viewed_at timestamptz not null default now()
);

create table if not exists public.service_cases (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  customer_email text not null,
  title text not null check (length(title) between 1 and 200),
  service text not null default '',
  status text not null default 'received' check (status in ('received', 'in_progress', 'waiting_on_client', 'completed')),
  next_step text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  service text not null,
  amount numeric(12,2),
  payment_status text not null default 'not_configured' check (payment_status in ('not_configured', 'pending', 'paid', 'refunded')),
  created_at timestamptz not null default now()
);

create or replace function public.is_lawbull_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner', 'staff')
  );
$$;

create or replace function public.handle_lawbull_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    lower(new.email),
    case when lower(new.email) = 'anurag.lawbull@gmail.com' then 'owner' else 'customer' end
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_lawbull_auth_user_created on auth.users;
create trigger on_lawbull_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_lawbull_new_user();

insert into public.profiles (id, email, role)
select
  u.id,
  lower(u.email),
  case when lower(u.email) = 'anurag.lawbull@gmail.com' then 'owner' else 'customer' end
from auth.users u
on conflict (id) do nothing;

update public.profiles
set role = 'owner'
where lower(email) = 'anurag.lawbull@gmail.com';

alter table public.profiles enable row level security;
alter table public.enquiries enable row level security;
alter table public.page_views enable row level security;
alter table public.service_cases enable row level security;
alter table public.orders enable row level security;

drop policy if exists "profiles read self or staff" on public.profiles;
create policy "profiles read self or staff"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_lawbull_staff()));

drop policy if exists "enquiries submit" on public.enquiries;
create policy "enquiries submit"
  on public.enquiries for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "enquiries read self or staff" on public.enquiries;
create policy "enquiries read self or staff"
  on public.enquiries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_lawbull_staff()));

drop policy if exists "enquiries update staff" on public.enquiries;
create policy "enquiries update staff"
  on public.enquiries for update to authenticated
  using ((select public.is_lawbull_staff()))
  with check ((select public.is_lawbull_staff()));

drop policy if exists "page views submit" on public.page_views;
create policy "page views submit"
  on public.page_views for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "page views read staff" on public.page_views;
create policy "page views read staff"
  on public.page_views for select to authenticated
  using ((select public.is_lawbull_staff()));

drop policy if exists "service cases read self or staff" on public.service_cases;
create policy "service cases read self or staff"
  on public.service_cases for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_lawbull_staff()));

drop policy if exists "service cases insert staff" on public.service_cases;
create policy "service cases insert staff"
  on public.service_cases for insert to authenticated
  with check ((select public.is_lawbull_staff()));

drop policy if exists "service cases update staff" on public.service_cases;
create policy "service cases update staff"
  on public.service_cases for update to authenticated
  using ((select public.is_lawbull_staff()))
  with check ((select public.is_lawbull_staff()));

drop policy if exists "orders read self or staff" on public.orders;
create policy "orders read self or staff"
  on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_lawbull_staff()));

drop policy if exists "orders write staff" on public.orders;
create policy "orders write staff"
  on public.orders for all to authenticated
  using ((select public.is_lawbull_staff()))
  with check ((select public.is_lawbull_staff()));

grant select on public.profiles to authenticated;
grant select, insert, update on public.enquiries to authenticated;
grant insert on public.enquiries to anon;
grant select, insert on public.page_views to authenticated;
grant insert on public.page_views to anon;
grant select, insert, update on public.service_cases to authenticated;
grant select, insert, update on public.orders to authenticated;
grant execute on function public.is_lawbull_staff() to authenticated;

create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_user_id_idx on public.enquiries (user_id);
create index if not exists page_views_viewed_at_idx on public.page_views (viewed_at desc);
create index if not exists service_cases_customer_updated_idx on public.service_cases (customer_id, updated_at desc);
create index if not exists orders_customer_created_idx on public.orders (customer_id, created_at desc);
