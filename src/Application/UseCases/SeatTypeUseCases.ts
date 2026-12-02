import { ISeatTypeRepository } from '../../Domain/Repositories/ISeatTypeRepository';
import { SeatType } from '../../Domain/Entities/SeatType';
import { ValidarAsignacionAsiento } from '../../Domain/Services/ValidarAsignacionAsiento';
import { 
  PrecioNegativoException, 
  PorcentajeDescuentoInvalidoException, 
  SeatTypeNoEncontradoException 
} from '../../Domain/Exceptions/SeatTypeException';
import {
  ActualizarTipoAsientoInputDTO,
  CalcularTarifaInputDTO,
  CrearTipoAsientoInputDTO,
  SeatTypeResponseDTO,
  ValidarAsignacionInputDTO,
} from '../Dtos/SeatTypeDTOs';

export class SeatTypeUseCases {
  constructor(private readonly seatTypeRepository: ISeatTypeRepository) {}

  private mapear(tipo: SeatType): SeatTypeResponseDTO {
    const normal = String(tipo.nombre ?? '').trim().toLowerCase() === 'normal';
    return {
      id: tipo.id ?? 0,
      nombre: tipo.nombre,
      colorHex: tipo.colorHex || '#3498db',
      precioBase: Number(tipo.precioBase ?? 0),
      descripcion: tipo.descripcion ?? '',
      estado: Boolean(tipo.estado),
      recargoPorcentaje: normal ? 0 : Math.max(0, Number(tipo.recargoPorcentaje ?? 0) || 0),
      bloqueado: normal || tipo.bloqueado === true,
    };
  }

  private idNumerico(id: number | string): number {
    const valor = typeof id === 'number' ? id : Number(id);
    if (!Number.isFinite(valor)) {
      throw new SeatTypeNoEncontradoException(id);
    }
    return valor;
  }

  /**
   * Obtiene los tipos de asientos activos mapeados con tipado fuerte de Dominio
   */
  async obtenerTiposAsiento(): Promise<SeatTypeResponseDTO[]> {
    const tipos = await this.seatTypeRepository.obtenerActivos();
    return tipos.map((tipo: SeatType) => this.mapear(tipo));
  }

  /** Alta de un tipo de asiento en el catálogo de Supabase. */
  async crearTipoAsiento(datos: CrearTipoAsientoInputDTO): Promise<SeatTypeResponseDTO> {
    const nuevo = new SeatType(
      datos.nombre,
      datos.colorHex,
      datos.precioBase ?? 0,
      datos.descripcion,
      datos.estado ?? true,
      datos.recargoPorcentaje ?? 0,
      datos.bloqueado ?? false,
    );
    return this.mapear(await this.seatTypeRepository.crear(nuevo));
  }

  /** Actualiza color, recargo, descripción o estado de un tipo existente. */
  async actualizarTipoAsiento(
    id: number | string,
    cambios: ActualizarTipoAsientoInputDTO,
  ): Promise<SeatTypeResponseDTO> {
    const datos: Partial<SeatType> = {};
    if (cambios.nombre !== undefined) datos.nombre = cambios.nombre;
    if (cambios.colorHex !== undefined) datos.colorHex = cambios.colorHex;
    if (cambios.precioBase !== undefined) datos.precioBase = cambios.precioBase;
    if (cambios.descripcion !== undefined) datos.descripcion = cambios.descripcion;
    if (cambios.estado !== undefined) datos.estado = cambios.estado;
    if (cambios.recargoPorcentaje !== undefined) datos.recargoPorcentaje = cambios.recargoPorcentaje;
    if (cambios.bloqueado !== undefined) datos.bloqueado = cambios.bloqueado;

    return this.mapear(await this.seatTypeRepository.actualizar(this.idNumerico(id), datos));
  }

  /** Baja lógica: el repositorio deja el tipo inactivo en `SeatTypes`. */
  async eliminarTipoAsiento(id: number | string): Promise<void> {
    await this.seatTypeRepository.eliminar(this.idNumerico(id));
  }

  /**
   * Calcula la tarifa consultando el catálogo por ID o aplicando el precio base provisto
   */
  async calcularTarifaAsiento(input: CalcularTarifaInputDTO): Promise<number> {
    let basePrice = input.precioBase;

    // Si se envía seatTypeId, se consulta el precio base directo del catálogo
    if (input.seatTypeId !== undefined && input.seatTypeId !== null) {
      const idSearch = typeof input.seatTypeId === 'number' ? input.seatTypeId : String(input.seatTypeId);
      const seatType = await this.seatTypeRepository.obtenerPorId(idSearch as any);
      if (!seatType) {
        throw new SeatTypeNoEncontradoException(input.seatTypeId);
      }
      basePrice = seatType.precioBase;
    }

    if (basePrice === undefined || basePrice < 0) {
      throw new PrecioNegativoException();
    }

    const descuento = input.porcentajeDescuento ?? 0;
    if (descuento < 0 || descuento > 100) {
      throw new PorcentajeDescuentoInvalidoException();
    }

    return basePrice - (basePrice * descuento) / 100;
  }

  /**
   * Valida la regla de asignación de paradas intermedias vs terminal
   */
  validarAsignacionAsiento(input: ValidarAsignacionInputDTO): void {
    ValidarAsignacionAsiento.validar({
      rutaTipoDirecta: input.rutaTipoDirecta,
      paradaDestinoId: input.paradaDestinoId,
      terminalDestinoId: input.terminalDestinoId,
    });
  }
}