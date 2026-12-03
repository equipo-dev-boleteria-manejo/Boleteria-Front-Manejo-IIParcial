-- Migración: publicidades/frecuencias destacadas por cooperativa
-- Fecha: 2026-11-28
-- Alcance: cupo/pago registrado (sin pasarela). Superadmin fija cupos;
-- admin de cooperativa destaca frecuencias propias hasta agotar cupo.

BEGIN;

-- 1) Límite de publicidades contratadas por cooperativa
ALTER TABLE public."Cooperativas"
  ADD COLUMN IF NOT EXISTS "LimitePublicidades" INTEGER NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'Cooperativas_LimitePublicidades_check'
      AND conrelid = 'public."Cooperativas"'::regclass
  ) THEN
    ALTER TABLE public."Cooperativas"
      ADD CONSTRAINT "Cooperativas_LimitePublicidades_check"
      CHECK ("LimitePublicidades" >= 0);
  END IF;
END $$;

-- 2) Frecuencias destacadas (publicidad recurrente, sin fecha inicio/fin)
CREATE TABLE IF NOT EXISTS public."PublicidadesFrecuencias" (
  "Id" SERIAL PRIMARY KEY,
  "CooperativaId" INT NOT NULL REFERENCES public."Cooperativas"("Id") ON DELETE CASCADE,
  "FrecuenciaId" INT NOT NULL REFERENCES public."Frecuencias"("Id") ON DELETE CASCADE,
  "Estado" BOOLEAN NOT NULL DEFAULT TRUE,
  "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "Uq_Publicidad_Coop_Frecuencia" UNIQUE ("CooperativaId", "FrecuenciaId")
);

CREATE INDEX IF NOT EXISTS idx_publicidades_frecuencias_coop
  ON public."PublicidadesFrecuencias" ("CooperativaId");
CREATE INDEX IF NOT EXISTS idx_publicidades_frecuencias_frecuencia
  ON public."PublicidadesFrecuencias" ("FrecuenciaId");
CREATE INDEX IF NOT EXISTS idx_publicidades_frecuencias_estado
  ON public."PublicidadesFrecuencias" ("Estado");

ALTER TABLE public."PublicidadesFrecuencias" ENABLE ROW LEVEL SECURITY;

-- Lectura pública: la portada muestra destacadas sin sesión.
DROP POLICY IF EXISTS "publicidades_select_public" ON public."PublicidadesFrecuencias";
CREATE POLICY "publicidades_select_public"
  ON public."PublicidadesFrecuencias" FOR SELECT
  USING (true);

-- Escritura: superadmin o admin de la cooperativa dueña.
DROP POLICY IF EXISTS "publicidades_insert_admin" ON public."PublicidadesFrecuencias";
CREATE POLICY "publicidades_insert_admin"
  ON public."PublicidadesFrecuencias" FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."Usuarios" u
      WHERE u."Id" = auth.uid()
        AND (
          u."Rol" = 'superadmin'
          OR (u."Rol" = 'admin' AND u."CooperativaId" = "PublicidadesFrecuencias"."CooperativaId")
        )
    )
  );

DROP POLICY IF EXISTS "publicidades_update_admin" ON public."PublicidadesFrecuencias";
CREATE POLICY "publicidades_update_admin"
  ON public."PublicidadesFrecuencias" FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."Usuarios" u
      WHERE u."Id" = auth.uid()
        AND (
          u."Rol" = 'superadmin'
          OR (u."Rol" = 'admin' AND u."CooperativaId" = "PublicidadesFrecuencias"."CooperativaId")
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."Usuarios" u
      WHERE u."Id" = auth.uid()
        AND (
          u."Rol" = 'superadmin'
          OR (u."Rol" = 'admin' AND u."CooperativaId" = "PublicidadesFrecuencias"."CooperativaId")
        )
    )
  );

DROP POLICY IF EXISTS "publicidades_delete_admin" ON public."PublicidadesFrecuencias";
CREATE POLICY "publicidades_delete_admin"
  ON public."PublicidadesFrecuencias" FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."Usuarios" u
      WHERE u."Id" = auth.uid()
        AND (
          u."Rol" = 'superadmin'
          OR (u."Rol" = 'admin' AND u."CooperativaId" = "PublicidadesFrecuencias"."CooperativaId")
        )
    )
  );

COMMIT;
