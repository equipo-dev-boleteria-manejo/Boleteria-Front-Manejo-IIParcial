/**
 * useCatalogosGlobales.ts - Catálogos maestros en Supabase con caché local.
 *
 * Expone un único punto de carga/escritura para marcas, provincias y cantones.
 * El store de operación se actualiza después de cada operación remota para que
 * los ComboBox de buses y frecuencias vean los mismos datos.
 */

import { computed, ref } from 'vue'
import {
  SupabaseCatalogosRepository,
  type CatalogosGlobales,
  type TipoMarcaCatalogo,
} from '../../Infrastructure/Repositories/SupabaseCatalogosRepository'
import { useOperacionStore } from '../Store/operacionStore'

function mensajeError(error: unknown, porDefecto: string): string {
  return error instanceof Error && error.message ? error.message : porDefecto
}

export function useCatalogosGlobales() {
  const operacion = useOperacionStore()
  const repositorio = new SupabaseCatalogosRepository()

  const cargando = ref(false)
  const error = ref('')
  const cargado = ref(false)

  const provincias = computed(() => operacion.provincias)
  const cantones = computed(() => operacion.cantones)
  const marcasChasis = computed(() => operacion.marcasChasis)
  const marcasCarroceria = computed(() => operacion.marcasCarroceria)

  function aplicarCatalogos(datos: CatalogosGlobales): void {
    operacion.marcasChasis = datos.marcasChasis
    operacion.marcasCarroceria = datos.marcasCarroceria
    operacion.provincias = datos.provincias
    operacion.cantones = datos.cantones
    cargado.value = true
  }

  async function cargarCatalogos(): Promise<boolean> {
    cargando.value = true
    error.value = ''
    try {
      aplicarCatalogos(await repositorio.cargarCatalogos())
      return true
    } catch (err) {
      error.value = mensajeError(err, 'No se pudieron cargar los catálogos globales.')
      return false
    } finally {
      cargando.value = false
    }
  }

  async function ejecutar<T>(
    accion: () => Promise<T>,
    mensajeErrorOperacion: string,
  ): Promise<T | null> {
    cargando.value = true
    error.value = ''
    try {
      const resultado = await accion()
      await cargarCatalogos()
      return resultado
    } catch (err) {
      error.value = mensajeError(err, mensajeErrorOperacion)
      return null
    } finally {
      cargando.value = false
    }
  }

  const crearMarca = (tipo: TipoMarcaCatalogo, nombre: string) =>
    ejecutar(() => repositorio.crearMarca(tipo, nombre), 'No se pudo crear la marca.')
  const actualizarMarca = (tipo: TipoMarcaCatalogo, id: number, nombre: string) =>
    ejecutar(() => repositorio.actualizarMarca(tipo, id, nombre), 'No se pudo actualizar la marca.')
  const eliminarMarca = (tipo: TipoMarcaCatalogo, id: number) =>
    ejecutar(() => repositorio.eliminarMarca(tipo, id), 'No se pudo eliminar la marca.')

  const crearProvincia = (nombre: string) =>
    ejecutar(
      () => repositorio.crearProvincia(nombre, operacion.provincias.map((p) => p.id)),
      'No se pudo crear la provincia.',
    )
  const actualizarProvincia = (id: string, nombre: string) =>
    ejecutar(() => repositorio.actualizarProvincia(id, nombre), 'No se pudo actualizar la provincia.')
  const eliminarProvincia = (id: string) =>
    ejecutar(() => repositorio.eliminarProvincia(id), 'No se pudo eliminar la provincia.')

  const crearCanton = (provinciaId: string, nombre: string) =>
    ejecutar(() => repositorio.crearCanton(provinciaId, nombre), 'No se pudo crear el cantón.')
  const actualizarCanton = (id: number, nombre: string) =>
    ejecutar(() => repositorio.actualizarCanton(id, nombre), 'No se pudo actualizar el cantón.')
  const eliminarCanton = (id: number) =>
    ejecutar(() => repositorio.eliminarCanton(id), 'No se pudo eliminar el cantón.')

  return {
    cargando,
    error,
    cargado,
    provincias,
    cantones,
    marcasChasis,
    marcasCarroceria,
    cargarCatalogos,
    crearMarca,
    actualizarMarca,
    eliminarMarca,
    crearProvincia,
    actualizarProvincia,
    eliminarProvincia,
    crearCanton,
    actualizarCanton,
    eliminarCanton,
  }
}
