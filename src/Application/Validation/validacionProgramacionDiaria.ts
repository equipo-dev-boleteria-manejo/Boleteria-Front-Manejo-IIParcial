/**
 * validacionProgramacionDiaria.ts - Regla práctica D7: "una frecuencia por día y un bus por día".
 *
 * Anti-microgrupos: una cooperativa no debe publicar varias frecuencias casi idénticas para
 * una misma ruta en un mismo día (eso permite fraccionar la programación en microgrupos y
 * rotar buses de forma opaca). Tampoco debe asignar dos buses distintos a una misma
 * frecuencia en un mismo día. La regla se aplica por ruta (origen + destino) y por día.
 *
 * Esta validación vive en Application (no en operacionStore.ts, que queda reservado para la
 * hoja de ruta) y es pura: recibe el estado ya cargado y devuelve un mensaje o cadena vacía.
 */

export interface ProgramacionFrecuencia {
  identificador: string;
  origen: string;
  destino: string;
  diasOperacion: readonly string[];
  /** Opcional: buses asignados por día. Si no se informa, solo se valida la frecuencia. */
  busesPorDia?: Readonly<Record<string, number | null | undefined>>;
}

const normalizar = (texto: string): string =>
  (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

function mismaRuta(a: ProgramacionFrecuencia, b: ProgramacionFrecuencia): boolean {
  return normalizar(a.origen) === normalizar(b.origen) && normalizar(a.destino) === normalizar(b.destino);
}

/** Al editar, la propia frecuencia no debe contarse como conflicto. */
function esMismoRegistro(a: ProgramacionFrecuencia, b: ProgramacionFrecuencia): boolean {
  const idA = normalizar(a.identificador);
  const idB = normalizar(b.identificador);
  return Boolean(idA && idB && idA === idB);
}

function diasCompartidos(a: ProgramacionFrecuencia, b: ProgramacionFrecuencia): string[] {
  const diasB = new Set(b.diasOperacion.map(normalizar));
  return [...new Set(a.diasOperacion.map(normalizar))].filter((dia) => diasB.has(dia));
}

function busesPorDiaNormalizados(buses: ProgramacionFrecuencia['busesPorDia']): Map<string, number> {
  const resultado = new Map<string, number>();
  for (const [dia, busId] of Object.entries(buses ?? {})) {
    if (typeof busId === 'number' && Number.isInteger(busId) && busId > 0) {
      resultado.set(normalizar(dia), busId);
    }
  }
  return resultado;
}

/** Una sola frecuencia por ruta y día. */
export function validarFrecuenciaPorDia(
  existentes: readonly ProgramacionFrecuencia[],
  candidato: ProgramacionFrecuencia,
): string {
  for (const existente of existentes) {
    if (esMismoRegistro(existente, candidato)) continue;
    if (!diasCompartidos(existente, candidato).length) continue;
    if (mismaRuta(existente, candidato)) {
      return 'Ya existe una frecuencia para esta ruta en uno de los días elegidos (una frecuencia por día).';
    }
  }
  return '';
}

/** Un solo bus por frecuencia y día. Los buses se comparan por su identificador numérico. */
export function validarBusPorDia(
  existentes: readonly ProgramacionFrecuencia[],
  candidato: ProgramacionFrecuencia,
): string {
  const busesCandidato = busesPorDiaNormalizados(candidato.busesPorDia);
  if (!busesCandidato.size) return '';

  for (const existente of existentes) {
    if (esMismoRegistro(existente, candidato)) continue;
    const busesExistentes = busesPorDiaNormalizados(existente.busesPorDia);
    for (const [dia, busId] of busesCandidato) {
      if (busesExistentes.get(dia) === busId) {
        return `El bus N.º ${busId} ya está asignado el ${dia} (un bus por día).`;
      }
    }
  }
  return '';
}

/** Aplica ambas reglas; devuelve el primer conflicto encontrado. */
export function validarProgramacionDiaria(
  existentes: readonly ProgramacionFrecuencia[],
  candidato: ProgramacionFrecuencia,
): string {
  return validarFrecuenciaPorDia(existentes, candidato) || validarBusPorDia(existentes, candidato);
}
