CREATE TABLE public.clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  rif_cedula VARCHAR(15) NOT NULL UNIQUE,
  direccion TEXT,
  telefono VARCHAR(20),
  email VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT clientes_rif_cedula_format
    CHECK (rif_cedula ~ '^[VEPG]-[0-9]{6,9}(-[0-9])?$')
);

ALTER TABLE public.configuracion_negocio
  ADD COLUMN secuencia_factura INTEGER NOT NULL DEFAULT 1 CHECK (secuencia_factura > 0),
  ADD COLUMN secuencia_control INTEGER NOT NULL DEFAULT 1 CHECK (secuencia_control > 0);

CREATE TABLE public.ventas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_factura VARCHAR(20) NOT NULL UNIQUE,
  numero_control VARCHAR(20) NOT NULL UNIQUE,
  cliente_id UUID NOT NULL REFERENCES public.clientes(id),
  cliente_nombre TEXT NOT NULL,
  cliente_rif VARCHAR(15) NOT NULL,
  cliente_direccion TEXT,
  vendedor_id UUID NOT NULL REFERENCES public.perfiles(id),
  subtotal DECIMAL(12, 2) NOT NULL CHECK (subtotal >= 0),
  porcentaje_iva DECIMAL(5, 2) NOT NULL DEFAULT 16.00 CHECK (porcentaje_iva >= 0 AND porcentaje_iva <= 100),
  monto_iva DECIMAL(12, 2) NOT NULL CHECK (monto_iva >= 0),
  total DECIMAL(12, 2) NOT NULL CHECK (total >= 0),
  metodo_pago VARCHAR(30) NOT NULL CHECK (
    metodo_pago IN ('efectivo', 'transferencia', 'pago_movil', 'punto_de_venta')
  ),
  estado VARCHAR(20) NOT NULL DEFAULT 'completada'
    CHECK (estado IN ('completada', 'anulada')),
  observaciones TEXT,
  anulada_por UUID REFERENCES public.perfiles(id),
  anulada_at TIMESTAMPTZ,
  motivo_anulacion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ventas_cancellation_fields_consistent CHECK (
    (estado = 'completada' AND anulada_por IS NULL AND anulada_at IS NULL AND motivo_anulacion IS NULL)
    OR
    (estado = 'anulada' AND anulada_por IS NOT NULL AND anulada_at IS NOT NULL)
  )
);

CREATE TABLE public.detalle_ventas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venta_id UUID NOT NULL REFERENCES public.ventas(id) ON DELETE RESTRICT,
  producto_id UUID REFERENCES public.productos(id),
  nombre_producto TEXT NOT NULL,
  precio_unitario DECIMAL(12, 2) NOT NULL CHECK (precio_unitario >= 0),
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  subtotal DECIMAL(12, 2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ventas_cliente_id_idx ON public.ventas (cliente_id);
CREATE INDEX ventas_vendedor_id_idx ON public.ventas (vendedor_id);
CREATE INDEX ventas_created_at_idx ON public.ventas (created_at DESC);
CREATE INDEX detalle_ventas_venta_id_idx ON public.detalle_ventas (venta_id);

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detalle_ventas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read clients"
  ON public.clientes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create clients"
  ON public.clientes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update clients"
  ON public.clientes FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can delete clients"
  ON public.clientes FOR DELETE TO authenticated USING (true);

CREATE POLICY "Sellers can read their sales and administrators can read all"
  ON public.ventas FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.perfiles p WHERE p.id = auth.uid() AND p.activo)
    AND (vendedor_id = auth.uid() OR public.is_active_administrator())
  );
CREATE POLICY "Users can read details of visible sales"
  ON public.detalle_ventas FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ventas v
      WHERE v.id = venta_id
        AND (v.vendedor_id = auth.uid() OR public.is_active_administrator())
    )
  );

REVOKE INSERT, UPDATE, DELETE ON public.ventas, public.detalle_ventas FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.clientes, public.ventas, public.detalle_ventas TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.clientes TO authenticated;

CREATE OR REPLACE FUNCTION public.registrar_venta(
  p_cliente_id UUID,
  p_metodo_pago TEXT,
  p_items JSONB,
  p_observaciones TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cfg public.configuracion_negocio%ROWTYPE;
  v_cli public.clientes%ROWTYPE;
  v_prod public.productos%ROWTYPE;
  v_item JSONB;
  v_cant INTEGER;
  v_linea DECIMAL(12, 2);
  v_subtotal DECIMAL(12, 2) := 0;
  v_iva DECIMAL(12, 2);
  v_venta_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.perfiles WHERE id = auth.uid() AND activo
  ) THEN
    RAISE EXCEPTION 'No autenticado o cuenta inactiva';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'El carrito debe contener entre 1 y 100 productos';
  END IF;
  IF jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'El carrito debe contener entre 1 y 100 productos';
  END IF;
  IF p_metodo_pago IS NULL OR p_metodo_pago NOT IN ('efectivo', 'transferencia', 'pago_movil', 'punto_de_venta') THEN
    RAISE EXCEPTION 'El método de pago no es válido';
  END IF;
  IF p_observaciones IS NOT NULL AND length(p_observaciones) > 1000 THEN
    RAISE EXCEPTION 'Las observaciones no pueden superar 1000 caracteres';
  END IF;

  SELECT * INTO v_cfg FROM public.configuracion_negocio LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Configura los datos del negocio antes de registrar ventas';
  END IF;
  SELECT * INTO v_cli FROM public.clientes WHERE id = p_cliente_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cliente no encontrado';
  END IF;

  INSERT INTO public.ventas (
    numero_factura, numero_control, cliente_id, cliente_nombre, cliente_rif,
    cliente_direccion, vendedor_id, subtotal, porcentaje_iva, monto_iva,
    total, metodo_pago, observaciones
  ) VALUES (
    'FAC-' || lpad(v_cfg.secuencia_factura::TEXT, greatest(6, length(v_cfg.secuencia_factura::TEXT)), '0'),
    '00-' || lpad(v_cfg.secuencia_control::TEXT, greatest(6, length(v_cfg.secuencia_control::TEXT)), '0'),
    v_cli.id, v_cli.nombre, v_cli.rif_cedula, v_cli.direccion, auth.uid(),
    0, v_cfg.porcentaje_iva, 0, 0, p_metodo_pago, NULLIF(trim(p_observaciones), '')
  ) RETURNING id INTO v_venta_id;

  FOR v_item IN SELECT value FROM pg_catalog.jsonb_array_elements(p_items)
  LOOP
    IF jsonb_typeof(v_item) <> 'object'
       OR COALESCE(v_item->>'cantidad', '') !~ '^[0-9]+$'
       OR COALESCE(v_item->>'producto_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      RAISE EXCEPTION 'Un producto del carrito no es válido';
    END IF;
    v_cant := (v_item->>'cantidad')::INTEGER;
    IF v_cant <= 0 THEN
      RAISE EXCEPTION 'La cantidad debe ser mayor que cero';
    END IF;

    SELECT * INTO v_prod FROM public.productos
    WHERE id = (v_item->>'producto_id')::UUID AND activo
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no disponible';
    END IF;
    IF v_prod.stock < v_cant THEN
      RAISE EXCEPTION 'Stock insuficiente para %', v_prod.nombre;
    END IF;

    v_linea := round(v_prod.precio_unitario * v_cant, 2);
    UPDATE public.productos SET stock = stock - v_cant, updated_at = now() WHERE id = v_prod.id;
    INSERT INTO public.detalle_ventas (
      venta_id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal
    ) VALUES (
      v_venta_id, v_prod.id, v_prod.nombre, v_prod.precio_unitario, v_cant, v_linea
    );
    v_subtotal := v_subtotal + v_linea;
  END LOOP;

  v_iva := round(v_subtotal * v_cfg.porcentaje_iva / 100, 2);
  UPDATE public.ventas
  SET subtotal = v_subtotal, monto_iva = v_iva, total = v_subtotal + v_iva
  WHERE id = v_venta_id;
  UPDATE public.configuracion_negocio
  SET secuencia_factura = secuencia_factura + 1,
      secuencia_control = secuencia_control + 1,
      updated_at = now()
  WHERE id = v_cfg.id;

  RETURN v_venta_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.anular_venta(
  p_venta_id UUID,
  p_motivo TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_venta public.ventas%ROWTYPE;
  v_detalle public.detalle_ventas%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.perfiles WHERE id = auth.uid() AND activo
  ) THEN
    RAISE EXCEPTION 'No autenticado o cuenta inactiva';
  END IF;
  IF p_motivo IS NOT NULL AND length(p_motivo) > 500 THEN
    RAISE EXCEPTION 'El motivo no puede superar 500 caracteres';
  END IF;

  SELECT * INTO v_venta FROM public.ventas WHERE id = p_venta_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venta no encontrada';
  END IF;
  IF v_venta.vendedor_id <> auth.uid() AND NOT public.is_active_administrator() THEN
    RAISE EXCEPTION 'No tienes permiso para anular esta venta';
  END IF;
  IF v_venta.estado <> 'completada' THEN
    RAISE EXCEPTION 'La venta ya fue anulada';
  END IF;

  FOR v_detalle IN SELECT * FROM public.detalle_ventas WHERE venta_id = v_venta.id
  LOOP
    IF v_detalle.producto_id IS NOT NULL THEN
      UPDATE public.productos
      SET stock = stock + v_detalle.cantidad, updated_at = now()
      WHERE id = v_detalle.producto_id;
    END IF;
  END LOOP;

  UPDATE public.ventas
  SET estado = 'anulada',
      anulada_por = auth.uid(),
      anulada_at = now(),
      motivo_anulacion = NULLIF(trim(p_motivo), '')
  WHERE id = v_venta.id;
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_venta(UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.anular_venta(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_venta(UUID, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.anular_venta(UUID, TEXT) TO authenticated;
