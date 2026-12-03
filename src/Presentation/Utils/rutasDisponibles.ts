/**
 * rutasDisponibles.ts - Utilidades de presentación para cruzar Rutas con su
 * Frecuencia y Bus antes de mostrarlas en las vistas de venta.
 */

import { EstadoRuta } from '../../Domain/Constants/EstadosSistema'
import type { Bus } from '../../Domain/Entities/Bus'
import type { Frecuencia, ParadaIntermedia } from '../../Domain/Entities/Frecuencia'
import type { Ruta } from '../../Domain/Entities/Ruta'
import type { FrecuenciaOperativa } from '../../Domain/Entities/Operacion'

export interface RutaDisponible {
  ruta: Ruta
  frecuencia: Frecuencia | null
  bus: Bus | null
  origen: string
  destino: string
  fecha: string
  horaSalida: string
  horaLlegada?: string
  tiempoViajeMinutos?: number
  esDirecta: boolean
  totalAsientos: number
  estructura: string
  estado: string
  /** Paradas de la frecuencia, expuestas para la venta por tramos. */
  paradas?: readonly ParadaIntermedia[]
}

export interface OpcionesRutasDisponibles {
  incluirNoVendibles?: boolean
  incluirFrecuenciasInactivas?: boolean
}

function indexarPorId<T extends { id?: number }>(items: T[]): Map<number, T> {
  const mapa = new Map<number, T>()
  items.forEach((item) => {
    if (item.id !== undefined) mapa.set(item.id, item)
  })
  return mapa
}

export function construirRutasDisponibles(
  rutas: Ruta[],
  frecuencias: Frecuencia[],
  buses: Bus[],
  opciones: OpcionesRutasDisponibles = {},
): RutaDisponible[] {
  const {
    incluirNoVendibles = false,
    incluirFrecuenciasInactivas = false,
  } = opciones

  const frecuenciasPorId = indexarPorId(frecuencias)
  const busesPorId = indexarPorId(buses)

  return rutas
    .filter((ruta) => {
      if (incluirNoVendibles) return true
      if (
        ruta.estado === EstadoRuta.CANCELADA ||
        ruta.estado === EstadoRuta.FINALIZADA
      ) {
        return false
      }

      const frecuencia = frecuenciasPorId.get(ruta.frecuenciaId)
      if (
        !incluirFrecuenciasInactivas &&
        frecuencia &&
        frecuencia.activa === false
      ) {
        return false
      }

      return true
    })
    .map((ruta) => {
      const frecuencia = frecuenciasPorId.get(ruta.frecuenciaId) ?? null
      const bus = busesPorId.get(ruta.busId) ?? null

      return {
        ruta,
        frecuencia,
        bus,
        origen: frecuencia?.ciudadOrigen ?? 'Origen no registrado',
        destino: frecuencia?.ciudadDestino ?? 'Destino no registrado',
        fecha: ruta.fecha,
        horaSalida: ruta.horaSalida ?? frecuencia?.horaSalida ?? '',
        horaLlegada: ruta.horaLlegada,
        tiempoViajeMinutos: ruta.tiempoViajeMinutos,
        esDirecta: ruta.esDirecta ?? frecuencia?.esDirecto ?? true,
        totalAsientos: bus?.totalAsientos ?? 0,
        estructura: bus?.estructura ?? 'UnPiso',
        estado: ruta.estado,
        paradas: frecuencia?.paradas ?? [],
      }
    })
    .sort((a, b) => {
      const porFecha = a.fecha.localeCompare(b.fecha)
      if (porFecha !== 0) return porFecha
      return (a.horaSalida || '99:99').localeCompare(b.horaSalida || '99:99')
    })
}

/**
 * Cruza una frecuencia del catálogo Supabase con la frecuencia operativa local
 * que alimenta las hojas de ruta. Se usa para decidir si una fecha/frecuencia
 * tiene una hoja publicada que habilite la venta.
 */
export function frecuenciaOperativaDeRuta(
  item: RutaDisponible,
  frecuenciasLocales: readonly FrecuenciaOperativa[],
): FrecuenciaOperativa | undefined {
  const frecuencia = item.frecuencia
  if (!frecuencia) return undefined

  const porId =
    frecuencia.id !== undefined
      ? frecuenciasLocales.find((local) => local.id === frecuencia.id)
      : undefined
  if (porId) return porId

  const codigo = frecuencia.codigoAnt || frecuencia.identificadorFrecuencia
  const porCodigo = codigo
    ? frecuenciasLocales.find((local) => local.resolucionAnt === codigo)
    : undefined
  if (porCodigo) return porCodigo

  const normalizar = (valor?: string | null) => (valor ?? '').trim().toLowerCase()
  const hora = (frecuencia.horaSalida ?? '').slice(0, 5)
  return frecuenciasLocales.find(
    (local) =>
      normalizar(local.cantonOrigen) === normalizar(frecuencia.ciudadOrigen) &&
      normalizar(local.cantonDestino) === normalizar(frecuencia.ciudadDestino) &&
      local.horaSalida.slice(0, 5) === hora,
  )
}

export function formatearFechaRuta(fecha: string): string {
  if (!fecha) return 'Fecha por confirmar'
  const fechaDate = new Date(`${fecha}T00:00:00`)
  if (Number.isNaN(fechaDate.getTime())) return fecha
  return fechaDate.toLocaleDateString('es-EC', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatearHora(hora?: string | null): string {
  return hora ? hora.slice(0, 5) : 'Hora por confirmar'
}

/** Asientos aún vendibles de una salida, descontando los boletos ya emitidos. */
export function asientosLibresPorRuta(
  item: RutaDisponible,
  ocupadosPorRuta: Readonly<Record<number, number>>,
): number {
  const ocupados = ocupadosPorRuta[item.ruta.id ?? 0] ?? 0
  return Math.max(0, (item.totalAsientos || 0) - ocupados)
}

/**
 * Disponibilidad exacta: el bus se muestra solo si él solo tiene EXACTAMENTE
 * la cantidad pedida de asientos libres. Nunca se usa "al menos".
 */
export function tieneAsientosSuficientes(
  item: RutaDisponible,
  requeridos: number,
  ocupadosPorRuta: Readonly<Record<number, number>>,
): boolean {
  return asientosLibresPorRuta(item, ocupadosPorRuta) === Math.max(1, requeridos)
}

/** Hora de llegada registrada o estimada desde la duración del viaje. */
export function formatearHoraLlegada(item: RutaDisponible): string {
  if (item.horaLlegada) return formatearHora(item.horaLlegada)

  const salida = (item.horaSalida || '').slice(0, 5)
  const minutosViaje = Number(item.tiempoViajeMinutos ?? 0)
  if (!/^\d{2}:\d{2}$/.test(salida) || minutosViaje <= 0) return 'Por confirmar'

  const [horas, minutos] = salida.split(':').map(Number)
  const total = horas * 60 + minutos + minutosViaje
  const dias = Math.floor(total / 1440)
  const hh = String(Math.floor((total % 1440) / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return `${hh}:${mm}${dias > 0 ? ` +${dias}` : ''}`
}
