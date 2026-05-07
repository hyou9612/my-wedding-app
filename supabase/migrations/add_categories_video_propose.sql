-- Drop existing check constraint on freelancers.category and add new one with 2 new categories
ALTER TABLE public.freelancers
  DROP CONSTRAINT IF EXISTS freelancers_category_check;

ALTER TABLE public.freelancers
  ADD CONSTRAINT freelancers_category_check
  CHECK (category IN (
    'hair_styling',
    'mobile_hair_makeup',
    'bouquet',
    'iphone_snap',
    'wedding_snap',
    'wedding_dvd',
    'video_production',
    'propose'
  ));
