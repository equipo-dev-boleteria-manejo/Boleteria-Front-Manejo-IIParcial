import type { InjectionKey } from 'vue'

/**
 * Acción provista por la vista que contiene el flujo de compra para cerrar el
 * comprobante, limpiar la selección y volver al buscador.
 */
export const REINICIO_COMPRA: InjectionKey<() => void | Promise<void>> = Symbol('reinicio-compra')
