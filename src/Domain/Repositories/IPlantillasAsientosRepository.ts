/**
 * IPlantillasAsientosRepository.ts - Contrato de persistencia de las plantillas
 * visuales de asientos en la tabla "PlantillasAsientos" de Supabase.
 */

import type { PlantillaAsiento } from '../Entities/Operacion'

export type DatosPlantillaAsiento = Omit<PlantillaAsiento, 'id' | 'createdAt'> & {
  createdAt?: string
}

export interface IPlantillasAsientosRepository {
  listarPorCooperativa(cooperativaId: number): Promise<PlantillaAsiento[]>
  crear(datos: DatosPlantillaAsiento): Promise<PlantillaAsiento>
  actualizar(id: number, cambios: Partial<DatosPlantillaAsiento>): Promise<PlantillaAsiento>
  eliminar(id: number): Promise<void>
}
