/**
 * Operacion.ts - Tipos de dominio para la operación multi-cooperativa.
 *
 * Modela los catálogos globales, la configuración white-label, los grupos
 * operativos, las plantillas de asientos y las hojas de ruta automatizadas.
 */

export type EstadoCooperativaOperativa = 'Activa' | 'Inactiva'

export interface RedesCooperativa {
  facebook: string
  instagram: string
  x: string
  web: string
}

export interface SoporteCooperativa {
  email: string
  telefono: string
}

export interface CooperativaOperativa {
  id: number
  nombre: string
  ruc: string
  telefono: string
  direccion: string
  email: string
  logoUrl: string
  colorPrimario: string
  colorSecundario: string
  estado: EstadoCooperativaOperativa
  createdAt: string
  /** Cupos de publicidad/frecuencias destacadas contratados por el superadmin. */
  limitePublicidades?: number
  /** White-label: se persisten junto al resto del perfil de la cooperativa. */
  redes?: RedesCooperativa
  soporte?: SoporteCooperativa
}

export interface GrupoBus {
  id: number
  cooperativaId: number
  nombre: string
  descripcion: string
  color: string
  estado: 'Activo' | 'Inactivo'
  createdAt: string
}

export interface MarcaCatalogo {
  id: number
  nombre: string
  estado: 'Activo' | 'Inactivo'
}

export interface ProvinciaOperativa {
  id: string
  nombre: string
  estado: 'Activo' | 'Inactivo'
}

export interface CantonOperativo {
  id: number
  provinciaId: string
  nombre: string
  estado: 'Activo' | 'Inactivo'
}

export interface TipoAsientoOperativo {
  id: number
  nombre: string
  colorHex: string
  recargoPorcentaje: number
  descripcion: string
  bloqueado: boolean
  estado: boolean
}

export type TipoCeldaPlantilla = 'Asiento' | 'Grada' | 'Vacio' | 'Pasillo' | 'Bano' | 'Puerta'

export interface CeldaPlantilla {
  fila: number
  columna: number
  piso: number
  tipo: TipoCeldaPlantilla
  tipoAsiento: string
  /** Número visible del asiento; si falta se calcula por orden de ubicación. */
  numero?: number
  /** El número fue editado manualmente y no debe sobrescribirse al renumerar. */
  numeroManual?: boolean
}

export interface PlantillaAsiento {
  id: number
  cooperativaId: number
  nombre: string
  filas: number
  columnas: number
  pisos: number
  celdas: CeldaPlantilla[]
  createdAt: string
}

export type EstadoBusOperativo = 'Activo' | 'Inactivo' | 'Mantenimiento' | 'FueraDeServicio'

export interface BusOperativo {
  id: number
  cooperativaId: number
  grupoId: number | null
  numero: string
  placa: string
  totalAsientos: number
  marcaChasis: string
  marcaCarroceria: string
  anio: number | null
  propietario: string
  plantillaId: number | null
  fotoUrl: string
  estructura: 'UnPiso' | 'DosPisos'
  estado: EstadoBusOperativo
}

export interface FrecuenciaOperativa {
  id: number
  cooperativaId: number
  grupoId: number | null
  provinciaOrigen: string
  cantonOrigen: string
  provinciaDestino: string
  cantonDestino: string
  horaSalida: string
  diasOperacion: string[]
  esDirecto: boolean
  paradas: string[]
  resolucionAnt: string
  tarifaBase: number
  activa: boolean
  createdAt: string
}

export type EstadoHojaAutomatizada = 'Borrador' | 'Guardada' | 'Publicada'

export interface CeldaHojaRuta {
  frecuenciaId: number
  fecha: string
  busId: number | null
  /** true cuando el bus fue elegido manualmente en la matriz. */
  manual: boolean
  /** true cuando la celda está en día de descanso del bus. */
  descanso: boolean
  /** true cuando el chofer ya inició la frecuencia desde su panel. */
  iniciada: boolean
}

/** Día de parada asignado por la rotación (siempre 2 por bus y ciclo N+2). */
export interface DescansoHojaRuta {
  busId: number
  fecha: string
  motivo: 'Rotación' | 'Avería' | 'Mantenimiento' | 'Manual'
}

export type TipoIncidenteHoja = 'Avería' | 'Mantenimiento' | 'Reemplazo' | 'Parada'

/**
 * Reporte informativo de incidencias. Nunca modifica la matriz ni la rotación:
 * solo deja constancia de qué bus se cambió o entró en parada.
 */
export interface IncidenteHojaRuta {
  id: string
  hojaId?: number
  fecha: string
  frecuenciaId?: number | null
  busAfectadoId?: number | null
  busReemplazoId?: number | null
  tipo: TipoIncidenteHoja
  motivo: string
  registradoPor: string
  createdAt: string
}

export interface HojaRutaAutomatizada {
  id: number
  cooperativaId: number
  grupoId: number
  fechaInicio: string
  dias: number
  estado: EstadoHojaAutomatizada
  celdas: CeldaHojaRuta[]
  /** Opcional para compatibilidad con hojas guardadas antes de la rotación explícita. */
  descansos?: DescansoHojaRuta[]
  /** Opcional para compatibilidad con hojas guardadas antes del registro de incidencias. */
  incidentes?: IncidenteHojaRuta[]
  creadaPor: string
  createdAt: string
}

export interface UsuarioOperativo {
  id: string
  cooperativaId: number
  nombres: string
  apellidos: string
  cedula: string
  email: string
  rol: string
  activo: boolean
}

export const DIAS_OPERACION = [
  'Lunes',
  'Martes',
  'Miercoles',
  'Jueves',
  'Viernes',
  'Sabado',
  'Domingo',
] as const

export const COLORES_GRUPO = ['#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#14b8a6']
