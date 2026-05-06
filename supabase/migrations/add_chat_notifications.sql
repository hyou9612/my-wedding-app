-- 1:1 booking-based direct messages
CREATE TABLE IF NOT EXISTS direct_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;

-- Both participants in the booking can read messages
CREATE POLICY "dm_read" ON direct_messages FOR SELECT USING (
  sender_id = auth.uid() OR EXISTS (
    SELECT 1 FROM bookings b WHERE b.id = booking_id AND (
      b.couple_id = auth.uid() OR
      EXISTS (SELECT 1 FROM freelancers f WHERE f.id = b.freelancer_id AND f.profile_id = auth.uid())
    )
  )
);

-- Only participants can send messages
CREATE POLICY "dm_write" ON direct_messages FOR INSERT WITH CHECK (
  sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM bookings b WHERE b.id = booking_id AND (
      b.couple_id = auth.uid() OR
      EXISTS (SELECT 1 FROM freelancers f WHERE f.id = b.freelancer_id AND f.profile_id = auth.uid())
    )
  )
);

-- In-app notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  content TEXT NOT NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notif_read" ON notifications FOR SELECT USING (user_id = auth.uid());
-- Any authenticated user can create a notification for any user_id (app logic enforces correctness)
CREATE POLICY "notif_write" ON notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "notif_update" ON notifications FOR UPDATE USING (user_id = auth.uid());
