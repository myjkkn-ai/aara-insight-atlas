CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.account_type AS ENUM ('entrepreneur', 'customer');
CREATE TYPE public.campaign_status AS ENUM ('draft', 'published', 'closed');
CREATE TYPE public.question_type AS ENUM ('single_choice', 'multiple_choice', 'rating', 'price_range', 'short_text', 'long_text', 'image_preference');

CREATE TABLE public.profiles (id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, account_type public.account_type, full_name TEXT, preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')), interests TEXT[] NOT NULL DEFAULT '{}', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own profile" ON public.profiles FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TABLE public.user_roles (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL DEFAULT 'user', UNIQUE (user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.profiles (id, full_name) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')); INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user'); RETURN NEW; END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.businesses (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), owner_id UUID NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL, description TEXT, stage TEXT, target_audience TEXT, location TEXT, contact_email TEXT, logo_path TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses TO authenticated;
GRANT ALL ON public.businesses TO service_role;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage businesses" ON public.businesses FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE TRIGGER businesses_updated_at BEFORE UPDATE ON public.businesses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.products (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE, owner_id UUID NOT NULL, name TEXT NOT NULL, description TEXT, category TEXT NOT NULL, features TEXT[] NOT NULL DEFAULT '{}', materials TEXT, target_customer TEXT, expected_price NUMERIC(12,2), development_stage TEXT, research_objective TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage products" ON public.products FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.product_images (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE, owner_id UUID NOT NULL, storage_path TEXT NOT NULL, alt_text TEXT, sort_order INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage product images" ON public.product_images FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE TABLE public.product_versions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE, owner_id UUID NOT NULL, version_label TEXT NOT NULL, change_notes TEXT NOT NULL, decision_label TEXT CHECK (decision_label IN ('Proceed to further testing', 'Improve the product', 'Conduct additional research')), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_versions TO authenticated;
GRANT ALL ON public.product_versions TO service_role;
ALTER TABLE public.product_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage product versions" ON public.product_versions FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE TABLE public.campaigns (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE, owner_id UUID NOT NULL, title TEXT NOT NULL, introduction TEXT, objectives TEXT[] NOT NULL DEFAULT '{}', target_group TEXT, closing_date DATE, status public.campaign_status NOT NULL DEFAULT 'draft', share_code TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(9), 'hex'), created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage campaigns" ON public.campaigns FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Customers browse published campaigns" ON public.campaigns FOR SELECT TO authenticated USING (status = 'published' AND (closing_date IS NULL OR closing_date >= CURRENT_DATE));
CREATE TRIGGER campaigns_updated_at BEFORE UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.research_questions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE, owner_id UUID NOT NULL, prompt TEXT NOT NULL, type public.question_type NOT NULL, is_required BOOLEAN NOT NULL DEFAULT true, sort_order INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_questions TO authenticated;
GRANT ALL ON public.research_questions TO service_role;
ALTER TABLE public.research_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage questions" ON public.research_questions FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Participants read published questions" ON public.research_questions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.status = 'published' AND (c.closing_date IS NULL OR c.closing_date >= CURRENT_DATE)));

CREATE TABLE public.research_options (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), question_id UUID NOT NULL REFERENCES public.research_questions(id) ON DELETE CASCADE, owner_id UUID NOT NULL, label TEXT NOT NULL, value TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_options TO authenticated;
GRANT ALL ON public.research_options TO service_role;
ALTER TABLE public.research_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage options" ON public.research_options FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Participants read published options" ON public.research_options FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.research_questions q JOIN public.campaigns c ON c.id = q.campaign_id WHERE q.id = question_id AND c.status = 'published' AND (c.closing_date IS NULL OR c.closing_date >= CURRENT_DATE)));

CREATE TABLE public.campaign_responses (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE, participant_id UUID NOT NULL, source TEXT NOT NULL DEFAULT 'discovery', submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (campaign_id, participant_id));
GRANT SELECT, INSERT ON public.campaign_responses TO authenticated;
GRANT ALL ON public.campaign_responses TO service_role;
ALTER TABLE public.campaign_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read own responses" ON public.campaign_responses FOR SELECT TO authenticated USING (participant_id = auth.uid());
CREATE POLICY "Owners read campaign responses" ON public.campaign_responses FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.owner_id = auth.uid()));
CREATE POLICY "Participants submit to published campaigns" ON public.campaign_responses FOR INSERT TO authenticated WITH CHECK (participant_id = auth.uid() AND EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.status = 'published' AND (c.closing_date IS NULL OR c.closing_date >= CURRENT_DATE)));

CREATE TABLE public.response_answers (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), response_id UUID NOT NULL REFERENCES public.campaign_responses(id) ON DELETE CASCADE, question_id UUID NOT NULL REFERENCES public.research_questions(id) ON DELETE CASCADE, answer_text TEXT, answer_values TEXT[] NOT NULL DEFAULT '{}', rating NUMERIC(5,2), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.response_answers TO authenticated;
GRANT ALL ON public.response_answers TO service_role;
ALTER TABLE public.response_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants manage own answers" ON public.response_answers FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.campaign_responses r WHERE r.id = response_id AND r.participant_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.campaign_responses r WHERE r.id = response_id AND r.participant_id = auth.uid()));
CREATE POLICY "Owners read campaign answers" ON public.response_answers FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.campaign_responses r JOIN public.campaigns c ON c.id = r.campaign_id WHERE r.id = response_id AND c.owner_id = auth.uid()));

CREATE TABLE public.research_reports (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id UUID NOT NULL UNIQUE REFERENCES public.campaigns(id) ON DELETE CASCADE, owner_id UUID NOT NULL, summary TEXT, findings JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_reports TO authenticated;
GRANT ALL ON public.research_reports TO service_role;
ALTER TABLE public.research_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage reports" ON public.research_reports FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE TRIGGER reports_updated_at BEFORE UPDATE ON public.research_reports FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX campaigns_owner_idx ON public.campaigns(owner_id);
CREATE INDEX campaigns_status_idx ON public.campaigns(status);
CREATE INDEX responses_campaign_idx ON public.campaign_responses(campaign_id);
CREATE INDEX answers_response_idx ON public.response_answers(response_id);

CREATE POLICY "Entrepreneurs upload own product files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Entrepreneurs update own product files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND owner_id::text = auth.uid()::text) WITH CHECK (bucket_id = 'product-images' AND owner_id::text = auth.uid()::text);
CREATE POLICY "Entrepreneurs delete own product files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND owner_id::text = auth.uid()::text);
CREATE POLICY "Owners view own product files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'product-images' AND owner_id::text = auth.uid()::text);