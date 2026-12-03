/**
 * usePlantillasAsientos.ts - Composable de presentación para las plantillas
 * persistidas en la tabla "PlantillasAsientos" de Supabase.
 */

import { ref } from 'vue'
import { PlantillasAsientosUseCases } from '../../Application/UseCases/PlantillasAsientosUseCases'
import type { PlantillaAsiento } from '../../Domain/Entities/Operacion'
import type {
  DatosPlantillaAsiento,
  IPlantillasAsientosRepository,
} from '../../Domain/Repositories/IPlantillasAsientosRepository'
import { SupabasePlantillasAsientosRepository } from '../../Infrastructure/Repositories/SupabasePlantillasAsientosRepository'

export function usePlantillasAsientos(
  repository: IPlantillasAsientosRepository = new SupabasePlantillasAsientosRepository(),
) {
  const useCases = new PlantillasAsientosUseCases(repository)

  const plantillas = ref<PlantillaAsiento[]>([])
  const loading = ref(false)
  const error = ref('')

  async function ejecutar<T>(accion: () => Promise<T>, mensaje: string): Promise<T> {
    loading.value = true
    error.value = ''
    try {
      return await accion()
    } catch (err) {
      error.value = err instanceof Error && err.message ? err.message : mensaje
      throw err
    } finally {
      loading.value = false
    }
  }

  async function cargarPlantillas(cooperativaId: number): Promise<PlantillaAsiento[]> {
    return ejecutar(async () => {
      plantillas.value = await useCases.listarPorCooperativa(cooperativaId)
      return plantillas.value
    }, 'No se pudieron cargar las plantillas de asientos.')
  }

  async function crearPlantilla(datos: DatosPlantillaAsiento): Promise<PlantillaAsiento> {
    return ejecutar(async () => {
      const creada = await useCases.crear(datos)
      plantillas.value = [...plantillas.value, creada]
      return creada
    }, 'No se pudo crear la plantilla de asientos.')
  }

  async function actualizarPlantilla(
    id: number,
    cambios: Partial<DatosPlantillaAsiento>,
  ): Promise<PlantillaAsiento> {
    return ejecutar(async () => {
      const actualizada = await useCases.actualizar(id, cambios)
      plantillas.value = plantillas.value.map((plantilla) =>
        plantilla.id === id ? actualizada : plantilla,
      )
      return actualizada
    }, 'No se pudo actualizar la plantilla de asientos.')
  }

  async function eliminarPlantilla(id: number): Promise<void> {
    return ejecutar(async () => {
      await useCases.eliminar(id)
      plantillas.value = plantillas.value.filter((plantilla) => plantilla.id !== id)
    }, 'No se pudo eliminar la plantilla de asientos.')
  }

  return {
    plantillas,
    loading,
    error,
    cargarPlantillas,
    crearPlantilla,
    actualizarPlantilla,
    eliminarPlantilla,
  }
}
