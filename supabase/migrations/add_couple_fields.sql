alter table public.profiles
  add column if not exists badge text,
  add column if not exists d_day integer;
