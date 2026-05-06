-- Add categories (multi-select) and available_dates to freelancers
ALTER TABLE freelancers
  ADD COLUMN IF NOT EXISTS categories TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS available_dates TEXT[] DEFAULT '{}';

-- Backfill: copy existing single category into the new array column
UPDATE freelancers SET categories = ARRAY[category::text] WHERE categories = '{}' AND category IS NOT NULL;

-- products table
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  freelancer_id UUID NOT NULL REFERENCES freelancers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  discount_type TEXT NOT NULL DEFAULT 'none' CHECK (discount_type IN ('none', 'percent', 'coupon')),
  discount_value TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for products
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products_select_all" ON products FOR SELECT USING (true);

CREATE POLICY "products_insert_own" ON products FOR INSERT
  WITH CHECK (
    freelancer_id IN (SELECT id FROM freelancers WHERE profile_id = auth.uid())
  );

CREATE POLICY "products_update_own" ON products FOR UPDATE
  USING (
    freelancer_id IN (SELECT id FROM freelancers WHERE profile_id = auth.uid())
  );

CREATE POLICY "products_delete_own" ON products FOR DELETE
  USING (
    freelancer_id IN (SELECT id FROM freelancers WHERE profile_id = auth.uid())
  );
