/**
 * SupabasePlantillasAsientosRepository.ts - Persistencia de plantillas de
 * asientos alineada con la tabla "PlantillasAsientos" de supabase/schema.sql:
 * Id, CooperativaId, Nombre, Filas, Columnas, Pisos, Celdas (JSONB) y CreatedAt.
 */

import { supabase } from '../Api/supabaseClient'
import type {
  CeldaPlantilla,
  PlantillaAsiento,
  TipoCeldaPlantilla,
} from '../../Domain/Entities/Operacion'
import type {
  DatosPlantillaAsiento,
  IPlantillasAsientosRepository,
} from '../../Domain/Repositories/IPlantillasAsientosRepository'

interface FilaPlantilla {
  Id?: number | string | null
  CooperativaId?: number | string | null
  Nombre?: string | null
  Filas?: number | string | null
  Columnas?: number | string | null
  Pisos?: number | string | null
  Celdas?: unknown
  CreatedAt?: string | null
}

const TIPOS_CELDA: TipoCeldaPlantilla[] = ['Asiento', 'Grada', 'Vacio', 'Pasillo', 'Bano', 'Puerta']

function texto(valor: unknown, porDefecto = ''): string {
  return valor === null || valor === undefined ? porDefecto : String(valor)
}

function numero(valor: unknown, porDefecto = 0): number {
  const resultado = Number(valor)
  return Number.isFinite(resultado) ? resultado : porDefecto
}

/** `Celdas` llega como JSONB; se sanea para no pintar celdas corruptas en el editor. */
function mapearCeldas(valor: unknown): CeldaPlantilla[] {
  if (!Array.isArray(valor)) return []
  return valor.flatMap((celda: unknown): CeldaPlantilla[] => {
    if (!celda || typeof celda !== 'object') return []
    const dato = celda as Record<string, unknown>
    const tipo = texto(dato.tipo ?? dato.Tipo) as TipoCeldaPlantilla
    if (!TIPOS_CELDA.includes(tipo)) return []

    const mapeada: CeldaPlantilla = {
      fila: numero(dato.fila ?? dato.Fila, 1),
      columna: numero(dato.columna ?? dato.Columna, 1),
      piso: numero(dato.piso ?? dato.Piso, 1),
      tipo,
      tipoAsiento: texto(dato.tipoAsiento ?? dato.TipoAsiento, 'Normal'),
    }
    const numeroCelda = numero(dato.numero ?? dato.Numero, 0)
    if (numeroCelda > 0) mapeada.numero = numeroCelda
    if (dato.numeroManual === true || dato.NumeroManual === true) mapeada.numeroManual = true
    return [mapeada]
  })
}

function mapearPlantilla(fila: FilaPlantilla): PlantillaAsiento {
  return {
    id: numero(fila.Id),
    cooperativaId: numero(fila.CooperativaId),
    nombre: texto(fila.Nombre, 'Plantilla'),
    filas: numero(fila.Filas, 1),
    columnas: numero(fila.Columnas, 1),
    pisos: numero(fila.Pisos, 1),
    celdas: mapearCeldas(fila.Celdas),
    createdAt: texto(fila.CreatedAt, new Date().toISOString()),
  }
}

function aFila(datos: Partial<DatosPlantillaAsiento>): Record<string, unknown> {
  const fila: Record<string, unknown> = {}
  if (datos.cooperativaId !== undefined) fila.CooperativaId = datos.cooperativaId
  if (datos.nombre !== undefined) fila.Nombre = datos.nombre.trim()
  if (datos.filas !== undefined) fila.Filas = datos.filas
  if (datos.columnas !== undefined) fila.Columnas = datos.columnas
  if (datos.pisos !== undefined) fila.Pisos = datos.pisos
  if (datos.celdas !== undefined) fila.Celdas = datos.celdas
  if (datos.createdAt !== undefined) fila.CreatedAt = datos.createdAt
  return fila
}

export class SupabasePlantillasAsientosRepository implements IPlantillasAsientosRepository {
  private readonly tabla = 'PlantillasAsientos'

  private error(operacion: string, error: { message?: string } | null): Error {
    return new Error(`${operacion}: ${error?.message ?? 'Error desconocido'}`)
  }

  async listarPorCooperativa(cooperativaId: number): Promise<PlantillaAsiento[]> {
    const { data, error: err } = await supabase
      .from(this.tabla)
      .select('*')
      .eq('CooperativaId', cooperativaId)
      .order('Nombre', { ascending: true })

    if (err) throw this.error('Error al cargar las plantillas de asientos', err)
    return ((data ?? []) as FilaPlantilla[]).map(mapearPlantilla)
  }

  async crear(datos: DatosPlantillaAsiento): Promise<PlantillaAsiento> {
    const { data, error: err } = await supabase
      .from(this.tabla)
      .insert([aFila(datos)])
      .select()
      .single()

    if (err) throw this.error('Error al crear la plantilla de asientos', err)
    return mapearPlantilla((data ?? {}) as FilaPlantilla)
  }

  async actualizar(
    id: number,
    cambios: Partial<DatosPlantillaAsiento>,
  ): Promise<PlantillaAsiento> {
    const { data, error: err } = await supabase
      .from(this.tabla)
      .update(aFila(cambios))
      .eq('Id', id)
      .select()
      .single()

    if (err) throw this.error('Error al actualizar la plantilla de asientos', err)
    return mapearPlantilla((data ?? { Id: id }) as FilaPlantilla)
  }

  async eliminar(id: number): Promise<void> {
    const { error: err } = await supabase.from(this.tabla).delete().eq('Id', id)
    if (err) throw this.error('Error al eliminar la plantilla de asientos', err)
  }
}
