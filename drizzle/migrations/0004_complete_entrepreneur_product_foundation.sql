ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sku TEXT,
  ADD COLUMN IF NOT EXISTS inventory_quantity INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5;

ALTER TABLE public.products
  ADD CONSTRAINT products_inventory_quantity_nonnegative CHECK (inventory_quantity >= 0) NOT VALID,
  ADD CONSTRAINT products_low_stock_threshold_nonnegative CHECK (low_stock_threshold >= 0) NOT VALID;
ALTER TABLE public.products VALIDATE CONSTRAINT products_inventory_quantity_nonnegative;
ALTER TABLE public.products VALIDATE CONSTRAINT products_low_stock_threshold_nonnegative;

CREATE UNIQUE INDEX IF NOT EXISTS products_owner_sku_unique_idx ON public.products(owner_id, sku) WHERE sku IS NOT NULL;
CREATE INDEX IF NOT EXISTS products_business_id_idx ON public.products(business_id);
CREATE INDEX IF NOT EXISTS product_images_product_id_idx ON public.product_images(product_id);

CREATE TABLE public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  name TEXT NOT NULL,
  sku TEXT,
  price_adjustment NUMERIC(12,2) NOT NULL DEFAULT 0,
  inventory_quantity INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT product_variants_inventory_quantity_nonnegative CHECK (inventory_quantity >= 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_variants TO authenticated;
GRANT ALL ON public.product_variants TO service_role;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs manage own product variations" ON public.product_variants
  FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.has_role(auth.uid(), 'entrepreneur'))
  WITH CHECK (owner_id = auth.uid() AND public.has_role(auth.uid(), 'entrepreneur'));
CREATE INDEX product_variants_product_id_idx ON public.product_variants(product_id);
CREATE UNIQUE INDEX product_variants_owner_sku_unique_idx ON public.product_variants(owner_id, sku) WHERE sku IS NOT NULL;
CREATE TRIGGER product_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

UPDATE public.profiles p
SET account_type = CASE WHEN EXISTS (SELECT 1 FROM public.businesses b WHERE b.owner_id = p.id) THEN 'entrepreneur'::public.account_type ELSE 'customer'::public.account_type END
WHERE p.account_type IS NULL;

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'customer'::public.app_role
FROM public.profiles p
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT DISTINCT b.owner_id, 'entrepreneur'::public.app_role
FROM public.businesses b
ON CONFLICT (user_id, role) DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_account_type public.account_type;
BEGIN
  requested_account_type := CASE
    WHEN NEW.raw_user_meta_data ->> 'account_type' = 'entrepreneur' THEN 'entrepreneur'::public.account_type
    ELSE 'customer'::public.account_type
  END;
  INSERT INTO public.profiles (id, full_name, account_type)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''), requested_account_type);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer'::public.app_role);
  IF requested_account_type = 'entrepreneur' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'entrepreneur'::public.app_role);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_business_owner_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles SET account_type = 'entrepreneur'::public.account_type WHERE id = NEW.owner_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.owner_id, 'entrepreneur'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER businesses_assign_owner_role
AFTER INSERT ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.assign_business_owner_role();

DROP POLICY "Owners manage products" ON public.products;
CREATE POLICY "Entrepreneurs manage own products" ON public.products
  FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.has_role(auth.uid(), 'entrepreneur'))
  WITH CHECK (owner_id = auth.uid() AND public.has_role(auth.uid(), 'entrepreneur'));

DROP POLICY "Owners manage product images" ON public.product_images;
CREATE POLICY "Entrepreneurs manage own product images" ON public.product_images
  FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.has_role(auth.uid(), 'entrepreneur'))
  WITH CHECK (owner_id = auth.uid() AND public.has_role(auth.uid(), 'entrepreneur'));

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.assign_business_owner_role() FROM PUBLIC, anon, authenticated;