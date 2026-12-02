/**
 * SupabaseCatalogosRepository.ts - Catálogos globales persistidos en Supabase.
 *
 * Marcas de chasis/carrocería, provincias y cantones dejan de vivir solo en
 * localStorage. El store local se usa únicamente como caché de lectura.
 */

import { supabase } from '../Api/supabaseClient'
import type {
  CantonOperativo,
  MarcaCatalogo,
  ProvinciaOperativa,
} from '../../Domain/Entities/Operacion'

export type TipoMarcaCatalogo = 'chasis' | 'carroceria'

export interface CatalogosGlobales {
  marcasChasis: MarcaCatalogo[]
  marcasCarroceria: MarcaCatalogo[]
  provincias: ProvinciaOperativa[]
  cantones: CantonOperativo[]
}

type Fila = Record<string, unknown>

function texto(valor: unknown, porDefecto = ''): string {
  return valor === null || valor === undefined ? porDefecto : String(valor)
}

function numero(valor: unknown, porDefecto = 0): number {
  const resultado = Number(valor)
  return Number.isFinite(resultado) ? resultado : porDefecto
}

/** Estado de la BD es BOOLEAN; el dominio usa 'Activo' | 'Inactivo'. */
function estado(valor: unknown): 'Activo' | 'Inactivo' {
  if (typeof valor === 'boolean') return valor ? 'Activo' : 'Inactivo'
  return texto(valor, 'Activo') === 'Inactivo' ? 'Inactivo' : 'Activo'
}

function aBoolean(valor: 'Activo' | 'Inactivo'): boolean {
  return valor === 'Activo'
}

function slugProvincia(nombre: string, existentes: string[] = []): string {
  const base =
    nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'provincia'
  let id = base
  let sufijo = 2
  while (existentes.includes(id)) {
    id = `${base}-${sufijo}`
    sufijo += 1
  }
  return id.slice(0, 60)
}

export class SupabaseCatalogosRepository {
  private readonly tablas: Record<TipoMarcaCatalogo, string> = {
    chasis: 'MarcasChasis',
    carroceria: 'MarcasCarroceria',
  }

  private errorSupabase(operacion: string, error: { message?: string }): Error {
    return new Error(`${operacion}: ${error?.message ?? 'Error desconocido'}`)
  }

  private mapearMarca(fila: Fila): MarcaCatalogo {
    return {
      id: numero(fila.Id ?? fila.id),
      nombre: texto(fila.Nombre ?? fila.nombre),
      estado: estado(fila.Estado ?? fila.estado),
    }
  }

  private mapearProvincia(fila: Fila): ProvinciaOperativa {
    return {
      id: texto(fila.Id ?? fila.id),
      nombre: texto(fila.Nombre ?? fila.nombre),
      estado: estado(fila.Estado ?? fila.estado),
    }
  }

  private mapearCanton(fila: Fila): CantonOperativo {
    return {
      id: numero(fila.Id ?? fila.id),
      provinciaId: texto(fila.ProvinciaId ?? fila.provinciaId),
      nombre: texto(fila.Nombre ?? fila.nombre),
      estado: estado(fila.Estado ?? fila.estado),
    }
  }

  async cargarCatalogos(): Promise<CatalogosGlobales> {
    const [chasis, carroceria, provincias, cantones] = await Promise.all([
      supabase.from(this.tablas.chasis).select('*').order('Nombre', { ascending: true }),
      supabase.from(this.tablas.carroceria).select('*').order('Nombre', { ascending: true }),
      supabase.from('Provincias').select('*').order('Nombre', { ascending: true }),
      supabase.from('Cantones').select('*').order('Nombre', { ascending: true }),
    ])

    const fallo = chasis.error || carroceria.error || provincias.error || cantones.error
    if (fallo) throw this.errorSupabase('Error al cargar los catálogos globales', fallo)

    return {
      marcasChasis: (chasis.data ?? []).map((fila) => this.mapearMarca(fila as Fila)),
      marcasCarroceria: (carroceria.data ?? []).map((fila) => this.mapearMarca(fila as Fila)),
      provincias: (provincias.data ?? []).map((fila) => this.mapearProvincia(fila as Fila)),
      cantones: (cantones.data ?? []).map((fila) => this.mapearCanton(fila as Fila)),
    }
  }

  async crearMarca(tipo: TipoMarcaCatalogo, nombre: string): Promise<MarcaCatalogo> {
    const { data, error } = await supabase
      .from(this.tablas[tipo])
      .insert([{ Nombre: nombre.trim(), Estado: true }])
      .select()
      .single()
    if (error) throw this.errorSupabase('Error al crear la marca', error)
    return this.mapearMarca((data ?? {}) as Fila)
  }

  async actualizarMarca(
    tipo: TipoMarcaCatalogo,
    id: number,
    nombre: string,
  ): Promise<void> {
    const { error } = await supabase
      .from(this.tablas[tipo])
      .update({ Nombre: nombre.trim() })
      .eq('Id', id)
    if (error) throw this.errorSupabase('Error al actualizar la marca', error)
  }

  async eliminarMarca(tipo: TipoMarcaCatalogo, id: number): Promise<void> {
    const { error } = await supabase.from(this.tablas[tipo]).delete().eq('Id', id)
    if (error) throw this.errorSupabase('Error al eliminar la marca', error)
  }

  async crearProvincia(nombre: string, idsExistentes: string[] = []): Promise<ProvinciaOperativa> {
    const id = slugProvincia(nombre.trim(), idsExistentes)
    const { data, error } = await supabase
      .from('Provincias')
      .insert([{ Id: id, Nombre: nombre.trim(), Estado: true }])
      .select()
      .single()
    if (error) throw this.errorSupabase('Error al crear la provincia', error)
    return this.mapearProvincia((data ?? { Id: id, Nombre: nombre }) as Fila)
  }

  async actualizarProvincia(id: string, nombre: string): Promise<void> {
    const { error } = await supabase
      .from('Provincias')
      .update({ Nombre: nombre.trim() })
      .eq('Id', id)
    if (error) throw this.errorSupabase('Error al actualizar la provincia', error)
  }

  async eliminarProvincia(id: string): Promise<number> {
    const { count, error: countError } = await supabase
      .from('Cantones')
      .select('*', { count: 'exact', head: true })
      .eq('ProvinciaId', id)
    if (countError) throw this.errorSupabase('Error al contar los cantones', countError)

    const { error } = await supabase.from('Provincias').delete().eq('Id', id)
    if (error) throw this.errorSupabase('Error al eliminar la provincia', error)
    return count ?? 0
  }

  async crearCanton(provinciaId: string, nombre: string): Promise<CantonOperativo> {
    const { data, error } = await supabase
      .from('Cantones')
      .insert([{ ProvinciaId: provinciaId, Nombre: nombre.trim(), Estado: true }])
      .select()
      .single()
    if (error) throw this.errorSupabase('Error al crear el cantón', error)
    return this.mapearCanton((data ?? { ProvinciaId: provinciaId, Nombre: nombre }) as Fila)
  }

  async actualizarCanton(id: number, nombre: string): Promise<void> {
    const { error } = await supabase
      .from('Cantones')
      .update({ Nombre: nombre.trim() })
      .eq('Id', id)
    if (error) throw this.errorSupabase('Error al actualizar el cantón', error)
  }

  async eliminarCanton(id: number): Promise<void> {
    const { error } = await supabase.from('Cantones').delete().eq('Id', id)
    if (error) throw this.errorSupabase('Error al eliminar el cantón', error)
  }
}

export function estadoCatalogoABool(valor: 'Activo' | 'Inactivo'): boolean {
  return aBoolean(valor)
}
