CREATE TABLE public.categorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.productos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  precio_unitario DECIMAL(12, 2) NOT NULL CHECK (precio_unitario > 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  categoria_id UUID REFERENCES public.categorias(id) ON DELETE SET NULL,
  imagen_url TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX productos_categoria_id_idx ON public.productos (categoria_id);
CREATE INDEX productos_activo_idx ON public.productos (activo);

CREATE OR REPLACE FUNCTION public.set_product_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER productos_set_updated_at
  BEFORE UPDATE ON public.productos
  FOR EACH ROW EXECUTE FUNCTION public.set_product_updated_at();

ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Administrators can manage categories"
  ON public.categorias FOR ALL TO authenticated
  USING (public.is_active_administrator())
  WITH CHECK (public.is_active_administrator());

CREATE POLICY "Administrators can manage products"
  ON public.productos FOR ALL TO authenticated
  USING (public.is_active_administrator())
  WITH CHECK (public.is_active_administrator());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'imagenes',
  'imagenes',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Anyone can read product images"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'imagenes');
CREATE POLICY "Administrators can upload product images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'imagenes' AND public.is_active_administrator());
CREATE POLICY "Administrators can update product images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'imagenes' AND public.is_active_administrator())
  WITH CHECK (bucket_id = 'imagenes' AND public.is_active_administrator());
CREATE POLICY "Administrators can delete product images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'imagenes' AND public.is_active_administrator());
