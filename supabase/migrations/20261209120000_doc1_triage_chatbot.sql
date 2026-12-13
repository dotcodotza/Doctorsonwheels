-- Doc1 triage chatbot: sessions + messages
create table if not exists public.triage_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id bigint,
  patient_email text,
  title text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id bigint primary key generated always as identity,
  session_id uuid not null references public.triage_sessions(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  provider text,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_session_idx on public.chat_messages(session_id, created_at);
alter table public.triage_sessions enable row level security;
alter table public.chat_messages enable row level security;

-- Authenticated users can read/write their own sessions and messages.
-- The Doc1 edge function uses the service role key and bypasses RLS.
create policy "users can view their own triage sessions"
  on public.triage_sessions for select
  to authenticated
  using (auth.uid()::text = user_id::text);

create policy "users can insert their own triage sessions"
  on public.triage_sessions for insert
  to authenticated
  with check (auth.uid()::text = user_id::text);

create policy "users can view their own chat messages"
  on public.chat_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.triage_sessions ts
      where ts.id = chat_messages.session_id
        and ts.user_id::text = auth.uid()::text
    )
  );

create policy "users can insert their own chat messages"
  on public.chat_messages for insert
  to authenticated
  with check (
    exists (
      select 1 from public.triage_sessions ts
      where ts.id = chat_messages.session_id
        and ts.user_id::text = auth.uid()::text
    )
  );
