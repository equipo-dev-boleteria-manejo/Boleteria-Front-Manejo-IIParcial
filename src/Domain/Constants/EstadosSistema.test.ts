import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { EstadoBoleto, EstadoVenta, TipoPasajero } from './EstadosSistema';
import { Boleto } from '../Entities/Boleto';

const REPO_ROOT = resolve(__dirname, '../../..');

function extractCheckConstraintValues(sql: string, tableName: string, columnName: string): string[] {
  const tableRegex = new RegExp(
    `CREATE TABLE IF NOT EXISTS "${tableName}"\\s*\\(([\\s\\S]*?)\\);`,
    'm',
  );
  const tableMatch = sql.match(tableRegex);
  if (!tableMatch) {
    throw new Error(`Table "${tableName}" not found in supabase/schema.sql`);
  }

  const colRegex = new RegExp(
    `"${columnName}"[^\\n]*CHECK\\s*\\(\\s*"${columnName}"\\s+IN\\s*\\(([^)]+)\\)\\s*\\)`,
    'm',
  );
  const colMatch = tableMatch[1].match(colRegex);
  if (!colMatch) {
    throw new Error(`CHECK constraint for "${tableName}"."${columnName}" not found`);
  }

  return [...colMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

function listSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...listSourceFiles(fullPath));
    } else if (/\.(ts|vue)$/.test(entry) && !entry.includes('.test.')) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('EstadosSistema - contrato dominio vs base de datos y UI (CHG-11)', () => {
  it('define EstadoBoleto.PROCESO_VALIDACION con ortografía correcta (con tilde)', () => {
    expect(EstadoBoleto.PROCESO_VALIDACION).toBe('Proceso de validación');
  });

  it('mantiene paridad exacta 1:1 entre EstadoBoleto y CHECK constraint Boletos_Estado_check en supabase/schema.sql', () => {
    const schemaSql = readFileSync(resolve(REPO_ROOT, 'supabase/schema.sql'), 'utf-8');
    const sqlEstados = extractCheckConstraintValues(schemaSql, 'Boletos', 'Estado');
    const domainEstados = Object.values(EstadoBoleto);

    expect(new Set(domainEstados)).toEqual(new Set(sqlEstados));
  });

  it('mantiene paridad exacta 1:1 entre EstadoVenta y CHECK constraint de Ventas en supabase/schema.sql', () => {
    const schemaSql = readFileSync(resolve(REPO_ROOT, 'supabase/schema.sql'), 'utf-8');
    const sqlEstados = extractCheckConstraintValues(schemaSql, 'Ventas', 'Estado');
    const domainEstados = Object.values(EstadoVenta);

    expect(new Set(domainEstados)).toEqual(new Set(sqlEstados));
  });

  it('no deja literales legacy sin tilde ("Proceso de validacion") en código fuente ni vistas Vue', () => {
    const sourceFiles = listSourceFiles(resolve(REPO_ROOT, 'src'));
    const offenders: string[] = [];

    for (const filePath of sourceFiles) {
      const content = readFileSync(filePath, 'utf-8');
      if (content.includes('Proceso de validacion')) {
        offenders.push(filePath.replace(`${REPO_ROOT}`, '').replaceAll('\\', '/'));
      }
    }

    expect(offenders).toEqual([]);
  });

  it('no deja literales legacy sin tilde en scripts/seed-test-data.mjs', () => {
    const seedContent = readFileSync(resolve(REPO_ROOT, 'scripts/seed-test-data.mjs'), 'utf-8');
    expect(seedContent).not.toContain("'Proceso de validacion'");
  });

  it('permite modificar un Boleto en estado Proceso de validación', () => {
    const boleto = new Boleto(
      1,
      10,
      1,
      '1712345675',
      'Andrea',
      'Cliente Demo',
      12.5,
      TipoPasajero.GENERAL,
      EstadoBoleto.PROCESO_VALIDACION,
    );

    expect(boleto.estado).toBe('Proceso de validación');
    expect(boleto.puedeModificarse()).toBe(true);
  });
});
