/**
 * Validación de cédula ecuatoriana reutilizable en los flujos de venta.
 * Acepta cédulas de 10 dígitos (con módulo 10) y RUCs/identificadores de 13.
 */

import { Cedula } from '../../Domain/ValueObjects/Cedula'

export function normalizarCedula(valor: string | number | null | undefined): string {
  return String(valor ?? '').replace(/\D/g, '')
}

export function esCedulaEcuatoriana(valor: string | number | null | undefined): boolean {
  const cedula = normalizarCedula(valor)

  if (/^\d{13}$/.test(cedula)) return true
  if (!/^\d{10}$/.test(cedula)) return false

  try {
    return Cedula.validar(cedula)
  } catch {
    return false
  }
}

export function mensajeCedulaInvalida(valor: string): string {
  const cedula = normalizarCedula(valor)
  if (!cedula) return 'Ingresa la cédula del pasajero antes de continuar.'
  if (cedula.length !== 10 && cedula.length !== 13) {
    return 'La cédula debe tener 10 o 13 dígitos.'
  }
  return 'La cédula ingresada no es válida.'
}
