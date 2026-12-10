-- Native Google Analytics 4 + Search Console OAuth vault for LawBull Insights.
-- Run on the website/CRM Supabase project (tsyqqzakgpnpjjtaeajq).
-- Tokens are encrypted by the Vercel API before storage. No client role can read these tables.

create table if not exists public.google_oauth_states (
  state_hash text primary key,
  user_id uuid not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.google_oauth_credentials (
  provider text primary key check (provider = 'google_seo'),
  connected_by uuid not null,
  connected_email text not null default '',
  refresh_token_ciphertext text not null,
  refresh_token_iv text not null,
  refresh_token_tag text not null,
  granted_scope text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.google_oauth_states enable row level security;
alter table public.google_oauth_credentials enable row level security;
revoke all on public.google_oauth_states from anon, authenticated;
revoke all on public.google_oauth_credentials from anon, authenticated;
grant all on public.google_oauth_states to service_role;
grant all on public.google_oauth_credentials to service_role;

create index if not exists google_oauth_states_expiry_idx
  on public.google_oauth_states (expires_at);
