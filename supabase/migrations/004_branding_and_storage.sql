-- ============================================================
-- 004_branding_and_storage.sql
-- Branding de cocina + Storage buckets
-- ============================================================

-- Columnas de branding en kitchens (logo_url ya existe)
ALTER TABLE kitchens
  ADD COLUMN IF NOT EXISTS primary_color   text NOT NULL DEFAULT '#000000',
  ADD COLUMN IF NOT EXISTS secondary_color text NOT NULL DEFAULT '#ffffff',
  ADD COLUMN IF NOT EXISTS description     text,
  ADD COLUMN IF NOT EXISTS business_hours  jsonb;

-- ============================================================
-- SUPABASE STORAGE BUCKETS
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('menu-images',      'menu-images',      true),
  ('kitchen-branding', 'kitchen-branding', true),
  ('avatars',          'avatars',          true)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- STORAGE POLICIES — menu-images
-- ============================================================
CREATE POLICY "menu_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'menu-images');

CREATE POLICY "menu_images_upload" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'menu-images'
    AND (SELECT get_my_role()) IN ('admin', 'super_admin')
  );

CREATE POLICY "menu_images_update" ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'menu-images'
    AND (SELECT get_my_role()) IN ('admin', 'super_admin')
  );

CREATE POLICY "menu_images_delete" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'menu-images'
    AND (SELECT get_my_role()) IN ('admin', 'super_admin')
  );

-- ============================================================
-- STORAGE POLICIES — kitchen-branding
-- ============================================================
CREATE POLICY "branding_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'kitchen-branding');

CREATE POLICY "branding_upload" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'kitchen-branding'
    AND (SELECT get_my_role()) IN ('admin', 'super_admin')
  );

CREATE POLICY "branding_update" ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'kitchen-branding'
    AND (SELECT get_my_role()) IN ('admin', 'super_admin')
  );

-- ============================================================
-- STORAGE POLICIES — avatars
-- ============================================================
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "avatars_upload" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'avatars'
    AND (SELECT get_my_role()) IN ('admin', 'staff', 'delivery', 'super_admin')
  );

CREATE POLICY "avatars_update" ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'avatars'
    AND (SELECT get_my_role()) IN ('admin', 'staff', 'delivery', 'super_admin')
  );
