DROP POLICY "Entrepreneurs manage own products" ON public.products;
CREATE POLICY "Entrepreneurs manage own products" ON public.products
  FOR ALL TO authenticated
  USING (
    owner_id = auth.uid()
    AND public.has_role(auth.uid(), 'entrepreneur')
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.owner_id = auth.uid())
  )
  WITH CHECK (
    owner_id = auth.uid()
    AND public.has_role(auth.uid(), 'entrepreneur')
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.owner_id = auth.uid())
  );

DROP POLICY "Entrepreneurs manage own product images" ON public.product_images;
CREATE POLICY "Entrepreneurs manage own product images" ON public.product_images
  FOR ALL TO authenticated
  USING (
    owner_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.owner_id = auth.uid())
  )
  WITH CHECK (
    owner_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.owner_id = auth.uid())
  );

DROP POLICY "Entrepreneurs manage own product variations" ON public.product_variants;
CREATE POLICY "Entrepreneurs manage own product variations" ON public.product_variants
  FOR ALL TO authenticated
  USING (
    owner_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.owner_id = auth.uid())
  )
  WITH CHECK (
    owner_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.owner_id = auth.uid())
  );