/**
 * ObtenerAsientosLibresPorRuta.ts - Disponibilidad real para la búsqueda pública.
 *
 * Consulta los asientos ocupados de cada salida para que el cliente solo vea
 * buses con la capacidad EXACTA pedida en UN MISMO viaje. No crea ni modifica
 * asientos: eso se hace recién cuando el cliente abre el mapa de una ruta.
 */

import type { IBoletosRepository } from '../../Domain/Repositories/IBoletosRepository';
import { SupabaseBoletosRepository } from '../../Infrastructure/Repositories/SupabaseBoletosRepository';

export interface OpcionesDisponibilidadExacta {
  /** Cantidad de pasajeros solicitada. Solo se aplica con `capacidadPorRuta`. */
  requeridos?: number;
  /** Total de asientos por ruta, para calcular los libres. */
  capacidadPorRuta?: Readonly<Record<number, number>>;
}

/** Regla D5: ni un asiento menos ni "al menos": tiene que coincidir exacto. */
export function coincideDisponibilidadExacta(
  libres: number,
  requeridos: number,
): boolean {
  return libres === Math.max(1, requeridos);
}

export class ObtenerAsientosLibresPorRuta {
  constructor(
    private boletosRepo: IBoletosRepository = new SupabaseBoletosRepository(),
  ) {}

  /**
   * Devuelve la cantidad de asientos ocupados por ruta (no la capacidad del bus).
   * Si se entregan `requeridos` y `capacidadPorRuta`, omite las rutas cuya
   * cantidad de asientos libres no sea exactamente la pedida.
   */
  async ejecutar(
    rutaIds: readonly (number | undefined)[],
    opciones: OpcionesDisponibilidadExacta = {},
  ): Promise<Record<number, number>> {
    const ids = Array.from(
      new Set(rutaIds.filter((id): id is number => typeof id === 'number' && id > 0)),
    );
    if (!ids.length) return {};

    const { requeridos, capacidadPorRuta } = opciones;
    const filtrarPorExactitud =
      capacidadPorRuta !== undefined && requeridos !== undefined;

    const pares = await Promise.all(
      ids.map(async (id) => {
        const ocupados = await this.boletosRepo.obtenerAsientosOcupadosPorRuta(id);
        if (filtrarPorExactitud) {
          const libres = Math.max(
            0,
            Number(capacidadPorRuta![id] ?? 0) - ocupados.length,
          );
          if (!coincideDisponibilidadExacta(libres, requeridos!)) return null;
        }
        return [id, ocupados.length] as const;
      }),
    );

    return Object.fromEntries(pares.filter((par): par is readonly [number, number] => par !== null));
  }
}
