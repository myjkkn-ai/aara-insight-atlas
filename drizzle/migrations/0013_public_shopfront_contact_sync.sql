ALTER TABLE public.public_shop_profiles
  ADD COLUMN IF NOT EXISTS public_contact_email TEXT,
  ADD COLUMN IF NOT EXISTS public_shop_phone TEXT;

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
    shop_description, shop_logo_path, location, district, state, public_contact_email,
    public_shop_phone, registration_status, updated_at
  ) VALUES (
    NEW.id, NEW.shop_code, NEW.shop_slug, NEW.name, NEW.category, NEW.custom_category,
    NEW.description, NEW.logo_path, NEW.location, NEW.district, NEW.state, NEW.contact_email,
    NEW.shop_phone, NEW.registration_status, now()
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
    public_contact_email = EXCLUDED.public_contact_email,
    public_shop_phone = EXCLUDED.public_shop_phone,
    registration_status = EXCLUDED.registration_status,
    updated_at = now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_meyora_public_shop() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS businesses_sync_public_shop ON public.businesses;
CREATE TRIGGER businesses_sync_public_shop
  AFTER INSERT OR UPDATE OF name, category, custom_category, description, logo_path, location, district, state, contact_email, shop_phone, registration_status, shop_code, shop_slug ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.sync_meyora_public_shop();

UPDATE public.public_shop_profiles p
SET public_contact_email = b.contact_email,
    public_shop_phone = b.shop_phone,
    updated_at = now()
FROM public.businesses b
WHERE b.id = p.business_id
  AND (p.public_contact_email IS DISTINCT FROM b.contact_email OR p.public_shop_phone IS DISTINCT FROM b.shop_phone);