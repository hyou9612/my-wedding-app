create table public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  hall_id text not null,
  user_id uuid references public.profiles on delete cascade not null,
  text text,
  image_url text,
  created_at timestamptz default now() not null
);

create index chat_messages_hall_created on public.chat_messages (hall_id, created_at);

alter table public.chat_messages enable row level security;

create policy "authenticated read" on public.chat_messages
  for select to authenticated using (true);

create policy "insert own" on public.chat_messages
  for insert to authenticated
  with check (user_id = auth.uid());

-- profiles: read/update RLS
alter table public.profiles enable row level security;

create policy "profiles: authenticated read" on public.profiles
  for select to authenticated using (true);

create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid());

-- freelancers RLS
alter table public.freelancers enable row level security;

create policy "freelancers: public read" on public.freelancers
  for select to authenticated using (true);

create policy "freelancers: insert own" on public.freelancers
  for insert to authenticated
  with check (profile_id = auth.uid());

create policy "freelancers: update own" on public.freelancers
  for update to authenticated using (profile_id = auth.uid());

-- portfolio_items RLS
alter table public.portfolio_items enable row level security;

create policy "portfolio: public read" on public.portfolio_items
  for select to authenticated using (true);

create policy "portfolio: insert own" on public.portfolio_items
  for insert to authenticated
  with check (
    freelancer_id in (
      select id from public.freelancers where profile_id = auth.uid()
    )
  );

create policy "portfolio: delete own" on public.portfolio_items
  for delete to authenticated using (
    freelancer_id in (
      select id from public.freelancers where profile_id = auth.uid()
    )
  );

-- chat-images storage bucket
insert into storage.buckets (id, name, public)
values ('chat-images', 'chat-images', true)
on conflict (id) do nothing;

create policy "chat-images: insert auth" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'chat-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "chat-images: public read" on storage.objects
  for select to public
  using (bucket_id = 'chat-images');
