import { computed, ref } from 'vue'
import type {
  FrecuenciaDestacada,
  PublicidadFrecuencia,
} from '../../Domain/Entities/PublicidadFrecuencia'
import { SupabasePublicidadesRepository } from '../../Infrastructure/Repositories/SupabasePublicidadesRepository'

export function usePublicidades(repo = new SupabasePublicidadesRepository()) {
  const loading = ref(false)
  const error = ref('')
  const limite = ref(0)
  const publicidades = ref<PublicidadFrecuencia[]>([])
  const destacadasPortada = ref<FrecuenciaDestacada[]>([])

  const activas = computed(() => publicidades.value.filter((item) => item.estado))
  const cupoUsado = computed(() => activas.value.length)
  const cupoDisponible = computed(() => Math.max(0, limite.value - cupoUsado.value))

  function limpiarError(): void {
    error.value = ''
  }

  function esDestacada(frecuenciaId: number): boolean {
    return activas.value.some((item) => item.frecuenciaId === frecuenciaId)
  }

  async function cargarEstado(cooperativaId: number): Promise<void> {
    loading.value = true
    error.value = ''
    try {
      const [limiteRemoto, publicidadesRemotas] = await Promise.all([
        repo.obtenerLimite(cooperativaId),
        repo.listarPorCooperativa(cooperativaId),
      ])
      limite.value = Math.max(0, Math.floor(limiteRemoto))
      publicidades.value = publicidadesRemotas
    } catch (err: any) {
      error.value = err?.message || 'No se pudo cargar el estado de publicidades.'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fijarLimite(cooperativaId: number, nuevoLimite: number): Promise<boolean> {
    const valor = Math.max(0, Math.floor(nuevoLimite))
    loading.value = true
    error.value = ''
    try {
      await repo.actualizarLimite(cooperativaId, valor)
      limite.value = valor
      return true
    } catch (err: any) {
      error.value = err?.message || 'No se pudo actualizar el cupo de publicidades.'
      return false
    } finally {
      loading.value = false
    }
  }

  async function alternarDestacada(
    cooperativaId: number,
    frecuenciaId: number,
  ): Promise<{ ok: boolean; destacada: boolean; mensaje?: string }> {
    loading.value = true
    error.value = ''
    try {
      const actualmenteDestacada = esDestacada(frecuenciaId)
      if (actualmenteDestacada) {
        await repo.desactivar(cooperativaId, frecuenciaId)
        publicidades.value = publicidades.value.map((item) =>
          item.frecuenciaId === frecuenciaId ? { ...item, estado: false } : item,
        )
        return { ok: true, destacada: false }
      }

      if (limite.value <= 0) {
        const mensaje = 'Esta cooperativa no tiene cupos de publicidad asignados.'
        error.value = mensaje
        return { ok: false, destacada: false, mensaje }
      }

      if (cupoUsado.value >= limite.value) {
        const mensaje = `Cupo agotado: ya usaste ${cupoUsado.value} de ${limite.value} publicidades disponibles.`
        error.value = mensaje
        return { ok: false, destacada: false, mensaje }
      }

      const creada = await repo.activar(cooperativaId, frecuenciaId)
      const existe = publicidades.value.some((item) => item.id === creada.id)
      publicidades.value = existe
        ? publicidades.value.map((item) => (item.id === creada.id ? creada : item))
        : [creada, ...publicidades.value]
      return { ok: true, destacada: true }
    } catch (err: any) {
      error.value = err?.message || 'No se pudo actualizar la frecuencia destacada.'
      return { ok: false, destacada: esDestacada(frecuenciaId), mensaje: error.value }
    } finally {
      loading.value = false
    }
  }

  async function listarDestacadasPorCooperativa(
    cooperativaId: number,
  ): Promise<PublicidadFrecuencia[]> {
    await cargarEstado(cooperativaId)
    return activas.value
  }

  async function listarDestacadasPortada(): Promise<FrecuenciaDestacada[]> {
    loading.value = true
    error.value = ''
    try {
      destacadasPortada.value = await repo.listarDestacadasPortada()
      return destacadasPortada.value
    } catch (err: any) {
      error.value = err?.message || 'No se pudieron cargar las frecuencias destacadas.'
      destacadasPortada.value = []
      return []
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    limite,
    publicidades,
    destacadasPortada,
    activas,
    cupoUsado,
    cupoDisponible,
    limpiarError,
    esDestacada,
    cargarEstado,
    fijarLimite,
    alternarDestacada,
    listarDestacadasPorCooperativa,
    listarDestacadasPortada,
  }
}
