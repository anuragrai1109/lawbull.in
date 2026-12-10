-- Native Google Analytics 4 + Search Console OAuth vault for LawBull Insights.
-- Run on website/CRM Supabase project (tsyqqzakgpnpjjtaeajq).
-- Tokens are encrypted by the Vercel API before storage. Only service_role can use RPCs.
create table if not exists public.google_oauth_states (
  state_hash text primary key, user_id uuid not null, expires_at timestamptz not null,
  consumed_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.google_oauth_credentials (
  provider text primary key check (provider = 'google_seo'),
  connected_by uuid not null, connected_email text not null default '',
  refresh_token_ciphertext text not null, refresh_token_iv text not null,
  refresh_token_tag text not null, granted_scope text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.google_oauth_states enable row level security;
alter table public.google_oauth_credentials enable row level security;
revoke all on public.google_oauth_states from anon, authenticated;
revoke all on public.google_oauth_credentials from anon, authenticated;
grant all on public.google_oauth_states to service_role;
grant all on public.google_oauth_credentials to service_role;
create or replace function public.insert_google_oauth_state(p_state_hash text, p_user_id uuid, p_expires_at timestamptz)
returns void language sql security definer set search_path = pg_catalog, public
as $$ insert into public.google_oauth_states(state_hash,user_id,expires_at) values(p_state_hash,p_user_id,p_expires_at); $$;
create or replace function public.consume_google_oauth_state(p_state_hash text)
returns table(user_id uuid) language sql security definer set search_path = pg_catalog, public
as $$ update public.google_oauth_states set consumed_at=now()
where state_hash=p_state_hash and consumed_at is null and expires_at>now()
returning google_oauth_states.user_id; $$;
create or replace function public.upsert_google_oauth_credential(
p_connected_by uuid,p_connected_email text,p_ciphertext text,p_iv text,p_tag text,p_scope text
) returns void language sql security definer set search_path = pg_catalog, public
as $$ insert into public.google_oauth_credentials(provider,connected_by,connected_email,refresh_token_ciphertext,refresh_token_iv,refresh_token_tag,granted_scope,updated_at)
values('google_seo',p_connected_by,coalesce(p_connected_email,''),p_ciphertext,p_iv,p_tag,coalesce(p_scope,''),now())
on conflict(provider) do update set connected_by=excluded.connected_by,connected_email=excluded.connected_email,
refresh_token_ciphertext=excluded.refresh_token_ciphertext,refresh_token_iv=excluded.refresh_token_iv,
refresh_token_tag=excluded.refresh_token_tag,granted_scope=excluded.granted_scope,updated_at=now(); $$;
create or replace function public.get_google_oauth_credential()
returns table(connected_email text,refresh_token_ciphertext text,refresh_token_iv text,refresh_token_tag text,updated_at timestamptz)
language sql security definer set search_path = pg_catalog, public
as $$ select c.connected_email,c.refresh_token_ciphertext,c.refresh_token_iv,c.refresh_token_tag,c.updated_at
from public.google_oauth_credentials c where c.provider='google_seo' limit 1; $$;
revoke all on function public.insert_google_oauth_state(text,uuid,timestamptz) from public,anon,authenticated;
revoke all on function public.consume_google_oauth_state(text) from public,anon,authenticated;
revoke all on function public.upsert_google_oauth_credential(uuid,text,text,text,text,text) from public,anon,authenticated;
revoke all on function public.get_google_oauth_credential() from public,anon,authenticated;
grant execute on function public.insert_google_oauth_state(text,uuid,timestamptz) to service_role;
grant execute on function public.consume_google_oauth_state(text) to service_role;
grant execute on function public.upsert_google_oauth_credential(uuid,text,text,text,text,text) to service_role;
grant execute on function public.get_google_oauth_credential() to service_role;
create index if not exists google_oauth_states_expiry_idx on public.google_oauth_states(expires_at);
