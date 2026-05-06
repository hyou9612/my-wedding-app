-- Products: max bookings per day
ALTER TABLE products ADD COLUMN IF NOT EXISTS max_per_day INTEGER DEFAULT 1;

-- Bookings: link to product, time note, coupon, reject reason, price snapshot
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES products(id) ON DELETE SET NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS time_note TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reject_reason TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS price INTEGER;
