CREATE TABLE public.business_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('material', 'manufacturing', 'packaging', 'delivery', 'marketing', 'other')),
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  occurred_on DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_expenses TO authenticated;
GRANT ALL ON public.business_expenses TO service_role;
ALTER TABLE public.business_expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs manage own business expenses" ON public.business_expenses FOR ALL TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (
    owner_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_expenses.business_id AND b.owner_id = (select auth.uid()))
  );
CREATE INDEX business_expenses_owner_date_idx ON public.business_expenses(owner_id, occurred_on DESC);
CREATE INDEX business_expenses_business_product_idx ON public.business_expenses(business_id, product_id);
CREATE TRIGGER set_business_expenses_updated_at BEFORE UPDATE ON public.business_expenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.business_growth_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 240),
  detail TEXT,
  horizon_days INTEGER NOT NULL CHECK (horizon_days IN (30, 60, 90)),
  target TEXT,
  due_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_growth_tasks TO authenticated;
GRANT ALL ON public.business_growth_tasks TO service_role;
ALTER TABLE public.business_growth_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs manage own business growth tasks" ON public.business_growth_tasks FOR ALL TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (
    owner_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_growth_tasks.business_id AND b.owner_id = (select auth.uid()))
  );
CREATE INDEX business_growth_tasks_owner_horizon_idx ON public.business_growth_tasks(owner_id, horizon_days, is_completed, due_date);
CREATE TRIGGER set_business_growth_tasks_updated_at BEFORE UPDATE ON public.business_growth_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.business_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('low_stock', 'order', 'opportunity', 'performance')),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 240),
  detail TEXT NOT NULL CHECK (char_length(detail) BETWEEN 1 AND 1000),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_notifications TO authenticated;
GRANT ALL ON public.business_notifications TO service_role;
ALTER TABLE public.business_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs manage own business notifications" ON public.business_notifications FOR ALL TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (
    owner_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_notifications.business_id AND b.owner_id = (select auth.uid()))
  );
CREATE INDEX business_notifications_owner_unread_idx ON public.business_notifications(owner_id, is_read, created_at DESC);
CREATE UNIQUE INDEX business_notifications_open_low_stock_idx ON public.business_notifications(business_id, type, product_id) WHERE type = 'low_stock' AND is_read = false;

CREATE OR REPLACE FUNCTION public.sync_low_stock_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.availability_status = 'in_stock' AND NEW.inventory_quantity <= NEW.low_stock_threshold THEN
    INSERT INTO public.business_notifications (business_id, owner_id, product_id, type, title, detail)
    VALUES (NEW.business_id, NEW.owner_id, NEW.id, 'low_stock', 'Low stock: ' || NEW.name, NEW.inventory_quantity::text || ' units remain; threshold is ' || NEW.low_stock_threshold::text || '.')
    ON CONFLICT (business_id, type, product_id) WHERE type = 'low_stock' AND is_read = false
    DO UPDATE SET detail = EXCLUDED.detail, created_at = now();
  ELSE
    UPDATE public.business_notifications
    SET is_read = true, read_at = now()
    WHERE business_id = NEW.business_id AND product_id = NEW.id AND type = 'low_stock' AND is_read = false;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_low_stock_notification() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_low_stock_notification() TO service_role;
CREATE TRIGGER notify_low_stock_after_product_change
AFTER INSERT OR UPDATE OF inventory_quantity, low_stock_threshold, availability_status ON public.products
FOR EACH ROW EXECUTE FUNCTION public.sync_low_stock_notification();

INSERT INTO public.business_notifications (business_id, owner_id, product_id, type, title, detail)
SELECT p.business_id, p.owner_id, p.id, 'low_stock', 'Low stock: ' || p.name, p.inventory_quantity::text || ' units remain; threshold is ' || p.low_stock_threshold::text || '.'
FROM public.products p
WHERE p.availability_status = 'in_stock' AND p.inventory_quantity <= p.low_stock_threshold
ON CONFLICT (business_id, type, product_id) WHERE type = 'low_stock' AND is_read = false
DO UPDATE SET detail = EXCLUDED.detail, created_at = now();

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
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT b.id INTO v_business_id FROM public.businesses b WHERE b.owner_id = auth.uid() LIMIT 1;
  IF v_business_id IS NULL THEN RAISE EXCEPTION 'Shop not found'; END IF;

  WITH own_products AS (
    SELECT p.id, p.name, p.category, p.expected_price, p.inventory_quantity, p.low_stock_threshold, p.availability_status, p.listing_status
    FROM public.products p WHERE p.business_id = v_business_id AND p.owner_id = auth.uid()
  ), sales AS (
    SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price, o.customer_id, o.entrepreneur_status, o.created_at::date AS order_date
    FROM public.customer_order_items oi
    JOIN public.customer_orders o ON o.id = oi.order_id
    JOIN own_products p ON p.id = oi.product_id
    WHERE o.status <> 'cancelled' AND o.entrepreneur_status <> 'cancelled' AND o.created_at >= CURRENT_DATE - (v_days - 1)
  ), all_sales AS (
    SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price, o.customer_id, o.entrepreneur_status
    FROM public.customer_order_items oi
    JOIN public.customer_orders o ON o.id = oi.order_id
    JOIN own_products p ON p.id = oi.product_id
    WHERE o.status <> 'cancelled' AND o.entrepreneur_status <> 'cancelled'
  ), product_stats AS (
    SELECT p.id, p.name, p.category, p.expected_price, p.inventory_quantity, p.low_stock_threshold, p.availability_status, p.listing_status,
      COALESCE((SELECT SUM(s.quantity) FROM sales s WHERE s.product_id = p.id), 0)::INTEGER AS units_sold,
      COALESCE((SELECT SUM(s.quantity * s.unit_price) FROM sales s WHERE s.product_id = p.id), 0)::NUMERIC AS revenue,
      COALESCE((SELECT SUM(e.amount) FROM public.business_expenses e WHERE e.product_id = p.id AND e.occurred_on >= CURRENT_DATE - (v_days - 1)), 0)::NUMERIC AS expenses,
      COALESCE((SELECT COUNT(*) FROM public.product_views pv WHERE pv.product_id = p.id AND pv.viewed_at >= CURRENT_DATE - (v_days - 1)), 0)::INTEGER AS product_views,
      COALESCE((SELECT SUM(ci.quantity) FROM public.customer_cart_items ci WHERE ci.product_id = p.id), 0)::INTEGER AS current_cart_units
    FROM own_products p
  ), categories AS (
    SELECT category, SUM(units_sold)::INTEGER AS units_sold, SUM(revenue)::NUMERIC AS revenue, SUM(product_views)::INTEGER AS product_views FROM product_stats GROUP BY category
  ), daily AS (
    SELECT order_date, SUM(quantity)::INTEGER AS units_sold, SUM(quantity * unit_price)::NUMERIC AS revenue FROM sales GROUP BY order_date ORDER BY order_date
  ), totals AS (
    SELECT COALESCE(SUM(quantity), 0)::INTEGER AS units_sold, COALESCE(SUM(quantity * unit_price), 0)::NUMERIC AS revenue, COUNT(DISTINCT product_id)::INTEGER AS products_sold, COUNT(DISTINCT order_id)::INTEGER AS order_count, COUNT(DISTINCT customer_id)::INTEGER AS customer_count FROM sales
  ), repeat_customers AS (
    SELECT COUNT(*)::INTEGER AS count FROM (SELECT customer_id FROM sales GROUP BY customer_id HAVING COUNT(DISTINCT order_id) > 1) r
  ), expenses AS (
    SELECT COALESCE(SUM(amount), 0)::NUMERIC AS amount FROM public.business_expenses WHERE business_id = v_business_id AND owner_id = auth.uid() AND occurred_on >= CURRENT_DATE - (v_days - 1)
  )
  SELECT jsonb_build_object(
    'periodDays', v_days, 'generatedAt', now(),
    'totals', (SELECT jsonb_build_object('unitsSold', units_sold, 'revenue', revenue, 'productsSold', products_sold, 'orderCount', order_count, 'customerCount', customer_count, 'repeatCustomerCount', (SELECT count FROM repeat_customers), 'pendingOrders', (SELECT COUNT(DISTINCT order_id) FROM sales WHERE entrepreneur_status IN ('pending', 'confirmed', 'processing')), 'completedOrders', (SELECT COUNT(DISTINCT order_id) FROM sales WHERE entrepreneur_status = 'delivered'), 'expenses', (SELECT amount FROM expenses), 'estimatedNetProfit', revenue - (SELECT amount FROM expenses), 'productViews', (SELECT COUNT(*) FROM public.product_views pv WHERE pv.business_id = v_business_id AND pv.viewed_at >= CURRENT_DATE - (v_days - 1)), 'shopVisits', (SELECT COUNT(*) FROM public.shop_visits sv WHERE sv.business_id = v_business_id AND sv.viewed_at >= CURRENT_DATE - (v_days - 1))) FROM totals),
    'products', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name, 'category', category, 'currentPrice', expected_price, 'inventoryQuantity', inventory_quantity, 'lowStockThreshold', low_stock_threshold, 'availabilityStatus', availability_status, 'listingStatus', listing_status, 'unitsSold', units_sold, 'revenue', revenue, 'expenses', expenses, 'estimatedNetProfit', revenue - expenses, 'productViews', product_views, 'currentCartUnits', current_cart_units) ORDER BY revenue DESC, units_sold DESC, product_views DESC, name) FROM product_stats), '[]'::jsonb),
    'categories', COALESCE((SELECT jsonb_agg(jsonb_build_object('category', category, 'unitsSold', units_sold, 'revenue', revenue, 'productViews', product_views) ORDER BY revenue DESC, units_sold DESC, product_views DESC, category) FROM categories), '[]'::jsonb),
    'dailySales', COALESCE((SELECT jsonb_agg(jsonb_build_object('date', order_date, 'unitsSold', units_sold, 'revenue', revenue) ORDER BY order_date) FROM daily), '[]'::jsonb),
    'salesHistory', COALESCE((SELECT jsonb_build_object('unitsSold', COALESCE(SUM(quantity), 0)::INTEGER, 'revenue', COALESCE(SUM(quantity * unit_price), 0)::NUMERIC) FROM all_sales), jsonb_build_object('unitsSold', 0, 'revenue', 0))
  ) INTO v_result;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.get_business_intelligence(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_business_intelligence(INTEGER) TO authenticated, service_role;