/**
 * SeatType.ts - Entidad de Dominio para Tipos de Asiento y Tarifas
 */

import {
  PrecioNegativoException,
  ColorHexInvalidoException,
} from '../Exceptions/SeatTypeException';

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

export class SeatType {
  public id?: number;
  public createdAt?: Date;
  public updatedAt?: Date;

  constructor(
    public nombre: string,
    public colorHex: string,
    public precioBase: number,
    public descripcion?: string,
    public estado: boolean = true,
    // Parámetros nuevos al final: las llamadas existentes siguen siendo válidas.
    public recargoPorcentaje: number = 0,
    public bloqueado: boolean = false,
  ) {}

  esValido(): boolean {
    return (
      Boolean(this.nombre && this.nombre.trim().length >= 3) &&
      this.validarColorHex(this.colorHex) &&
      this.precioBase >= 0 &&
      Number.isFinite(this.recargoPorcentaje) &&
      this.recargoPorcentaje >= 0
    );
  }

  /** Precio final de este tipo sobre una tarifa base de la frecuencia. */
  precioConRecargo(tarifaBase: number): number {
    const base = Number.isFinite(tarifaBase) ? tarifaBase : 0;
    return Math.round(base * (1 + this.recargoPorcentaje / 100) * 100) / 100;
  }

  /** El tipo Normal es la referencia tarifaria y no admite cambios de recargo. */
  esEditable(): boolean {
    return !this.bloqueado;
  }

  actualizarRecargo(nuevoRecargo: number): void {
    if (this.bloqueado) {
      throw new Error(`El tipo ${this.nombre} es la tarifa base y no puede modificarse.`);
    }
    if (!Number.isFinite(nuevoRecargo) || nuevoRecargo < 0) {
      throw new Error('El recargo porcentaje debe ser un número mayor o igual a cero.');
    }
    this.recargoPorcentaje = nuevoRecargo;
    this.updatedAt = new Date();
  }

  validarColorHex(color: string): boolean {
    return HEX_REGEX.test(color.trim());
  }

  actualizarPrecio(nuevoPrecio: number): void {
    if (nuevoPrecio < 0) {
      throw new PrecioNegativoException();
    }
    this.precioBase = nuevoPrecio;
    this.updatedAt = new Date();
  }

  actualizarColor(nuevoColor: string): void {
    if (!this.validarColorHex(nuevoColor)) {
      throw new ColorHexInvalidoException(nuevoColor);
    }
    this.colorHex = nuevoColor.trim();
    this.updatedAt = new Date();
  }

  desactivar(): void {
    this.estado = false;
    this.updatedAt = new Date();
  }

  activar(): void {
    this.estado = true;
    this.updatedAt = new Date();
  }

  estaActivo(): boolean {
    return this.estado;
  }
}

export class SeatTypeFactory {
  static crearNormal(): SeatType {
    return new SeatType(
      'Normal',
      '#3498db',
      10.0,
      'Asiento clásico estándar',
      true,
      0,
      true,
    );
  }

  static crearVIP(): SeatType {
    return new SeatType(
      'VIP',
      '#e74c3c',
      15.0,
      'Asiento VIP con reclinación superior',
      true,
      30,
    );
  }

  static crearEjecutivo(): SeatType {
    return new SeatType(
      'Ejecutivo',
      '#f39c12',
      12.5,
      'Asiento semi-cama ejecutivo',
      true,
      15,
    );
  }
}
