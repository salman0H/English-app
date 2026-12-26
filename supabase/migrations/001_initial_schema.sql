-- زبان برای فرار از ایران — Initial PostgreSQL Schema for Supabase
-- نکته معماری: content_id از نوع TEXT و پایدار است تا با JSONهای استاتیک هماهنگ باشد.

create extension if not exists "pgcrypto";

-- 1. Profiles & Settings
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  current_level text not null default 'B1',
  target_level text not null default 'B2',
  daily_goal_minutes int not null default 30,
  daily_word_goal int not null default 20,
  active_skills text[] not null default array['vocabulary', 'grammar', 'speaking', 'writing'],
  theme text not null default 'light',
  total_score int not null default 0,
  current_streak int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Learning Sessions
create table if not exists public.learning_sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_type text not null default 'daily',
  started_at timestamptz not null,
  completed_at timestamptz,
  duration_seconds int not null default 0,
  score_earned int not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

-- 3. Session Items
create table if not exists public.session_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.learning_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_id text not null,
  item_type text not null,
  sequence int not null default 0,
  completed boolean not null default false
);

-- 4. User Vocabulary (FSRS-ready state)
create table if not exists public.user_vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_id text not null,
  state text not null default 'new', -- new | learning | review | relearning
  stability double precision not null default 0,
  difficulty double precision not null default 5.0,
  elapsed_days int not null default 0,
  scheduled_days int not null default 0,
  repetitions int not null default 0,
  lapses int not null default 0,
  is_bookmarked boolean not null default false,
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(user_id, content_id)
);

-- 5. Review History (Append-only with idempotency key)
create table if not exists public.review_history (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_id text not null,
  session_id uuid references public.learning_sessions(id) on delete set null,
  rating smallint not null check (rating between 1 and 4), -- 1: Again, 2: Hard, 3: Good, 4: Easy
  reviewed_at timestamptz not null
);

-- 6. User Errors (Writing / Speaking / Grammar mistake bank)
create table if not exists public.user_errors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  error_category text not null, -- preposition | tense | collocation | structure | vocabulary
  source_skill text not null,   -- writing | speaking | practice | groq_analysis
  original_text text not null,
  corrected_text text not null,
  explanation_fa text,
  content_id text,
  resolved_count int not null default 0,
  mastered boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Daily Progress
create table if not exists public.daily_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  study_date date not null,
  words_learned int not null default 0,
  reviews_completed int not null default 0,
  minutes_spent int not null default 0,
  score_earned int not null default 0,
  unique(user_id, study_date)
);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.learning_sessions enable row level security;
alter table public.session_items enable row level security;
alter table public.user_vocabulary enable row level security;
alter table public.review_history enable row level security;
alter table public.user_errors enable row level security;
alter table public.daily_progress enable row level security;

create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own sessions" on public.learning_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own session items" on public.session_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own vocabulary" on public.user_vocabulary
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own review history" on public.review_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own errors" on public.user_errors
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own daily progress" on public.daily_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ساخت خودکار رکورد پروفایل هنگام ثبت‌نام کاربر جدید
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
