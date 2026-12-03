/**
 * useHistorialVentas.ts - Estado reactivo del historial de ventas del oficinista.
 *
 * Capa de presentación headless: la vista solo consume el listado, los KPIs
 * derivados y la acción de recarga. El repositorio es inyectable para pruebas.
 */

import { computed, ref } from 'vue'
import type { VentaHistorial } from '../../Domain/Entities/VentaHistorial'
import type { IVentaHistorialRepository } from '../../Domain/Repositories/IVentaHistorialRepository'
import { SupabaseVentasRepository } from '../../Infrastructure/Repositories/SupabaseVentasRepository'
import { EstadoVenta } from '../../Domain/Constants/EstadosSistema'

export function useHistorialVentas(
  repository: IVentaHistorialRepository = new SupabaseVentasRepository(),
) {
  const ventas = ref<VentaHistorial[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const totalVentas = computed(() => ventas.value.length)
  const montoTotal = computed(() =>
    Number(
      ventas.value
        .reduce((total, venta) => total + Number(venta.total ?? 0), 0)
        .toFixed(2),
    ),
  )
  const totalAprobadas = computed(
    () => ventas.value.filter((venta) => venta.estado === EstadoVenta.APROBADA_PAGO).length,
  )
  const totalPendientes = computed(
    () => ventas.value.filter((venta) => venta.estado === EstadoVenta.PENDIENTE).length,
  )
  const totalBoletos = computed(() =>
    ventas.value.reduce((total, venta) => total + venta.pasajeros.length, 0),
  )

  function mensajeError(err: unknown, respaldo: string): string {
    return err instanceof Error && err.message ? err.message : respaldo
  }

  async function cargarHistorial(cooperativaId?: number | null): Promise<VentaHistorial[]> {
    loading.value = true
    error.value = null
    try {
      const historial = await repository.listarHistorial(cooperativaId)
      ventas.value = historial
      return historial
    } catch (err: unknown) {
      error.value = mensajeError(err, 'No se pudo cargar el historial de ventas.')
      throw err
    } finally {
      loading.value = false
    }
  }

  function limpiar(): void {
    ventas.value = []
    loading.value = false
    error.value = null
  }

  return {
    ventas,
    loading,
    error,
    totalVentas,
    montoTotal,
    totalAprobadas,
    totalPendientes,
    totalBoletos,
    cargarHistorial,
    limpiar,
  }
}
