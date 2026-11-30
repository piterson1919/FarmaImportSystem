CREATE TYPE public.user_role AS ENUM ('administrator', 'cashier');

CREATE TABLE public.perfiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  email TEXT,
  cedula VARCHAR(12),
  rol public.user_role NOT NULL DEFAULT 'cashier',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX perfiles_cedula_unique ON public.perfiles (cedula) WHERE cedula IS NOT NULL;
CREATE INDEX perfiles_email_idx ON public.perfiles (email);

CREATE TABLE public.configuracion_negocio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton BOOLEAN NOT NULL DEFAULT TRUE UNIQUE CHECK (singleton),
  razon_social TEXT NOT NULL,
  rif VARCHAR(20) NOT NULL,
  direccion_fiscal TEXT NOT NULL,
  telefono VARCHAR(30),
  porcentaje_iva NUMERIC(5, 2) NOT NULL CHECK (porcentaje_iva >= 0 AND porcentaje_iva <= 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.create_profile_for_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre_completo, email, cedula)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    NULLIF(NEW.raw_user_meta_data ->> 'national_id', '')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_profile_for_new_user();

ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracion_negocio ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_active_administrator()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.perfiles
    WHERE id = auth.uid()
      AND rol = 'administrator'
      AND activo
  );
$$;

REVOKE UPDATE ON public.perfiles FROM authenticated;
GRANT UPDATE (nombre_completo, cedula) ON public.perfiles TO authenticated;

CREATE POLICY "Users can read their own profile"
  ON public.perfiles FOR SELECT TO authenticated
  USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile"
  ON public.perfiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
CREATE POLICY "Administrators can read all profiles"
  ON public.perfiles FOR SELECT TO authenticated
  USING (public.is_active_administrator());
CREATE POLICY "Administrators can update profiles"
  ON public.perfiles FOR UPDATE TO authenticated
  USING (public.is_active_administrator())
  WITH CHECK (public.is_active_administrator());

CREATE POLICY "Authenticated users can read business configuration"
  ON public.configuracion_negocio FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Administrators can manage business configuration"
  ON public.configuracion_negocio FOR ALL TO authenticated
  USING (public.is_active_administrator())
  WITH CHECK (public.is_active_administrator());
