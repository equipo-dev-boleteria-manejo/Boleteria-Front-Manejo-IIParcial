/**
 * useVistaTema.ts - Color de la vista según la identidad de la sesión.
 *
 * El personal de cooperativa (admin, encargado, oficinista, chofer y ayudante)
 * usa clases que leen las variables CSS publicadas por themeStore. Así las
 * 25 vistas del menú cambian de color en vivo cuando se editan los colores en
 * Perfil de Cooperativa, sin recargar ni reconstruir el bundle.
 *
 * Clientes, invitados y el Superadministrador conservan su paleta genérica
 * (rosado, azul e indigo respectivamente).
 */

import { computed, type ComputedRef } from 'vue'
import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'
import { useAuthStore } from '../Store/authStore'
import { esRolCooperativa, useThemeStore } from '../Store/themeStore'
import { claveTemaUsuario } from '../Utils/coloresPerfil'

export interface TemaVista {
  clave: string
  /** Cabecera principal de la vista. */
  cabecera: string
  antetitulo: string
  descripcion: string
  /** Botón de acción principal. */
  boton: string
  /** Botón o aviso suave del mismo color. */
  botonSuave: string
  chip: string
  foco: string
  acentoTexto: string
  borde: string
  fondo: string
}

/** Paletas fijas para cuentas sin white-label propio. */
const TEMAS: Record<string, TemaVista> = {
  superadmin: {
    clave: 'superadmin',
    cabecera: 'border-indigo-200 bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900',
    antetitulo: 'text-indigo-300',
    descripcion: 'text-indigo-100',
    boton: 'bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700',
    botonSuave: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
    chip: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    foco: 'focus:border-indigo-500 focus:ring-indigo-100',
    acentoTexto: 'text-indigo-700',
    borde: 'border-indigo-200',
    fondo: 'bg-indigo-50',
  },
  cliente: {
    clave: 'cliente',
    cabecera: 'border-rose-200 bg-gradient-to-r from-rose-700 via-fuchsia-700 to-violet-800',
    antetitulo: 'text-rose-200',
    descripcion: 'text-rose-50',
    boton: 'bg-rose-600 text-white shadow-rose-200 hover:bg-rose-700',
    botonSuave: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100',
    chip: 'border-rose-200 bg-rose-50 text-rose-700',
    foco: 'focus:border-rose-500 focus:ring-rose-100',
    acentoTexto: 'text-rose-700',
    borde: 'border-rose-200',
    fondo: 'bg-rose-50',
  },
  invitado: {
    clave: 'invitado',
    cabecera: 'border-sky-200 bg-gradient-to-r from-sky-700 via-blue-700 to-indigo-800',
    antetitulo: 'text-sky-200',
    descripcion: 'text-sky-100',
    boton: 'bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700',
    botonSuave: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100',
    chip: 'border-blue-200 bg-blue-50 text-blue-700',
    foco: 'focus:border-blue-500 focus:ring-blue-100',
    acentoTexto: 'text-blue-700',
    borde: 'border-blue-200',
    fondo: 'bg-blue-50',
  },
}

/**
 * Una sola paleta para TODOS los roles de cooperativa: el color lo decide la
 * cooperativa, no el rol. Las clases `tema-*` están definidas en index.css.
 */
const TEMA_COOPERATIVA: Omit<TemaVista, 'clave'> = {
  cabecera: 'tema-cabecera',
  antetitulo: 'tema-antetitulo',
  descripcion: 'tema-descripcion',
  boton: 'tema-boton text-white',
  botonSuave: 'tema-boton-suave',
  chip: 'tema-chip',
  foco: 'tema-foco',
  acentoTexto: 'tema-acento-texto',
  borde: 'tema-borde',
  fondo: 'tema-fondo',
}

/** Devuelve el tema reactivo de la vista para la cuenta autenticada. */
export function useVistaTema(): ComputedRef<TemaVista> {
  // Algunas vistas se montan en pruebas sin Pinia (o con la sesión simulada).
  // En ese caso se decide por rol, sin dejar de usar el tema de cooperativa.
  let authStore: ReturnType<typeof useAuthStore> | null = null
  let themeStore: ReturnType<typeof useThemeStore> | null = null
  try {
    authStore = useAuthStore()
  } catch {
    authStore = null
  }
  try {
    themeStore = useThemeStore()
  } catch {
    themeStore = null
  }

  const usuario = computed(() => authStore?.user ?? null)

  const usaIdentidadCooperativa = computed(() => {
    if (themeStore) return themeStore.usaIdentidadCooperativa
    const actual = usuario.value
    return !!actual && !esSuperAdmin(actual.email) && esRolCooperativa(actual.rol)
  })

  return computed(() => {
    const clave = claveTemaUsuario(usuario.value)
    if (usaIdentidadCooperativa.value) {
      return { ...TEMA_COOPERATIVA, clave }
    }
    return TEMAS[clave] ?? TEMAS.invitado
  })
}
