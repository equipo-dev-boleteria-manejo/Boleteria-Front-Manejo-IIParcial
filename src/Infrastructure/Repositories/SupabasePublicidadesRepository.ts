import { supabase } from '../Api/supabaseClient'
import type {
  FrecuenciaDestacada,
  PublicidadFrecuencia,
} from '../../Domain/Entities/PublicidadFrecuencia'

type Fila = Record<string, unknown>

function texto(valor: unknown, porDefecto = ''): string {
  return valor === null || valor === undefined ? porDefecto : String(valor)
}

function numero(valor: unknown, porDefecto = 0): number {
  const resultado = Number(valor)
  return Number.isFinite(resultado) ? resultado : porDefecto
}

function booleano(valor: unknown, porDefecto = false): boolean {
  if (typeof valor === 'boolean') return valor
  if (valor === 'true' || valor === 1) return true
  if (valor === 'false' || valor === 0) return false
  return porDefecto
}

function dias(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.map((dia) => texto(dia)).filter(Boolean)
  return []
}

export class SupabasePublicidadesRepository {
  private errorSupabase(operacion: string, error: { message?: string }): Error {
    return new Error(`${operacion}: ${error?.message ?? 'Error desconocido'}`)
  }

  private mapearPublicidad(fila: Fila): PublicidadFrecuencia {
    return {
      id: numero(fila.Id ?? fila.id),
      cooperativaId: numero(fila.CooperativaId ?? fila.cooperativa_id),
      frecuenciaId: numero(fila.FrecuenciaId ?? fila.frecuencia_id),
      estado: booleano(fila.Estado ?? fila.estado, true),
      createdAt: texto(fila.CreatedAt ?? fila.created_at),
    }
  }

  private mapearDestacada(fila: Fila): FrecuenciaDestacada | null {
    const frecuencia = (fila.Frecuencias ?? fila.frecuencia ?? null) as Fila | null
    const cooperativa = (fila.Cooperativas ?? fila.cooperativa ?? null) as Fila | null
    const frecuenciaId = numero(fila.FrecuenciaId ?? fila.frecuencia_id)
    const cooperativaId = numero(fila.CooperativaId ?? fila.cooperativa_id)
    if (!frecuenciaId || !cooperativaId) return null

    return {
      publicidadId: numero(fila.Id ?? fila.id),
      cooperativaId,
      frecuenciaId,
      cooperativaNombre: texto(
        cooperativa?.Nombre ?? cooperativa?.nombre,
        'Cooperativa',
      ),
      cooperativaLogoUrl: texto(cooperativa?.LogoUrl ?? cooperativa?.logoUrl) || undefined,
      ciudadOrigen: texto(
        frecuencia?.CiudadOrigen ?? frecuencia?.ciudad_origen ?? frecuencia?.CantonOrigen ?? frecuencia?.canton_origen,
      ),
      ciudadDestino: texto(
        frecuencia?.CiudadDestino ?? frecuencia?.ciudad_destino ?? frecuencia?.CantonDestino ?? frecuencia?.canton_destino,
      ),
      horaSalida: texto(frecuencia?.HoraSalida ?? frecuencia?.hora_salida).slice(0, 5),
      tarifaBase: numero(frecuencia?.TarifaBase ?? frecuencia?.tarifa_base ?? frecuencia?.PrecioBase ?? frecuencia?.precio_base),
      diasOperacion: dias(frecuencia?.DiasOperacion ?? frecuencia?.dias_operacion),
      esDirecto: booleano(frecuencia?.EsDirecto ?? frecuencia?.es_directo, true),
    }
  }

  async obtenerLimite(cooperativaId: number): Promise<number> {
    const { data, error } = await supabase
      .from('Cooperativas')
      .select('LimitePublicidades')
      .eq('Id', cooperativaId)
      .maybeSingle()

    if (error) throw this.errorSupabase('Error al obtener el cupo de publicidades', error)
    return Math.max(0, numero((data as Fila | null)?.LimitePublicidades, 0))
  }

  async actualizarLimite(cooperativaId: number, limite: number): Promise<void> {
    const valor = Math.max(0, Math.floor(limite))
    const { error } = await supabase
      .from('Cooperativas')
      .update({ LimitePublicidades: valor })
      .eq('Id', cooperativaId)

    if (error) throw this.errorSupabase('Error al actualizar el cupo de publicidades', error)
  }

  async listarPorCooperativa(cooperativaId: number): Promise<PublicidadFrecuencia[]> {
    const { data, error } = await supabase
      .from('PublicidadesFrecuencias')
      .select('*')
      .eq('CooperativaId', cooperativaId)
      .order('CreatedAt', { ascending: false })

    if (error) throw this.errorSupabase('Error al cargar las publicidades de la cooperativa', error)
    return (data ?? []).map((fila) => this.mapearPublicidad(fila as Fila))
  }

  async contarActivas(cooperativaId: number): Promise<number> {
    const { count, error } = await supabase
      .from('PublicidadesFrecuencias')
      .select('*', { count: 'exact', head: true })
      .eq('CooperativaId', cooperativaId)
      .eq('Estado', true)

    if (error) throw this.errorSupabase('Error al contar las publicidades activas', error)
    return count ?? 0
  }

  async obtenerPorFrecuencia(
    cooperativaId: number,
    frecuenciaId: number,
  ): Promise<PublicidadFrecuencia | null> {
    const { data, error } = await supabase
      .from('PublicidadesFrecuencias')
      .select('*')
      .eq('CooperativaId', cooperativaId)
      .eq('FrecuenciaId', frecuenciaId)
      .maybeSingle()

    if (error) throw this.errorSupabase('Error al consultar la publicidad de la frecuencia', error)
    return data ? this.mapearPublicidad(data as Fila) : null
  }

  async activar(cooperativaId: number, frecuenciaId: number): Promise<PublicidadFrecuencia> {
    const existente = await this.obtenerPorFrecuencia(cooperativaId, frecuenciaId)
    if (existente) {
      const { data, error } = await supabase
        .from('PublicidadesFrecuencias')
        .update({ Estado: true })
        .eq('Id', existente.id)
        .select('*')
        .single()
      if (error) throw this.errorSupabase('Error al activar la frecuencia destacada', error)
      return this.mapearPublicidad((data ?? {}) as Fila)
    }

    const { data, error } = await supabase
      .from('PublicidadesFrecuencias')
      .insert([
        {
          CooperativaId: cooperativaId,
          FrecuenciaId: frecuenciaId,
          Estado: true,
        },
      ])
      .select('*')
      .single()

    if (error) throw this.errorSupabase('Error al destacar la frecuencia', error)
    return this.mapearPublicidad((data ?? {}) as Fila)
  }

  async desactivar(cooperativaId: number, frecuenciaId: number): Promise<void> {
    const { error } = await supabase
      .from('PublicidadesFrecuencias')
      .update({ Estado: false })
      .eq('CooperativaId', cooperativaId)
      .eq('FrecuenciaId', frecuenciaId)

    if (error) throw this.errorSupabase('Error al quitar la frecuencia destacada', error)
  }

  async listarDestacadasPortada(): Promise<FrecuenciaDestacada[]> {
    const { data, error } = await supabase
      .from('PublicidadesFrecuencias')
      .select(
        'Id, CooperativaId, FrecuenciaId, Estado, CreatedAt, Frecuencias(Id, CooperativaId, CiudadOrigen, CiudadDestino, CantonOrigen, CantonDestino, HoraSalida, TarifaBase, PrecioBase, DiasOperacion, EsDirecto, Activa), Cooperativas(Id, Nombre, LogoUrl, Estado)',
      )
      .eq('Estado', true)
      .order('CreatedAt', { ascending: false })

    if (error) throw this.errorSupabase('Error al cargar las frecuencias destacadas', error)

    const filas = (data ?? []) as Fila[]
    return filas
      .filter((fila) => {
        const frecuencia = (fila.Frecuencias ?? fila.frecuencia) as Fila | undefined
        const cooperativa = (fila.Cooperativas ?? fila.cooperativa) as Fila | undefined
        const frecuenciaActiva = frecuencia ? booleano(frecuencia.Activa ?? frecuencia.activa, true) : true
        const cooperativaActiva = texto(cooperativa?.Estado ?? cooperativa?.estado, 'Activa') === 'Activa'
        return frecuenciaActiva && cooperativaActiva
      })
      .map((fila) => this.mapearDestacada(fila))
      .filter((item): item is FrecuenciaDestacada => item !== null)
  }
}
