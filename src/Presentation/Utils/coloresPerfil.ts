/**
 * coloresPerfil.ts - Identidad visual por usuario.
 *
 * El color del panel lateral y del avatar dependen del rol y de una variación
 * determinista del id/correo, así dos cuentas distintas nunca se ven iguales.
 */

import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'

export interface PaletaUsuario {
  clave: string
  sidebarFrom: string
  sidebarTo: string
  glow: string
  acento: string
  acentoTexto: string
  avatarFrom: string
  avatarTo: string
  chipBg: string
  chipBorder: string
  chipText: string
}

interface BasePaleta {
  matiz: number
  saturacion: number
  nombre: string
}

const BASES: Record<string, BasePaleta> = {
  superadmin: { matiz: 245, saturacion: 62, nombre: 'Superadministrador' },
  admin: { matiz: 158, saturacion: 58, nombre: 'Administrador' },
  oficinista: { matiz: 32, saturacion: 82, nombre: 'Oficinista' },
  chofer: { matiz: 198, saturacion: 74, nombre: 'Chofer' },
  cliente: { matiz: 330, saturacion: 66, nombre: 'Cliente' },
}

function hashTexto(valor: string): number {
  let hash = 0
  for (let i = 0; i < valor.length; i += 1) {
    hash = (hash << 5) - hash + valor.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function normalizarRol(valor: string | null | undefined): string {
  const rol = (valor || '').toLowerCase().trim()
  if (rol === 'administrador') return 'admin'
  if (rol === 'usuario final') return 'cliente'
  // El PDF incorpora encargado y ayudante: comparten identidad con
  // oficinista (naranja) y chofer (azul/cyan) respectivamente.
  if (rol === 'encargado') return 'oficinista'
  if (rol === 'ayudante') return 'chofer'
  return rol
}

/** Normaliza `#abc` o `#aabbcc` a `#aabbcc`; si falla, devuelve el respaldo. */
export function normalizarHex(color: string | null | undefined, respaldo: string): string {
  const texto = String(color ?? '').trim()
  const corto = /^#?([0-9a-f]{3})$/i.exec(texto)
  if (corto) {
    return `#${corto[1]
      .split('')
      .map((c) => c + c)
      .join('')}`.toLowerCase()
  }
  const largo = /^#?([0-9a-f]{6})$/i.exec(texto)
  if (largo) return `#${largo[1]}`.toLowerCase()
  return respaldo.toLowerCase()
}

/** Mezcla dos colores hexadecimales. `peso` es la proporción del color `objetivo`. */
export function mezclarHex(color: string, objetivo: string, peso: number): string {
  const base = normalizarHex(color, '#1e40af')
  const otra = normalizarHex(objetivo, '#ffffff')
  const t = Math.min(1, Math.max(0, peso))
  const canales = [1, 3, 5].map((indice) => {
    const a = parseInt(base.slice(indice, indice + 2), 16)
    const b = parseInt(otra.slice(indice, indice + 2), 16)
    return Math.round(a + (b - a) * t)
      .toString(16)
      .padStart(2, '0')
  })
  return `#${canales.join('')}`
}

/** Texto legible (claro/oscuro) para usar sobre un fondo del color indicado. */
export function colorTextoContraste(color: string): string {
  const hex = normalizarHex(color, '#1e40af')
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const lineal = (valor: number) =>
    valor <= 0.03928 ? valor / 12.92 : Math.pow((valor + 0.055) / 1.055, 2.4)
  const luminancia = 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b)
  return luminancia > 0.42 ? '#0f172a' : '#ffffff'
}

/**
 * Paleta del panel lateral derivada de los colores guardados por la cooperativa.
 * Así el menú cambia al instante cuando se editan los colores en el perfil.
 */
export function paletaCooperativa(primario: string, secundario: string): PaletaUsuario {
  const p = normalizarHex(primario, '#1e40af')
  const s = normalizarHex(secundario, '#3b82f6')
  const acento = mezclarHex(s, '#000000', 0.12)
  return {
    clave: 'cooperativa',
    sidebarFrom: mezclarHex(p, '#000000', 0.42),
    sidebarTo: mezclarHex(p, '#000000', 0.72),
    glow: `${s}55`,
    acento,
    acentoTexto: colorTextoContraste(acento),
    avatarFrom: p,
    avatarTo: s,
    chipBg: `${p}66`,
    chipBorder: `${s}88`,
    chipText: '#ffffff',
  }
}

export function claveTemaUsuario(usuario?: {
  id?: string
  email?: string | null
  rol?: string | null
} | null): string {
  if (!usuario) return 'invitado'
  if (esSuperAdmin(usuario.email)) return 'superadmin'
  const rol = normalizarRol(usuario.rol)
  if (rol in BASES) return rol
  return 'cliente'
}

/** Devuelve una paleta estable para la cuenta indicada. */
export function temaUsuario(usuario?: {
  id?: string
  email?: string | null
  rol?: string | null
} | null): PaletaUsuario {
  const clave = claveTemaUsuario(usuario)
  const base = BASES[clave] ?? BASES.cliente
  const semilla = usuario?.id || usuario?.email || 'invitado'
  const hash = hashTexto(`${clave}:${semilla}`)
  const desplazamiento = hash % 17 - 8
  const matiz = (base.matiz + desplazamiento + 360) % 360
  const matizAvatar = (matiz + 28 + (hash % 23)) % 360
  const s = base.saturacion

  return {
    clave,
    sidebarFrom: `hsl(${matiz} ${s}% 22%)`,
    sidebarTo: `hsl(${(matiz + 14) % 360} ${s - 6}% 10%)`,
    glow: `hsl(${(matiz + 28) % 360} ${s + 12}% 58% / 0.26)`,
    acento: `hsl(${matiz} ${s + 14}% 64%)`,
    acentoTexto: `hsl(${matiz} ${s}% 10%)`,
    avatarFrom: `hsl(${matizAvatar} ${s + 8}% 58%)`,
    avatarTo: `hsl(${(matizAvatar + 36) % 360} ${s}% 40%)`,
    chipBg: `hsl(${matiz} ${s}% 28% / 0.55)`,
    chipBorder: `hsl(${matiz} ${s + 10}% 68% / 0.35)`,
    chipText: `hsl(${matiz} 92% 86%)`,
  }
}
