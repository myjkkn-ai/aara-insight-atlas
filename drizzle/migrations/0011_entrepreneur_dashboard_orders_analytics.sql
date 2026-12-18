ALTER TABLE public.customer_orders
  ADD COLUMN IF NOT EXISTS customer_name TEXT,
  ADD COLUMN IF NOT EXISTS entrepreneur_status TEXT NOT NULL DEFAULT 'pending';

ALTER TABLE public.customer_orders
  ADD CONSTRAINT customer_orders_entrepreneur_status_check
  CHECK (entrepreneur_status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'));

CREATE INDEX IF NOT EXISTS customer_orders_entrepreneur_status_created_idx
  ON public.customer_orders (entrepreneur_status, created_at DESC);

CREATE POLICY "Entrepreneurs view own orders"
  ON public.customer_orders FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.customer_order_items oi
      JOIN public.products p ON p.id = oi.product_id
      WHERE oi.order_id = customer_orders.id
        AND p.owner_id = (select auth.uid())
    )
  );

CREATE POLICY "Entrepreneurs view own order items"
  ON public.customer_order_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = customer_order_items.product_id
        AND p.owner_id = (select auth.uid())
    )
  );

CREATE OR REPLACE FUNCTION public.update_entrepreneur_order_status(
  p_order_id UUID,
  p_status TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_status NOT IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid order status';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.customer_order_items oi
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
      AND p.owner_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  UPDATE public.customer_orders
  SET entrepreneur_status = p_status
  WHERE id = p_order_id;
END;
$$;
REVOKE ALL ON FUNCTION public.update_entrepreneur_order_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_entrepreneur_order_status(UUID, TEXT) TO authenticated, service_role;

CREATE TABLE public.shop_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  visitor_key UUID NOT NULL,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, visitor_key, visit_date)
);
GRANT SELECT ON public.shop_visits TO authenticated;
GRANT ALL ON public.shop_visits TO service_role;
ALTER TABLE public.shop_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs view their shop visits"
  ON public.shop_visits FOR SELECT TO authenticated
  USING (
    business_id IN (
      SELECT b.id
      FROM public.businesses b
      WHERE b.owner_id = (select auth.uid())
    )
  );
CREATE INDEX shop_visits_business_viewed_idx ON public.shop_visits (business_id, viewed_at DESC);

CREATE TABLE public.product_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  visitor_key UUID NOT NULL,
  view_date DATE NOT NULL DEFAULT CURRENT_DATE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, visitor_key, view_date)
);
GRANT SELECT ON public.product_views TO authenticated;
GRANT ALL ON public.product_views TO service_role;
ALTER TABLE public.product_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs view their product visits"
  ON public.product_views FOR SELECT TO authenticated
  USING (
    business_id IN (
      SELECT b.id
      FROM public.businesses b
      WHERE b.owner_id = (select auth.uid())
    )
  );
CREATE INDEX product_views_business_viewed_idx ON public.product_views (business_id, viewed_at DESC);
CREATE INDEX product_views_product_viewed_idx ON public.product_views (product_id, viewed_at DESC);