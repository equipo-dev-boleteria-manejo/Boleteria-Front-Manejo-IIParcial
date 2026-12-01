-- Migration: Align Boletos_Estado_check with EstadoBoleto.PROCESO_VALIDACION ('Proceso de validación')
-- Refs: CHG-11, CR-2026-0001
-- Idempotent: safe to re-run without losing existing ticket data.

BEGIN;

ALTER TABLE "Boletos" DROP CONSTRAINT IF EXISTS "Boletos_Estado_check";

UPDATE "Boletos"
SET "Estado" = 'Proceso de validación'
WHERE "Estado" = 'Proceso de validacion';

ALTER TABLE "Boletos" ADD CONSTRAINT "Boletos_Estado_check"
  CHECK ("Estado" IN (
    'Reservado',
    'Proceso de validación',
    'Aprobado',
    'Emitido',
    'Cancelado',
    'Abordado',
    'NoAbordo'
  ));

COMMIT;
