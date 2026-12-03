/**
 * usePasajerosTurno.ts - Lista de pasajeros por turno del chofer.
 *
 * Cruza las rutas operativas con los boletos y ventas de Supabase para mostrar
 * quién viaja en cada frecuencia/fecha/bus de la hoja de ruta asignada.
 */

import { computed, ref } from 'vue'
import type { Boleto } from '../../Domain/Entities/Boleto'
import type { Venta } from '../../Domain/Entities/Venta'
import type { IBoletosRepository } from '../../Domain/Repositories/IBoletosRepository'
import type { IVentaRepository } from '../../Domain/Repositories/IVentaRepository'
import { SupabaseBoletosRepository } from '../../Infrastructure/Repositories/SupabaseBoletosRepository'
import { SupabaseVentasRepository } from '../../Infrastructure/Repositories/SupabaseVentasRepository'
import { useRutas } from './useRutas'

export interface TurnoParaPasajeros {
  celda: {
    frecuenciaId: number
    fecha: string
    busId: number | null
  }
}

export interface PasajeroTurno {
  nombre: string
  cedula: string
  asiento: number
  tipo: string
  estadoPago: string
  estadoBoleto: string
}

export function claveTurno(turno: TurnoParaPasajeros): string {
  return `${turno.celda.frecuenciaId}-${turno.celda.fecha}-${turno.celda.busId ?? 0}`
}

export function usePasajerosTurno(
  boletosRepo: IBoletosRepository = new SupabaseBoletosRepository(),
  ventasRepo: IVentaRepository = new SupabaseVentasRepository(),
) {
  const { rutas, cargarRutas } = useRutas()

  const cargando = ref(false)
  const error = ref<string | null>(null)
  const porClave = ref<Record<string, PasajeroTurno[]>>({})

  const rutasPorId = computed(() => {
    const mapa = new Map<number, number>()
    rutas.value.forEach((ruta) => {
      if (ruta.id !== undefined) mapa.set(ruta.id, ruta.id)
    })
    return mapa
  })

  function rutaDeTurno(turno: TurnoParaPasajeros): number | undefined {
    return rutas.value.find(
      (ruta) =>
        ruta.frecuenciaId === turno.celda.frecuenciaId &&
        ruta.fecha === turno.celda.fecha &&
        ruta.busId === turno.celda.busId,
    )?.id
  }

  function estadoPago(boleto: Boleto, ventasPorId: Map<number, Venta>): string {
    const venta = ventasPorId.get(boleto.ventaId)
    if (!venta) return boleto.estado ?? 'Sin registro de pago'
    if (venta.estado === 'AprobadaPago') return 'Pagado'
    if (venta.estado === 'Cancelada') return 'Cancelado'
    return 'Pendiente de pago'
  }

  function mapearPasajeros(
    boletos: Boleto[],
    ventasPorId: Map<number, Venta>,
  ): PasajeroTurno[] {
    return boletos
      .map((boleto) => ({
        nombre: `${boleto.nombresPasajero ?? ''} ${boleto.apellidosPasajero ?? ''}`.trim(),
        cedula: boleto.cedulaPasajero ?? '',
        asiento: boleto.asientoId,
        tipo: boleto.tipoPasajero ?? 'General',
        estadoPago: estadoPago(boleto, ventasPorId),
        estadoBoleto: boleto.estado ?? '—',
      }))
      .sort((a, b) => a.asiento - b.asiento)
  }

  async function cargarPasajeros(turnos: TurnoParaPasajeros[]): Promise<void> {
    if (!turnos.length) {
      porClave.value = {}
      return
    }

    cargando.value = true
    error.value = null

    try {
      if (!rutas.value.length) await cargarRutas()

      const resultado: Record<string, PasajeroTurno[]> = {}
      const rutasUnicas = new Map<string, { clave: string; rutaId: number }>()

      turnos.forEach((turno) => {
        const rutaId = rutaDeTurno(turno)
        if (!rutaId || !rutasPorId.value.has(rutaId)) return
        rutasUnicas.set(`${rutaId}`, { clave: claveTurno(turno), rutaId })
      })

      await Promise.all(
        Array.from(rutasUnicas.values()).map(async ({ clave, rutaId }) => {
          try {
            const [boletos, ventas] = await Promise.all([
              boletosRepo.obtenerBoletosPorRuta(rutaId),
              ventasRepo.obtenerVentasPorRuta(rutaId),
            ])
            const ventasPorId = new Map<number, Venta>()
            ventas.forEach((venta) => {
              if (venta.id !== undefined) ventasPorId.set(venta.id, venta)
            })
            resultado[clave] = mapearPasajeros(boletos, ventasPorId)
          } catch {
            resultado[clave] = []
          }
        }),
      )

      porClave.value = resultado
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'No se pudo cargar la lista de pasajeros.'
      porClave.value = {}
    } finally {
      cargando.value = false
    }
  }

  function pasajerosDe(turno: TurnoParaPasajeros): PasajeroTurno[] {
    return porClave.value[claveTurno(turno)] ?? []
  }

  return { rutas, cargando, error, porClave, cargarPasajeros, pasajerosDe }
}
