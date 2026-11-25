ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS shop_code TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS shop_slug TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS custom_category TEXT,
  ADD COLUMN IF NOT EXISTS shop_phone TEXT,
  ADD COLUMN IF NOT EXISTS alternative_phone TEXT,
  ADD COLUMN IF NOT EXISTS instagram_url TEXT,
  ADD COLUMN IF NOT EXISTS social_media_url TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS district TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS pincode TEXT,
  ADD COLUMN IF NOT EXISTS owner_full_name TEXT,
  ADD COLUMN IF NOT EXISTS owner_email TEXT,
  ADD COLUMN IF NOT EXISTS owner_phone TEXT,
  ADD COLUMN IF NOT EXISTS owner_designation TEXT NOT NULL DEFAULT 'Shop Owner',
  ADD COLUMN IF NOT EXISTS registration_status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS employee_count INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS businesses_shop_code_unique_idx ON public.businesses(shop_code) WHERE shop_code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS businesses_shop_slug_unique_idx ON public.businesses(shop_slug) WHERE shop_slug IS NOT NULL;

CREATE OR REPLACE FUNCTION public.meyora_shop_slug(value TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT trim(both '-' FROM regexp_replace(lower(coalesce(value, 'shop')), '[^a-z0-9]+', '-', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.set_meyora_business_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
DECLARE
  token TEXT;
BEGIN
  token := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  IF NEW.shop_code IS NULL THEN
    NEW.shop_code := 'MEY-SHOP-' || token;
  END IF;
  IF NEW.shop_slug IS NULL THEN
    NEW.shop_slug := public.meyora_shop_slug(NEW.name) || '-' || lower(substr(token, 1, 6));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER businesses_set_meyora_identity
  BEFORE INSERT ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.set_meyora_business_identity();

CREATE TABLE public.shop_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  employee_name TEXT NOT NULL,
  employee_phone TEXT,
  employee_email TEXT,
  designation TEXT NOT NULL,
  referral_code TEXT NOT NULL UNIQUE DEFAULT ('MEY-EMP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_employees TO authenticated;
GRANT ALL ON public.shop_employees TO service_role;
ALTER TABLE public.shop_employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage their shop employees" ON public.shop_employees
  FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = shop_employees.shop_id AND b.owner_id = auth.uid()))
  WITH CHECK (owner_id = auth.uid() AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = shop_employees.shop_id AND b.owner_id = auth.uid()));
CREATE INDEX shop_employees_shop_id_idx ON public.shop_employees(shop_id);
CREATE TRIGGER shop_employees_set_updated_at
  BEFORE UPDATE ON public.shop_employees
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.public_shop_profiles (
  business_id UUID PRIMARY KEY REFERENCES public.businesses(id) ON DELETE CASCADE,
  shop_code TEXT NOT NULL UNIQUE,
  shop_slug TEXT NOT NULL UNIQUE,
  shop_name TEXT NOT NULL,
  shop_category TEXT NOT NULL,
  custom_category TEXT,
  shop_description TEXT,
  shop_logo_path TEXT,
  location TEXT,
  district TEXT,
  state TEXT,
  registration_status TEXT NOT NULL DEFAULT 'active',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.public_shop_profiles TO anon, authenticated;
GRANT ALL ON public.public_shop_profiles TO service_role;
ALTER TABLE public.public_shop_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view active shop profiles" ON public.public_shop_profiles
  FOR SELECT TO anon, authenticated
  USING (registration_status = 'active');

CREATE OR REPLACE FUNCTION public.sync_meyora_public_shop()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.shop_code IS NULL OR NEW.shop_slug IS NULL THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.public_shop_profiles (
    business_id, shop_code, shop_slug, shop_name, shop_category, custom_category,
    shop_description, shop_logo_path, location, district, state, registration_status, updated_at
  ) VALUES (
    NEW.id, NEW.shop_code, NEW.shop_slug, NEW.name, NEW.category, NEW.custom_category,
    NEW.description, NEW.logo_path, NEW.location, NEW.district, NEW.state, NEW.registration_status, now()
  ) ON CONFLICT (business_id) DO UPDATE SET
    shop_code = EXCLUDED.shop_code,
    shop_slug = EXCLUDED.shop_slug,
    shop_name = EXCLUDED.shop_name,
    shop_category = EXCLUDED.shop_category,
    custom_category = EXCLUDED.custom_category,
    shop_description = EXCLUDED.shop_description,
    shop_logo_path = EXCLUDED.shop_logo_path,
    location = EXCLUDED.location,
    district = EXCLUDED.district,
    state = EXCLUDED.state,
    registration_status = EXCLUDED.registration_status,
    updated_at = now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_meyora_public_shop() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER businesses_sync_public_shop
  AFTER INSERT OR UPDATE OF name, category, custom_category, description, logo_path, location, district, state, registration_status, shop_code, shop_slug ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.sync_meyora_public_shop();

CREATE POLICY "Shop owners upload their own logos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'shop-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Shop owners update their own logos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'shop-logos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'shop-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Shop owners delete their own logos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'shop-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Shop owners view their own logos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'shop-logos' AND (storage.foldername(name))[1] = auth.uid()::text);