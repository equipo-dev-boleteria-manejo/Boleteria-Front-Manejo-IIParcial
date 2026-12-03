/**
 * SupabaseBusRepository.ts - Implementación de IBusRepository con Supabase
 * Alineado estrictamente con el esquema oficial de base de datos (Buses)
 * y el contrato de dominio desacoplado.
 */

import { supabase } from '../Api/supabaseClient';
import { Bus, type EstructuraBus } from '../../Domain/Entities/Bus';
import { EstadoBus } from '../../Domain/Constants/EstadosSistema';
import type { IBusRepository } from '../../Domain/Repositories/IBusRepository';
import {
  BusNoEncontradoException,
  BusInvalidoException,
} from '../../Domain/Exceptions/BusException';

/** Grupo mínimo necesario para el ComboBox de alta de buses. */
export interface GrupoRemotoBus {
  id: number;
  nombre: string;
  cooperativaId: number | null;
}

export class SupabaseBusRepository implements IBusRepository {
  private readonly TABLA_BUSES = 'Buses';
  private readonly TABLA_GRUPOS = 'GruposBuses';
  private readonly TABLA_COOPERATIVAS = 'Cooperativas';

  async obtenerTodos(): Promise<Bus[]> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .select('*')
      .order('Numero', { ascending: true });

    if (error) throw this.errorSupabase('Error al obtener buses', error);
    return (data || []).map((item) => this.mapearBus(item));
  }

  async obtenerPorCooperativa(cooperativaId: number): Promise<Bus[]> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .select('*')
      .eq('CooperativaId', cooperativaId)
      .order('Numero', { ascending: true });

    if (error) {
      throw this.errorSupabase('Error al obtener buses de la cooperativa', error);
    }

    return (data || []).map((item) => this.mapearBus(item));
  }

  /** Consulta de apoyo para el formulario: los grupos deben existir en Supabase. */
  async obtenerGrupos(): Promise<GrupoRemotoBus[]> {
    const { data, error } = await supabase
      .from(this.TABLA_GRUPOS)
      .select('Id,Nombre,CooperativaId');

    if (error) throw this.errorSupabase('Error al obtener grupos', error);
    return (data || []).map((fila) => ({
      id: Number(fila.Id),
      nombre: String(fila.Nombre ?? 'Grupo'),
      cooperativaId: fila.CooperativaId == null ? null : Number(fila.CooperativaId),
    }));
  }

  /** Resuelve el ID real de la cooperativa demo a partir de su RUC. */
  async resolverCooperativaPorRuc(ruc: string): Promise<number | null> {
    const { data, error } = await supabase
      .from(this.TABLA_COOPERATIVAS)
      .select('Id')
      .eq('Ruc', ruc)
      .maybeSingle();

    if (error) throw this.errorSupabase('Error al resolver la cooperativa', error);
    const id = Number(data?.Id);
    return Number.isFinite(id) && id > 0 ? id : null;
  }

  async obtenerDisponiblesParaOperar(cooperativaId: number): Promise<Bus[]> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .select('*')
      .eq('CooperativaId', cooperativaId)
      .eq('Estado', EstadoBus.ACTIVO)
      .order('Numero', { ascending: true });

    if (error) {
      throw this.errorSupabase('Error al obtener buses disponibles', error);
    }

    return (data || []).map((item) => this.mapearBus(item));
  }

  async obtenerPorId(id: number): Promise<Bus | null> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .select('*')
      .eq('Id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw this.errorSupabase('Error al obtener bus', error);
    }

    return data ? this.mapearBus(data) : null;
  }

  async obtenerPorPlaca(placa: string): Promise<Bus | null> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .select('*')
      .eq('Placa', placa.toUpperCase().trim())
      .single();

    if (error && error.code !== 'PGRST116') {
      throw this.errorSupabase('Error al obtener bus por placa', error);
    }

    return data ? this.mapearBus(data) : null;
  }

  async obtenerPorNumero(cooperativaId: number, numero: string): Promise<Bus | null> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .select('*')
      .eq('CooperativaId', cooperativaId)
      .eq('Numero', numero.trim())
      .single();

    if (error && error.code !== 'PGRST116') {
      throw this.errorSupabase('Error al obtener bus por número', error);
    }

    return data ? this.mapearBus(data) : null;
  }

  async crear(bus: Bus): Promise<Bus> {
    if (!bus.esValido()) {
      throw new BusInvalidoException();
    }

    // La unicidad de placa ya la valida CrearBus con obtenerPorPlaca(). Repetir
    // aquí la consulta duplicaba el viaje de red y era la causa del mensaje
    // "Error al obtener bus por placa: Failed to fetch" antes del INSERT.
    const datosInsert = this.mapearBusADatos(bus);
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .insert([datosInsert])
      .select()
      .single();

    if (error) throw this.errorSupabase('Error al crear bus', error);
    return this.mapearBus(data);
  }

  async actualizar(id: number, bus: Partial<Bus>): Promise<Bus> {
    const busActual = await this.obtenerPorId(id);
    if (!busActual) {
      throw new BusNoEncontradoException(id);
    }

    const busActualizado = new Bus(
      bus.cooperativaId ?? busActual.cooperativaId,
      bus.numero ?? busActual.numero,
      bus.placa ?? busActual.placa,
      bus.totalAsientos ?? busActual.totalAsientos,
      bus.estado ?? busActual.estado
    );
    busActualizado.id = id;
    busActualizado.marcaChasis = bus.marcaChasis ?? busActual.marcaChasis;
    busActualizado.marcaCarroceria = bus.marcaCarroceria ?? busActual.marcaCarroceria;
    busActualizado.anio = bus.anio ?? busActual.anio;
    busActualizado.fotoUrl = bus.fotoUrl ?? busActual.fotoUrl;
    busActualizado.grupoId = bus.grupoId !== undefined ? bus.grupoId : busActual.grupoId;
    busActualizado.propietario =
      bus.propietario !== undefined ? bus.propietario : busActual.propietario;
    busActualizado.plantillaId =
      bus.plantillaId !== undefined ? bus.plantillaId : busActual.plantillaId;
    busActualizado.estructura = bus.estructura ?? busActual.estructura;

    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .update(this.mapearBusADatos(busActualizado))
      .eq('Id', id)
      .select()
      .single();

    if (error) throw this.errorSupabase('Error al actualizar bus', error);
    return this.mapearBus(data);
  }

  async cambiarEstado(id: number, nuevoEstado: EstadoBus): Promise<Bus> {
    const { data, error } = await supabase
      .from(this.TABLA_BUSES)
      .update({ Estado: nuevoEstado })
      .eq('Id', id)
      .select()
      .single();

    if (error) throw this.errorSupabase('Error al cambiar estado del bus', error);
    return this.mapearBus(data);
  }

  async eliminarLogico(id: number): Promise<void> {
    const { error } = await supabase
      .from(this.TABLA_BUSES)
      .update({ Estado: EstadoBus.INACTIVO })
      .eq('Id', id);

    if (error) throw this.errorSupabase('Error al eliminar bus lógicamente', error);
  }

  /**
   * Los errores de RLS son confusos en la UI: se conserva el mensaje original
   * pero se añade la acción concreta que debe hacer el operador.
   */
  private errorSupabase(operacion: string, error: { message?: string }): Error {
    const detalle = String(error?.message ?? 'Error desconocido');
    const esRed = /failed to fetch|networkerror|fetchfailed|load failed|network request failed/i.test(detalle);
    if (esRed) {
      return new Error(
        `${operacion}: no se pudo conectar con Supabase (${detalle}). ` +
          'Revisa VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY en .env, reinicia el servidor de desarrollo y comprueba que el proyecto de Supabase no esté pausado.',
      );
    }
    const esRls = /row-level security/i.test(detalle);
    const accion = esRls
      ? '. La sesión no tiene permisos o hay una política RLS antigua: vuelve a iniciar sesión y aplica supabase/rls-policies.sql en el SQL Editor.'
      : '';
    return new Error(`${operacion}: ${detalle}${accion}`);
  }

  private mapearBus(data: any): Bus {
    const bus = new Bus(
      data.CooperativaId ?? data.cooperativa_id,
      String(data.Numero ?? data.numero),
      data.Placa ?? data.placa,
      data.TotalAsientos ?? data.total_asientos ?? 0,
      (data.Estado ?? data.estado ?? EstadoBus.ACTIVO) as EstadoBus
    );

    bus.id = data.Id ?? data.id;
    bus.marcaChasis = data.MarcaChasis ?? data.marca_chasis;
    bus.marcaCarroceria = data.MarcaCarroceria ?? data.marca_carroceria;
    bus.anio = data.Anio ?? data.anio;
    bus.fotoUrl = data.FotoUrl ?? data.foto_url;
    bus.grupoId = data.GrupoId ?? data.grupo_id ?? null;
    bus.propietario = data.Propietario ?? data.propietario ?? undefined;
    bus.plantillaId = data.PlantillaId ?? data.plantilla_id ?? null;
    bus.estructura = (data.Estructura ?? data.estructura ?? 'UnPiso') as EstructuraBus;
    const rawCreatedAt = data.CreatedAt ?? data.created_at;
    bus.createdAt = rawCreatedAt ? new Date(rawCreatedAt) : undefined;
    return bus;
  }

  private mapearBusADatos(bus: Bus) {
    return {
      CooperativaId: bus.cooperativaId,
      Numero: bus.numero.trim(),
      Placa: bus.placa.toUpperCase().trim(),
      TotalAsientos: bus.totalAsientos,
      MarcaChasis: bus.marcaChasis ?? null,
      MarcaCarroceria: bus.marcaCarroceria ?? null,
      Anio: bus.anio ?? null,
      FotoUrl: bus.fotoUrl ?? null,
      GrupoId: bus.grupoId ?? null,
      Propietario: bus.propietario?.trim() || null,
      PlantillaId: bus.plantillaId ?? null,
      Estructura: bus.estructura ?? 'UnPiso',
      Estado: bus.estado,
    };
  }
}
