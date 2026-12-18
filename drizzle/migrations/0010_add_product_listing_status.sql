ALTER TABLE public.products
  ADD COLUMN listing_status text NOT NULL DEFAULT 'published',
  ADD COLUMN availability_status text NOT NULL DEFAULT 'in_stock';

ALTER TABLE public.products
  ADD CONSTRAINT products_listing_status_check CHECK (listing_status IN ('draft', 'published')),
  ADD CONSTRAINT products_availability_status_check CHECK (availability_status IN ('in_stock', 'out_of_stock'));

CREATE INDEX products_published_inventory_idx
  ON public.products (listing_status, availability_status, created_at DESC);

DROP POLICY IF EXISTS "Authenticated customers browse products" ON public.products;
CREATE POLICY "Customers browse published products"
  ON public.products FOR SELECT TO authenticated
  USING (listing_status = 'published');