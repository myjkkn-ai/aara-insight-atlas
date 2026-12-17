ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS customer_preferences JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE public.customer_wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, product_id)
);
GRANT SELECT, INSERT, DELETE ON public.customer_wishlists TO authenticated;
GRANT ALL ON public.customer_wishlists TO service_role;
ALTER TABLE public.customer_wishlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers manage own wishlist" ON public.customer_wishlists
  FOR ALL TO authenticated
  USING (customer_id = (select auth.uid()))
  WITH CHECK (customer_id = (select auth.uid()));
CREATE INDEX customer_wishlists_customer_created_idx ON public.customer_wishlists(customer_id, created_at DESC);
CREATE INDEX customer_wishlists_product_id_idx ON public.customer_wishlists(product_id);

CREATE TABLE public.customer_cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT customer_cart_items_quantity_positive CHECK (quantity > 0),
  UNIQUE NULLS NOT DISTINCT (customer_id, product_id, variant_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_cart_items TO authenticated;
GRANT ALL ON public.customer_cart_items TO service_role;
ALTER TABLE public.customer_cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers manage own cart" ON public.customer_cart_items
  FOR ALL TO authenticated
  USING (customer_id = (select auth.uid()))
  WITH CHECK (customer_id = (select auth.uid()));
CREATE INDEX customer_cart_items_customer_updated_idx ON public.customer_cart_items(customer_id, updated_at DESC);
CREATE INDEX customer_cart_items_product_id_idx ON public.customer_cart_items(product_id);
CREATE TRIGGER customer_cart_items_updated_at BEFORE UPDATE ON public.customer_cart_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.customer_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'placed',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT customer_orders_status CHECK (status IN ('placed', 'processing', 'fulfilled', 'cancelled')),
  CONSTRAINT customer_orders_subtotal_nonnegative CHECK (subtotal >= 0)
);
GRANT SELECT, INSERT ON public.customer_orders TO authenticated;
GRANT ALL ON public.customer_orders TO service_role;
ALTER TABLE public.customer_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers view own orders" ON public.customer_orders
  FOR SELECT TO authenticated
  USING (customer_id = (select auth.uid()));
CREATE POLICY "Customers place own orders" ON public.customer_orders
  FOR INSERT TO authenticated
  WITH CHECK (customer_id = (select auth.uid()));
CREATE INDEX customer_orders_customer_created_idx ON public.customer_orders(customer_id, created_at DESC);
CREATE TRIGGER customer_orders_updated_at BEFORE UPDATE ON public.customer_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.customer_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.customer_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT,
  unit_price NUMERIC(12,2) NOT NULL,
  quantity INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT customer_order_items_unit_price_nonnegative CHECK (unit_price >= 0),
  CONSTRAINT customer_order_items_quantity_positive CHECK (quantity > 0)
);
GRANT SELECT, INSERT ON public.customer_order_items TO authenticated;
GRANT ALL ON public.customer_order_items TO service_role;
ALTER TABLE public.customer_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers view own order items" ON public.customer_order_items
  FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.customer_orders WHERE customer_id = (select auth.uid())));
CREATE POLICY "Customers create own order items" ON public.customer_order_items
  FOR INSERT TO authenticated
  WITH CHECK (order_id IN (SELECT id FROM public.customer_orders WHERE customer_id = (select auth.uid())));
CREATE INDEX customer_order_items_order_id_idx ON public.customer_order_items(order_id);
CREATE INDEX customer_order_items_product_id_idx ON public.customer_order_items(product_id);

CREATE TABLE public.virtual_previews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  source_image_path TEXT NOT NULL,
  preview_image_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  CONSTRAINT virtual_previews_status CHECK (status IN ('pending', 'completed', 'failed'))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.virtual_previews TO authenticated;
GRANT ALL ON public.virtual_previews TO service_role;
ALTER TABLE public.virtual_previews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers manage own previews" ON public.virtual_previews
  FOR ALL TO authenticated
  USING (customer_id = (select auth.uid()))
  WITH CHECK (customer_id = (select auth.uid()));
CREATE INDEX virtual_previews_customer_created_idx ON public.virtual_previews(customer_id, created_at DESC);
CREATE INDEX virtual_previews_product_id_idx ON public.virtual_previews(product_id);

DROP POLICY IF EXISTS "Entrepreneurs manage own products" ON public.products;
CREATE POLICY "Authenticated customers browse products" ON public.products
  FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Entrepreneurs insert own products" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (select auth.uid()) AND r.role = 'entrepreneur'::public.app_role)
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.owner_id = (select auth.uid()))
  );
CREATE POLICY "Entrepreneurs update own products" ON public.products
  FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.owner_id = (select auth.uid())))
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.owner_id = (select auth.uid())));
CREATE POLICY "Entrepreneurs delete own products" ON public.products
  FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.owner_id = (select auth.uid())));

DROP POLICY IF EXISTS "Entrepreneurs manage own product images" ON public.product_images;
CREATE POLICY "Authenticated customers browse product images" ON public.product_images
  FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Entrepreneurs write own product images" ON public.product_images
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.owner_id = (select auth.uid())));
CREATE POLICY "Entrepreneurs update own product images" ON public.product_images
  FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.owner_id = (select auth.uid())))
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.owner_id = (select auth.uid())));
CREATE POLICY "Entrepreneurs delete own product images" ON public.product_images
  FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.owner_id = (select auth.uid())));

DROP POLICY IF EXISTS "Entrepreneurs manage own product variations" ON public.product_variants;
CREATE POLICY "Authenticated customers browse product variations" ON public.product_variants
  FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Entrepreneurs write own product variations" ON public.product_variants
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.owner_id = (select auth.uid())));
CREATE POLICY "Entrepreneurs update own product variations" ON public.product_variants
  FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.owner_id = (select auth.uid())))
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.owner_id = (select auth.uid())));
CREATE POLICY "Entrepreneurs delete own product variations" ON public.product_variants
  FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.owner_id = (select auth.uid())));

CREATE POLICY "Authenticated customers browse product media" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'product-images');
CREATE POLICY "Customers manage own uploads" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'customer-uploads' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'customer-uploads' AND (storage.foldername(name))[1] = (select auth.uid())::text);