/**
 * PublicidadFrecuencia.ts - Frecuencia destacada contratada por una cooperativa.
 *
 * Alcance: cupo/pago registrado, sin pasarela. El superadmin fija el límite de
 * cupos por cooperativa; el admin de cooperativa marca/desmarca frecuencias
 * propias como destacadas hasta agotar el cupo. Las destacadas se repiten todos
 * los días (frecuencias recurrentes, sin fecha inicio/fin).
 */

export interface PublicidadFrecuencia {
  id: number
  cooperativaId: number
  frecuenciaId: number
  estado: boolean
  createdAt: string
}

/** Frecuencia destacada lista para mostrarse en portada/resultados. */
export interface FrecuenciaDestacada {
  publicidadId: number
  cooperativaId: number
  frecuenciaId: number
  cooperativaNombre: string
  cooperativaLogoUrl?: string
  ciudadOrigen: string
  ciudadDestino: string
  horaSalida: string
  tarifaBase: number
  diasOperacion: string[]
  esDirecto: boolean
}
