export interface SeatTypeResponseDTO {
  id: number | string;
  nombre: string;
  colorHex: string;
  precioBase: number;
  descripcion: string;
  estado: boolean;
  /** Recargo porcentual sobre la tarifa base de la frecuencia. */
  recargoPorcentaje: number;
  /** El tipo Normal es la referencia tarifaria y no admite cambios. */
  bloqueado: boolean;
}

export interface CrearTipoAsientoInputDTO {
  nombre: string;
  colorHex: string;
  precioBase?: number;
  descripcion?: string;
  estado?: boolean;
  recargoPorcentaje?: number;
  bloqueado?: boolean;
}

export type ActualizarTipoAsientoInputDTO = Partial<CrearTipoAsientoInputDTO>;

export interface CalcularTarifaInputDTO {
  seatTypeId?: number | string;
  precioBase?: number;
  porcentajeDescuento?: number;
}

export interface ValidarAsignacionInputDTO {
  rutaTipoDirecta: boolean;
  paradaDestinoId: number | string;
  terminalDestinoId: number | string;
}