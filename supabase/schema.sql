-- profiles: 유저 기본 정보 (auth.users 연동)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  name text not null,
  role text not null check (role in ('couple', 'freelancer')),
  phone text,
  avatar_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- freelancers: 프리랜서 상세 정보
create table public.freelancers (
  id uuid default gen_random_uuid() primary key,
  profile_id uuid references public.profiles on delete cascade not null unique,
  category text not null check (category in (
    'hair_styling',
    'mobile_hair_makeup',
    'bouquet',
    'iphone_snap',
    'wedding_snap',
    'wedding_dvd'
  )),
  bio text,
  location text,
  price_range_min integer,
  price_range_max integer,
  rating numeric(3,2) default 0 not null,
  review_count integer default 0 not null,
  is_available boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- portfolio_items: 포트폴리오 이미지
create table public.portfolio_items (
  id uuid default gen_random_uuid() primary key,
  freelancer_id uuid references public.freelancers on delete cascade not null,
  image_url text not null,
  caption text,
  order_index integer default 0 not null,
  created_at timestamptz default now() not null
);

-- bookings: 예약 신청
create table public.bookings (
  id uuid default gen_random_uuid() primary key,
  couple_id uuid references public.profiles on delete cascade not null,
  freelancer_id uuid references public.freelancers on delete cascade not null,
  service_date date not null,
  message text,
  status text default 'pending' not null check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- reviews: 리뷰
create table public.reviews (
  id uuid default gen_random_uuid() primary key,
  booking_id uuid references public.bookings on delete cascade not null unique,
  couple_id uuid references public.profiles on delete cascade not null,
  freelancer_id uuid references public.freelancers on delete cascade not null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now() not null
);

-- updated_at 자동 갱신 트리거
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger handle_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();
create trigger handle_updated_at before update on public.freelancers
  for each row execute function public.handle_updated_at();
create trigger handle_updated_at before update on public.bookings
  for each row execute function public.handle_updated_at();

-- 리뷰 작성 시 freelancer rating 자동 업데이트
create or replace function public.update_freelancer_rating()
returns trigger as $$
begin
  update public.freelancers
  set
    rating = (select avg(rating) from public.reviews where freelancer_id = new.freelancer_id),
    review_count = (select count(*) from public.reviews where freelancer_id = new.freelancer_id)
  where id = new.freelancer_id;
  return new;
end;
$$ language plpgsql;

create trigger update_freelancer_rating after insert on public.reviews
  for each row execute function public.update_freelancer_rating();

-- RLS 활성화
alter table public.profiles enable row level security;
alter table public.freelancers enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;

-- RLS 정책
create policy "누구나 프로필 조회 가능" on public.profiles for select using (true);
create policy "본인 프로필 삽입" on public.profiles for insert with check (auth.uid() = id);
create policy "본인 프로필 수정" on public.profiles for update using (auth.uid() = id);

create policy "누구나 프리랜서 조회 가능" on public.freelancers for select using (true);
create policy "본인 프리랜서 정보 수정" on public.freelancers for update using (auth.uid() = profile_id);
create policy "본인 프리랜서 등록" on public.freelancers for insert with check (auth.uid() = profile_id);

create policy "누구나 포트폴리오 조회 가능" on public.portfolio_items for select using (true);
create policy "해당 프리랜서만 포트폴리오 관리" on public.portfolio_items for all
  using (auth.uid() = (select profile_id from public.freelancers where id = freelancer_id));

create policy "본인 예약 조회" on public.bookings for select
  using (auth.uid() = couple_id or auth.uid() = (select profile_id from public.freelancers where id = freelancer_id));
create policy "커플만 예약 생성" on public.bookings for insert with check (auth.uid() = couple_id);
create policy "관련자만 예약 수정" on public.bookings for update
  using (auth.uid() = couple_id or auth.uid() = (select profile_id from public.freelancers where id = freelancer_id));

create policy "누구나 리뷰 조회" on public.reviews for select using (true);
create policy "커플만 리뷰 작성" on public.reviews for insert with check (auth.uid() = couple_id);
