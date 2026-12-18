DROP POLICY IF EXISTS "Entrepreneurs view own orders" ON public.customer_orders;
DROP POLICY IF EXISTS "Entrepreneurs view own order items" ON public.customer_order_items;

CREATE OR REPLACE FUNCTION public.entrepreneur_owns_order(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.customer_order_items oi
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
      AND p.owner_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION public.entrepreneur_owns_product(p_product_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.id = p_product_id
      AND p.owner_id = auth.uid()
  )
$$;

REVOKE ALL ON FUNCTION public.entrepreneur_owns_order(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.entrepreneur_owns_product(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.entrepreneur_owns_order(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.entrepreneur_owns_product(UUID) TO authenticated, service_role;

CREATE POLICY "Entrepreneurs view own orders"
  ON public.customer_orders FOR SELECT TO authenticated
  USING ((select public.entrepreneur_owns_order(id)));

CREATE POLICY "Entrepreneurs view own order items"
  ON public.customer_order_items FOR SELECT TO authenticated
  USING ((select public.entrepreneur_owns_product(product_id)));