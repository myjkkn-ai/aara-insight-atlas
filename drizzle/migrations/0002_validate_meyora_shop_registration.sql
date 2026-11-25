ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_employee_count_nonnegative CHECK (employee_count >= 0) NOT VALID;
ALTER TABLE public.businesses VALIDATE CONSTRAINT businesses_employee_count_nonnegative;

CREATE OR REPLACE FUNCTION public.validate_meyora_business_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.stage = 'registered' THEN
    IF length(trim(NEW.name)) < 2 OR length(trim(NEW.category)) < 2 OR length(trim(coalesce(NEW.description, ''))) < 20
      OR NEW.logo_path IS NULL OR length(trim(coalesce(NEW.location, ''))) < 2
      OR length(trim(coalesce(NEW.address, ''))) < 8 OR length(trim(coalesce(NEW.district, ''))) < 2
      OR length(trim(coalesce(NEW.state, ''))) < 2 OR coalesce(NEW.pincode, '') !~ '^\d{6}$'
      OR coalesce(NEW.contact_email, '') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
      OR coalesce(NEW.shop_phone, '') !~ '^(\+91[ -]?)?[6-9][0-9]{9}$'
      OR length(trim(coalesce(NEW.owner_full_name, ''))) < 2
      OR coalesce(NEW.owner_email, '') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
      OR coalesce(NEW.owner_phone, '') !~ '^(\+91[ -]?)?[6-9][0-9]{9}$'
      OR length(trim(coalesce(NEW.owner_designation, ''))) < 2 THEN
      RAISE EXCEPTION 'Incomplete or invalid MEYORA shop registration details';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER businesses_validate_meyora_registration
  BEFORE INSERT OR UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.validate_meyora_business_registration();

CREATE OR REPLACE FUNCTION public.validate_meyora_employee()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF length(trim(NEW.employee_name)) < 2 OR length(trim(NEW.designation)) < 2
    OR (NEW.employee_phone IS NOT NULL AND NEW.employee_phone !~ '^(\+91[ -]?)?[6-9][0-9]{9}$')
    OR (NEW.employee_email IS NOT NULL AND NEW.employee_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') THEN
    RAISE EXCEPTION 'Invalid MEYORA employee details';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER shop_employees_validate_meyora_details
  BEFORE INSERT OR UPDATE ON public.shop_employees
  FOR EACH ROW EXECUTE FUNCTION public.validate_meyora_employee();