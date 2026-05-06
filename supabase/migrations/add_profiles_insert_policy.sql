-- profiles INSERT 정책 추가 (회원가입 시 본인 프로필 생성 허용)
create policy "본인 프로필 삽입" on public.profiles for insert with check (auth.uid() = id);
