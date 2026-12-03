-- ==============================================================================
-- POLÍTICAS RLS - SISTEMA DE BOLETERÍA INTERPROVINCIAL
-- ==============================================================================
-- Ejecutar DESPUÉS de schema.sql en el SQL Editor de Supabase.
--
-- Con RLS activo y sin políticas SELECT, las consultas con la anon key devuelven
-- 0 filas y el login falla con:
--   [UsuarioException] No se pudo cargar el perfil de usuario asociado a la cuenta
--
-- Este script es idempotente y reemplaza TODAS las políticas anteriores de las
-- tablas listadas, no solo las que usan el prefijo "app_". Esto es importante
-- porque una política antigua y restrictiva sobre "Buses" puede hacer fallar el
-- INSERT con:
--   new row violates row-level security policy for table "Buses"
--
-- NOTA: está pensado para el entorno académico/desarrollo. El control de roles
-- (admin, superadmin, encargado, ayudante, oficinista, chofer, cliente) se hace
-- en la capa de aplicación; en producción conviene endurecer por rol y
-- CooperativaId.
-- ==============================================================================

DO $$
DECLARE
  tabla text;
  politica record;
  tablas text[] := ARRAY[
    'Usuarios', 'Cooperativas', 'Buses', 'SeatTypes', 'Asientos',
    'Frecuencias', 'ParadasIntermedias', 'HojasRuta', 'Rutas', 'Ventas',
    'Boletos', 'ValidacionesBoleto', 'Cambios', 'Auditoria', 'MarcasChasis',
    'MarcasCarroceria', 'Provincias', 'Cantones', 'GruposBuses',
    'PlantillasAsientos', 'HojasRutaAutomatizadas', 'CeldasHojaRuta'
  ];
BEGIN
  FOREACH tabla IN ARRAY tablas LOOP
    CONTINUE WHEN to_regclass(format('public.%I', tabla)) IS NULL;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tabla);

    -- Se eliminan TODAS las políticas: también las RESTRICTIVE y las creadas a
    -- mano en intentos anteriores que no siguen la convención "app_".
    FOR politica IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = tabla
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', politica.policyname, tabla);
    END LOOP;
  END LOOP;

  -- Lo mismo para Storage: una política vieja sobre storage.objects puede
  -- impedir subir comprobantes incluso con la política "app_" nueva.
  IF to_regclass('storage.objects') IS NOT NULL THEN
    FOR politica IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'storage' AND tablename = 'objects'
    LOOP
      EXECUTE format('DROP POLICY %I ON storage.objects', politica.policyname);
    END LOOP;
  END IF;
END
$$;

-- RLS no reemplaza los privilegios de tabla: sin estos GRANT, aunque la
-- política diga USING (true), el rol authenticated no puede insertar ni
-- actualizar. Los DEFAULT PRIVILEGES cubren tablas creadas después.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO anon;

-- Registro público (SignUp): el cliente aislado inserta el perfil con la anon key.
GRANT INSERT ON public."Usuarios" TO anon;

-- ------------------------------------------------------------------------------
-- 1. Usuarios autenticados: acceso completo a las tablas de negocio.
--    Se crean políticas separadas por operación para que SELECT, INSERT, UPDATE
--    y DELETE queden explícitos. auth.uid() garantiza que la sesión fue emitida
--    por Supabase Auth; las políticas "TO authenticated" no aplican a anon.
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  tabla text;
BEGIN
  FOREACH tabla IN ARRAY ARRAY[
    'Usuarios', 'Cooperativas', 'Buses', 'SeatTypes', 'Asientos',
    'Frecuencias', 'ParadasIntermedias', 'HojasRuta', 'Rutas', 'Ventas',
    'Boletos', 'ValidacionesBoleto', 'Cambios', 'Auditoria', 'MarcasChasis',
    'MarcasCarroceria', 'Provincias', 'Cantones', 'GruposBuses',
    'PlantillasAsientos', 'HojasRutaAutomatizadas', 'CeldasHojaRuta'
  ] LOOP
    CONTINUE WHEN to_regclass(format('public.%I', tabla)) IS NULL;

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (true)',
      'app_select_' || tabla,
      tabla
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (true)',
      'app_insert_' || tabla,
      tabla
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true)',
      'app_update_' || tabla,
      tabla
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (true)',
      'app_delete_' || tabla,
      tabla
    );
  END LOOP;
END
$$;

-- ------------------------------------------------------------------------------
-- 2. Registro: SupabaseAuthRepository.registrarse() inserta el perfil con la
--    anon key (el cliente aislado no persiste la sesión). Sin esta política el
--    registro falla con "new row violates row-level security policy".
-- ------------------------------------------------------------------------------
CREATE POLICY "app_signup_insert" ON public."Usuarios" FOR INSERT TO anon WITH CHECK (true);

-- ------------------------------------------------------------------------------
-- 3. Búsqueda pública de rutas (meta.public: true en el router): el visitante
--    no tiene sesión y necesita leer catálogos y disponibilidad. "Boletos" se
--    incluye solo para calcular asientos ocupados; en producción sustituir por
--    una RPC/vista que exponga únicamente (RutaId, AsientoId, Estado).
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  tabla text;
BEGIN
  FOREACH tabla IN ARRAY ARRAY[
    'Cooperativas', 'Buses', 'SeatTypes', 'Asientos', 'Frecuencias',
    'ParadasIntermedias', 'Rutas', 'Boletos', 'Provincias', 'Cantones',
    'MarcasChasis', 'MarcasCarroceria', 'GruposBuses', 'PlantillasAsientos',
    'HojasRutaAutomatizadas', 'CeldasHojaRuta'
  ] LOOP
    CONTINUE WHEN to_regclass(format('public.%I', tabla)) IS NULL;

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO anon USING (true)',
      'app_public_read_' || tabla,
      tabla
    );
  END LOOP;
END
$$;

-- ------------------------------------------------------------------------------
-- 4. Storage: comprobantes de pago subidos por usuarios autenticados.
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('comprobantes', 'comprobantes', true)
ON CONFLICT (id) DO NOTHING;

GRANT USAGE ON SCHEMA storage TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
GRANT SELECT ON storage.objects TO anon;

CREATE POLICY "app_comprobantes_read"   ON storage.objects FOR SELECT   TO anon, authenticated USING (bucket_id = 'comprobantes');
CREATE POLICY "app_comprobantes_insert" ON storage.objects FOR INSERT   TO authenticated WITH CHECK (bucket_id = 'comprobantes');
CREATE POLICY "app_comprobantes_update" ON storage.objects FOR UPDATE   TO authenticated USING (bucket_id = 'comprobantes') WITH CHECK (bucket_id = 'comprobantes');
CREATE POLICY "app_comprobantes_delete" ON storage.objects FOR DELETE   TO authenticated USING (bucket_id = 'comprobantes');
