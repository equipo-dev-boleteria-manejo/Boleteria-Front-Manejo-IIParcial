/**
 * IVentaHistorialRepository.ts - Contrato de solo lectura para el historial de ventas.
 *
 * Se mantiene separado de IVentaRepository para no obligar a los casos de uso
 * existentes a implementar un listado que solo consume la vista del oficinista.
 */

import type { VentaHistorial } from '../Entities/VentaHistorial';

export interface IVentaHistorialRepository {
  /** Lista ventas de una cooperativa, de más reciente a más antigua. */
  listarHistorial(cooperativaId?: number | null): Promise<VentaHistorial[]>;
}
