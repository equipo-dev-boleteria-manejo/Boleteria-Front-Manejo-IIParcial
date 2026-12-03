/**
 * useComprobanteVenta.ts - Resolución de la URL del comprobante de una venta.
 *
 * Mantiene el repositorio de infraestructura fuera de las vistas y memoriza la
 * consulta para no repetirla por cada boleto de una misma venta.
 */

import type { IVentaRepository } from '../../Domain/Repositories/IVentaRepository';
import { SupabaseVentasRepository } from '../../Infrastructure/Repositories/SupabaseVentasRepository';

export function useComprobanteVenta(
  ventaRepo: IVentaRepository = new SupabaseVentasRepository(),
) {
  const urlsPorVenta = new Map<number, string | null>();

  async function obtenerUrlComprobante(ventaId: number): Promise<string | null> {
    if (urlsPorVenta.has(ventaId)) return urlsPorVenta.get(ventaId) ?? null;

    try {
      const venta = await ventaRepo.obtenerVentaPorId(ventaId);
      const url = venta?.comprobanteUrl?.trim() || null;
      urlsPorVenta.set(ventaId, url);
      return url;
    } catch {
      urlsPorVenta.set(ventaId, null);
      return null;
    }
  }

  return { obtenerUrlComprobante };
}
