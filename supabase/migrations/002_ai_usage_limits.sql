-- Per-user daily Groq API call and token usage tracking
create table if not exists public.ai_usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (timezone('utc', now()))::date,
  requests_used integer not null default 0 check (requests_used >= 0),
  tokens_used integer not null default 0 check (tokens_used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

create index if not exists idx_ai_usage_daily_date on public.ai_usage_daily (usage_date);

alter table public.ai_usage_daily enable row level security;

drop policy if exists "ai_usage_daily_select_own" on public.ai_usage_daily;
create policy "ai_usage_daily_select_own"
  on public.ai_usage_daily
  for select
  using (auth.uid() = user_id);

-- Atomic upsert helper called by the Edge Function using service_role
create or replace function public.consume_ai_quota(
  p_user_id uuid,
  p_tokens integer default 0,
  p_usage_date date default (timezone('utc', now()))::date
)
returns table (
  requests_used integer,
  tokens_used integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.ai_usage_daily (user_id, usage_date, requests_used, tokens_used, updated_at)
  values (p_user_id, p_usage_date, 1, greatest(coalesce(p_tokens, 0), 0), now())
  on conflict (user_id, usage_date)
  do update set
    requests_used = public.ai_usage_daily.requests_used + 1,
    tokens_used = public.ai_usage_daily.tokens_used + greatest(coalesce(p_tokens, 0), 0),
    updated_at = now()
  returning public.ai_usage_daily.requests_used, public.ai_usage_daily.tokens_used
  into requests_used, tokens_used;

  return next;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, integer, date) from public;
grant execute on function public.consume_ai_quota(uuid, integer, date) to service_role;
