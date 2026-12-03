/**
 * PlantillasAsientosUseCases.ts - Reglas de negocio y CRUD de las plantillas
 * visuales de asientos, desacopladas del cliente de Supabase.
 */

import type { PlantillaAsiento } from '../../Domain/Entities/Operacion'
import type {
  DatosPlantillaAsiento,
  IPlantillasAsientosRepository,
} from '../../Domain/Repositories/IPlantillasAsientosRepository'

function validar(datos: Partial<DatosPlantillaAsiento>): void {
  if (datos.nombre !== undefined && !datos.nombre.trim()) {
    throw new Error('El nombre de la plantilla es obligatorio.')
  }
  if (datos.filas !== undefined && (!Number.isFinite(datos.filas) || datos.filas < 1)) {
    throw new Error('La plantilla debe tener al menos una fila.')
  }
  if (datos.columnas !== undefined && (!Number.isFinite(datos.columnas) || datos.columnas < 1)) {
    throw new Error('La plantilla debe tener al menos una columna.')
  }
  if (datos.pisos !== undefined && ![1, 2].includes(datos.pisos)) {
    throw new Error('La plantilla debe tener uno o dos pisos.')
  }
  if (datos.celdas !== undefined && !Array.isArray(datos.celdas)) {
    throw new Error('Las celdas de la plantilla no son válidas.')
  }
}

export class PlantillasAsientosUseCases {
  constructor(private readonly repository: IPlantillasAsientosRepository) {}

  async listarPorCooperativa(cooperativaId: number): Promise<PlantillaAsiento[]> {
    if (!Number.isFinite(cooperativaId) || cooperativaId <= 0) {
      throw new Error('No se pudo identificar la cooperativa activa.')
    }
    return this.repository.listarPorCooperativa(cooperativaId)
  }

  async crear(datos: DatosPlantillaAsiento): Promise<PlantillaAsiento> {
    validar(datos)
    if (!datos.celdas.length) {
      throw new Error('La plantilla debe tener celdas configuradas.')
    }
    return this.repository.crear(datos)
  }

  async actualizar(
    id: number,
    cambios: Partial<DatosPlantillaAsiento>,
  ): Promise<PlantillaAsiento> {
    validar(cambios)
    if (!Number.isFinite(id) || id <= 0) {
      throw new Error('No se pudo identificar la plantilla a actualizar.')
    }
    return this.repository.actualizar(id, cambios)
  }

  async eliminar(id: number): Promise<void> {
    if (!Number.isFinite(id) || id <= 0) {
      throw new Error('No se pudo identificar la plantilla a eliminar.')
    }
    return this.repository.eliminar(id)
  }
}
