/**
 * ecuador.ts - Adaptador tipado del catálogo geográfico base del Ecuador.
 *
 * Los datos viven en `ecuador.json` para que puedan editarse como JSON y
 * reutilizarse en la precarga SQL de Supabase. Este archivo solo expone el
 * arreglo tipado y la utilidad de formato, de modo que no cambian los imports
 * de la aplicación.
 */

import catalogo from './ecuador.json'

export interface ProvinciaEcuador {
  id: string
  nombre: string
  cantones: string[]
}

export const PROVINCIAS_ECUADOR: ProvinciaEcuador[] = catalogo

export function etiquetaUbicacion(provincia?: string, canton?: string): string {
  const partes = [provincia, canton].filter(Boolean)
  return partes.length ? partes.join(' - ') : 'Sin ubicación'
}
