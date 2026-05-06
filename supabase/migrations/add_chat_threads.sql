-- Unified chat threads (inquiry + booking-linked)
CREATE TABLE IF NOT EXISTS chat_threads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  couple_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  freelancer_id UUID NOT NULL REFERENCES freelancers(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE chat_threads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "thread_select" ON chat_threads FOR SELECT USING (
  couple_id = auth.uid() OR
  EXISTS (SELECT 1 FROM freelancers f WHERE f.id = freelancer_id AND f.profile_id = auth.uid())
);

CREATE POLICY "thread_insert" ON chat_threads FOR INSERT WITH CHECK (
  couple_id = auth.uid()
);

CREATE POLICY "thread_update" ON chat_threads FOR UPDATE USING (
  couple_id = auth.uid() OR
  EXISTS (SELECT 1 FROM freelancers f WHERE f.id = freelancer_id AND f.profile_id = auth.uid())
);

-- Recreate direct_messages with thread_id instead of booking_id
DROP TABLE IF EXISTS direct_messages CASCADE;

CREATE TABLE direct_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  thread_id UUID NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dm_select" ON direct_messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM chat_threads t WHERE t.id = thread_id AND (
      t.couple_id = auth.uid() OR
      EXISTS (SELECT 1 FROM freelancers f WHERE f.id = t.freelancer_id AND f.profile_id = auth.uid())
    )
  )
);

CREATE POLICY "dm_insert" ON direct_messages FOR INSERT WITH CHECK (
  sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM chat_threads t WHERE t.id = thread_id AND (
      t.couple_id = auth.uid() OR
      EXISTS (SELECT 1 FROM freelancers f WHERE f.id = t.freelancer_id AND f.profile_id = auth.uid())
    )
  )
);
