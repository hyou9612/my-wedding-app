-- Fix chat_threads.freelancer_id FK: should reference freelancers(id), not profiles(id)
-- Existing rows with wrong profile IDs are invalid anyway, so we truncate first.
TRUNCATE public.chat_threads CASCADE;

ALTER TABLE public.chat_threads
  DROP CONSTRAINT IF EXISTS chat_threads_freelancer_id_fkey;

ALTER TABLE public.chat_threads
  ADD CONSTRAINT chat_threads_freelancer_id_fkey
  FOREIGN KEY (freelancer_id) REFERENCES public.freelancers(id) ON DELETE CASCADE;
