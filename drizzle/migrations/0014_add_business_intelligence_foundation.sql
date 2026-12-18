CREATE TABLE public.ai_business_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 6000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.ai_business_messages TO authenticated;
GRANT ALL ON public.ai_business_messages TO service_role;
ALTER TABLE public.ai_business_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs manage own AI business messages"
  ON public.ai_business_messages FOR ALL TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (
    owner_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = ai_business_messages.business_id
        AND b.owner_id = (select auth.uid())
    )
  );
CREATE INDEX ai_business_messages_owner_business_created_idx
  ON public.ai_business_messages(owner_id, business_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.get_business_intelligence(p_days INTEGER DEFAULT 30)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days INTEGER := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));
  v_business_id UUID;
  v_result JSONB;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT b.id INTO v_business_id
  FROM public.businesses b
  WHERE b.owner_id = auth.uid()
  LIMIT 1;

  IF v_business_id IS NULL THEN
    RAISE EXCEPTION 'Shop not found';
  END IF;

  WITH own_products AS (
    SELECT p.id, p.name, p.category, p.expected_price, p.inventory_quantity,
      p.low_stock_threshold, p.availability_status, p.listing_status, p.created_at
    FROM public.products p
    WHERE p.business_id = v_business_id AND p.owner_id = auth.uid()
  ),
  sales AS (
    SELECT oi.product_id, oi.quantity, oi.unit_price, o.created_at::date AS order_date
    FROM public.customer_order_items oi
    JOIN public.customer_orders o ON o.id = oi.order_id
    JOIN own_products p ON p.id = oi.product_id
    WHERE o.status <> 'cancelled' AND o.entrepreneur_status <> 'cancelled'
      AND o.created_at >= CURRENT_DATE - (v_days - 1)
  ),
  all_sales AS (
    SELECT oi.product_id, oi.quantity, oi.unit_price, o.created_at::date AS order_date
    FROM public.customer_order_items oi
    JOIN public.customer_orders o ON o.id = oi.order_id
    JOIN own_products p ON p.id = oi.product_id
    WHERE o.status <> 'cancelled' AND o.entrepreneur_status <> 'cancelled'
  ),
  product_stats AS (
    SELECT p.id, p.name, p.category, p.expected_price, p.inventory_quantity,
      p.low_stock_threshold, p.availability_status, p.listing_status,
      COALESCE((SELECT SUM(s.quantity) FROM sales s WHERE s.product_id = p.id), 0)::INTEGER AS units_sold,
      COALESCE((SELECT SUM(s.quantity * s.unit_price) FROM sales s WHERE s.product_id = p.id), 0)::NUMERIC AS revenue,
      COALESCE((SELECT COUNT(*) FROM public.product_views pv WHERE pv.product_id = p.id AND pv.viewed_at >= CURRENT_DATE - (v_days - 1)), 0)::INTEGER AS product_views,
      COALESCE((SELECT SUM(ci.quantity) FROM public.customer_cart_items ci WHERE ci.product_id = p.id), 0)::INTEGER AS current_cart_units
    FROM own_products p
  ),
  categories AS (
    SELECT category,
      SUM(units_sold)::INTEGER AS units_sold,
      SUM(revenue)::NUMERIC AS revenue,
      SUM(product_views)::INTEGER AS product_views
    FROM product_stats
    GROUP BY category
  ),
  daily AS (
    SELECT order_date,
      SUM(quantity)::INTEGER AS units_sold,
      SUM(quantity * unit_price)::NUMERIC AS revenue
    FROM sales
    GROUP BY order_date
    ORDER BY order_date
  ),
  totals AS (
    SELECT
      COALESCE(SUM(quantity), 0)::INTEGER AS units_sold,
      COALESCE(SUM(quantity * unit_price), 0)::NUMERIC AS revenue,
      COUNT(DISTINCT product_id)::INTEGER AS products_sold
    FROM sales
  )
  SELECT jsonb_build_object(
    'periodDays', v_days,
    'generatedAt', now(),
    'totals', (SELECT jsonb_build_object(
      'unitsSold', units_sold,
      'revenue', revenue,
      'productsSold', products_sold,
      'orderCount', (SELECT COUNT(DISTINCT s.order_date) FROM sales s),
      'productViews', (SELECT COUNT(*) FROM public.product_views pv WHERE pv.business_id = v_business_id AND pv.viewed_at >= CURRENT_DATE - (v_days - 1)),
      'shopVisits', (SELECT COUNT(*) FROM public.shop_visits sv WHERE sv.business_id = v_business_id AND sv.viewed_at >= CURRENT_DATE - (v_days - 1))
    ) FROM totals),
    'products', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'id', id, 'name', name, 'category', category, 'currentPrice', expected_price,
      'inventoryQuantity', inventory_quantity, 'lowStockThreshold', low_stock_threshold,
      'availabilityStatus', availability_status, 'listingStatus', listing_status,
      'unitsSold', units_sold, 'revenue', revenue, 'productViews', product_views,
      'currentCartUnits', current_cart_units
    ) ORDER BY revenue DESC, units_sold DESC, product_views DESC, name) FROM product_stats), '[]'::jsonb),
    'categories', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'category', category, 'unitsSold', units_sold, 'revenue', revenue, 'productViews', product_views
    ) ORDER BY revenue DESC, units_sold DESC, product_views DESC, category) FROM categories), '[]'::jsonb),
    'dailySales', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'date', order_date, 'unitsSold', units_sold, 'revenue', revenue
    ) ORDER BY order_date) FROM daily), '[]'::jsonb),
    'salesHistory', COALESCE((SELECT jsonb_build_object(
      'unitsSold', COALESCE(SUM(quantity), 0)::INTEGER,
      'revenue', COALESCE(SUM(quantity * unit_price), 0)::NUMERIC
    ) FROM all_sales), jsonb_build_object('unitsSold', 0, 'revenue', 0))
  ) INTO v_result;

  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.get_business_intelligence(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_business_intelligence(INTEGER) TO authenticated, service_role;