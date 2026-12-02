/**
 * CrearFrecuencia.ts - Caso de Uso: registrar una frecuencia con sus paradas intermedias
 *
 * Arquitectura:
 * - Inversión de Dependencias (DIP): recibe IFrecuenciaRepository por constructor.
 * - Cero acoplamiento a Vue, DOM o Supabase directo.
 * - Las paradas se cargan mediante los métodos de dominio de la entidad.
 */

import { DIAS_SEMANA, Frecuencia, ParadaIntermedia } from '../../Domain/Entities/Frecuencia';
import type { IFrecuenciaRepository } from '../../Domain/Repositories/IFrecuenciaRepository';
import {
  FrecuenciaInvalidaException,
  ParadaInvalidaException,
} from '../../Domain/Exceptions/FrecuenciaException';
import { SupabaseFrecuenciaRepository } from '../../Infrastructure/Repositories/SupabaseFrecuenciaRepository';
import type { CrearFrecuenciaDto } from '../Dtos/CrearFrecuenciaDto';
import { validarProgramacionDiaria } from '../Validation/validacionProgramacionDiaria';

export class CrearFrecuenciaUseCase {
  constructor(private readonly frecuenciaRepo: IFrecuenciaRepository) {}

  /**
   * Construye la entidad desde el DTO, valida sus invariantes y la persiste.
   * El repositorio rechaza además los identificadores duplicados por cooperativa.
   */
  async execute(dto: CrearFrecuenciaDto): Promise<Frecuencia> {
    const diasOperacion = dto.diasOperacion ?? [...DIAS_SEMANA];
    await this.validarProgramacionDiaria(dto, diasOperacion);

    const frecuencia = new Frecuencia(
      dto.cooperativaId,
      (dto.ciudadOrigen ?? '').trim(),
      (dto.ciudadDestino ?? '').trim(),
      (dto.horaSalida ?? '').trim(),
      (dto.identificadorFrecuencia ?? '').trim(),
      dto.esDirecto,
      diasOperacion,
    );
    frecuencia.codigoAnt = dto.codigoAnt?.trim() || undefined;
    frecuencia.resolucionAnt = dto.resolucionAnt?.trim() || undefined;
    frecuencia.grupoId = dto.grupoId ?? null;
    frecuencia.provinciaOrigen = dto.provinciaOrigen?.trim() || undefined;
    frecuencia.cantonOrigen = dto.cantonOrigen?.trim() || undefined;
    frecuencia.provinciaDestino = dto.provinciaDestino?.trim() || undefined;
    frecuencia.cantonDestino = dto.cantonDestino?.trim() || undefined;
    frecuencia.tarifaBase = dto.tarifaBase;

    if (!frecuencia.esValida()) {
      throw new FrecuenciaInvalidaException();
    }

    const paradas = (dto.paradas ?? []).map(
      (parada) =>
        new ParadaIntermedia(
          parada.ciudad,
          parada.orden,
          parada.minutosDesdeOrigen,
          parada.permiteVenta,
          parada.costoProporcional,
        ),
    );
    frecuencia.establecerParadas(paradas);

    if (!frecuencia.paradasSonValidas()) {
      throw new ParadaInvalidaException();
    }

    // E4: la directa nace activa; un servicio con paradas nace SIEMPRE inactivo,
    // incluso si el DTO trae paradas precargadas. Se activa automáticamente desde
    // la gestión de paradas cuando quedan configuradas en orden (ver GestionarFrecuencias).
    frecuencia.activa = frecuencia.esDirecto;

    return await this.frecuenciaRepo.crear(frecuencia);
  }

  /** D7: una frecuencia por ruta y día; el bus se valida donde ya haya asignaciones diarias. */
  private async validarProgramacionDiaria(
    dto: CrearFrecuenciaDto,
    diasOperacion: readonly string[],
  ): Promise<void> {
    const existentes = (await this.frecuenciaRepo.obtenerPorCooperativa(dto.cooperativaId)) ?? [];
    const conflicto = validarProgramacionDiaria(
      existentes.map((frecuencia) => ({
        identificador: frecuencia.identificadorFrecuencia,
        origen: frecuencia.ciudadOrigen,
        destino: frecuencia.ciudadDestino,
        diasOperacion: frecuencia.diasOperacion,
      })),
      {
        identificador: (dto.identificadorFrecuencia ?? '').trim(),
        origen: (dto.ciudadOrigen ?? '').trim(),
        destino: (dto.ciudadDestino ?? '').trim(),
        diasOperacion,
      },
    );
    if (conflicto) throw new FrecuenciaInvalidaException(conflicto);
  }

  /** Alias en español para mantener compatibilidad con las convenciones del equipo. */
  async ejecutar(dto: CrearFrecuenciaDto): Promise<Frecuencia> {
    return this.execute(dto);
  }
}

// Instancia por defecto lista para ser consumida en la capa de presentación
export const crearFrecuenciaUseCase = new CrearFrecuenciaUseCase(new SupabaseFrecuenciaRepository());
