/**
 * VentaHistorial.ts - Modelo de lectura para el historial de ventas.
 *
 * `Venta` solo guarda la cabecera del cobro; este modelo agrega la información
 * que el oficinista necesita para buscar y revisar una venta después de emitida.
 */

export interface PasajeroVentaHistorial {
  boletoId: number
  asientoId: number
  cedula: string
  nombres: string
  apellidos: string
  codigoQr: string | null
  codigoBarras: string | null
  estado: string
}

export interface VentaHistorial {
  id: number
  fecha: string | null
  rutaId: number
  origen: string
  destino: string
  total: number
  estado: string
  metodoPago: string
  vendedorId: string | null
  vendedorNombre: string
  aprobadoPorId: string | null
  pasajeros: PasajeroVentaHistorial[]
}
