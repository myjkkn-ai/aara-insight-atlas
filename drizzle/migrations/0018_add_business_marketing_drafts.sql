CREATE TABLE public.business_marketing_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  format TEXT NOT NULL CHECK (format IN ('product_description', 'instagram_caption', 'promotion', 'festival_offer', 'campaign_idea', 'hashtags', 'engagement_message')),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 6000),
  generated_with_ai BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_marketing_drafts TO authenticated;
GRANT ALL ON public.business_marketing_drafts TO service_role;
ALTER TABLE public.business_marketing_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Entrepreneurs manage own marketing drafts" ON public.business_marketing_drafts FOR ALL TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (
    owner_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_marketing_drafts.business_id AND b.owner_id = (select auth.uid()))
  );
CREATE INDEX business_marketing_drafts_owner_created_idx ON public.business_marketing_drafts(owner_id, created_at DESC);
CREATE INDEX business_marketing_drafts_product_id_idx ON public.business_marketing_drafts(product_id);
CREATE TRIGGER set_business_marketing_drafts_updated_at BEFORE UPDATE ON public.business_marketing_drafts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();