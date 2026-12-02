-- Migración: persistencia real para módulos que usaban localStorage
-- Fecha: 2026-11-25
-- Módulos: Notificaciones, PerfilCliente, CatalogosGlobales, PlantillasAsientos, HojaRutaAutomatizada

BEGIN;

-- =====================================================
-- 1) NOTIFICACIONES POR USUARIO
-- =====================================================
CREATE TABLE IF NOT EXISTS public."Notificaciones" (
  "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "UsuarioId" UUID NOT NULL REFERENCES public."Usuarios"("Id") ON DELETE CASCADE,
  "Titulo" VARCHAR(180) NOT NULL,
  "Mensaje" TEXT NOT NULL,
  "Tipo" VARCHAR(30) NOT NULL DEFAULT 'sistema'
    CHECK ("Tipo" IN ('compra', 'pago', 'perfil', 'sistema', 'recordatorio')),
  "Leida" BOOLEAN NOT NULL DEFAULT FALSE,
  "Ruta" VARCHAR(255),
  "Fecha" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario_fecha
  ON public."Notificaciones" ("UsuarioId", "Fecha" DESC);
CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario_leida
  ON public."Notificaciones" ("UsuarioId", "Leida");

ALTER TABLE public."Notificaciones" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notificaciones_select_own" ON public."Notificaciones";
CREATE POLICY "notificaciones_select_own"
  ON public."Notificaciones" FOR SELECT
  USING (auth.uid() = "UsuarioId");

DROP POLICY IF EXISTS "notificaciones_insert_own" ON public."Notificaciones";
CREATE POLICY "notificaciones_insert_own"
  ON public."Notificaciones" FOR INSERT
  WITH CHECK (auth.uid() = "UsuarioId");

DROP POLICY IF EXISTS "notificaciones_update_own" ON public."Notificaciones";
CREATE POLICY "notificaciones_update_own"
  ON public."Notificaciones" FOR UPDATE
  USING (auth.uid() = "UsuarioId")
  WITH CHECK (auth.uid() = "UsuarioId");

DROP POLICY IF EXISTS "notificaciones_delete_own" ON public."Notificaciones";
CREATE POLICY "notificaciones_delete_own"
  ON public."Notificaciones" FOR DELETE
  USING (auth.uid() = "UsuarioId");

-- =====================================================
-- 2) PERFIL CLIENTE / USUARIO (campos editables)
-- =====================================================
ALTER TABLE public."Usuarios"
  ADD COLUMN IF NOT EXISTS "Telefono" VARCHAR(20),
  ADD COLUMN IF NOT EXISTS "FotoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "UpdatedAt" TIMESTAMPTZ DEFAULT NOW();

-- Restringir actualización de perfil: el usuario solo puede editar sus campos de perfil,
-- no rol, cooperativa, cédula ni estado. Se aplica con política RLS y trigger de protección.

CREATE OR REPLACE FUNCTION public.proteger_campos_sensibles_usuario()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  jwt_role text;
BEGIN
  jwt_role := COALESCE(current_setting('request.jwt.claim.role', true), '');

  -- Permitir cambios desde service_role (migraciones/backend administrativo)
  IF jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Usuarios autenticados no pueden escalar privilegios ni cambiar identidad sensible
  IF NEW."Rol" IS DISTINCT FROM OLD."Rol"
     OR NEW."CooperativaId" IS DISTINCT FROM OLD."CooperativaId"
     OR NEW."Cedula" IS DISTINCT FROM OLD."Cedula"
     OR NEW."Email" IS DISTINCT FROM OLD."Email"
     OR NEW."Activo" IS DISTINCT FROM OLD."Activo" THEN
    RAISE EXCEPTION 'No autorizado para modificar campos sensibles del usuario';
  END IF;

  NEW."UpdatedAt" := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_proteger_campos_sensibles_usuario ON public."Usuarios";
CREATE TRIGGER trg_proteger_campos_sensibles_usuario
  BEFORE UPDATE ON public."Usuarios"
  FOR EACH ROW
  EXECUTE FUNCTION public.proteger_campos_sensibles_usuario();

ALTER TABLE public."Usuarios" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "usuarios_select_own" ON public."Usuarios";
CREATE POLICY "usuarios_select_own"
  ON public."Usuarios" FOR SELECT
  USING (auth.uid() = "Id");

DROP POLICY IF EXISTS "usuarios_update_own_profile" ON public."Usuarios";
CREATE POLICY "usuarios_update_own_profile"
  ON public."Usuarios" FOR UPDATE
  USING (auth.uid() = "Id")
  WITH CHECK (auth.uid() = "Id");

-- =====================================================
-- 3) CATALOGOS GLOBALES (configuración por clave)
-- =====================================================
CREATE TABLE IF NOT EXISTS public."CatalogosGlobales" (
  "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "Clave" VARCHAR(120) NOT NULL UNIQUE,
  "Valor" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "Descripcion" TEXT,
  "UpdatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "UpdatedBy" UUID REFERENCES public."Usuarios"("Id") ON DELETE SET NULL
);

ALTER TABLE public."CatalogosGlobales" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "catalogos_select_authenticated" ON public."CatalogosGlobales";
CREATE POLICY "catalogos_select_authenticated"
  ON public."CatalogosGlobales" FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "catalogos_write_admin" ON public."CatalogosGlobales";
CREATE POLICY "catalogos_write_admin"
  ON public."CatalogosGlobales" FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."Usuarios" u
      WHERE u."Id" = auth.uid() AND u."Rol" IN ('admin', 'superadmin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."Usuarios" u
      WHERE u."Id" = auth.uid() AND u."Rol" IN ('admin', 'superadmin')
    )
  );

-- Secciones 4 y 5 (PlantillasAsientos y HojasRutaAutomatizadas) se omiten: ya las crea schema.sql con la estructura que usa la app.

COMMIT;
