/**
 * useMarca.ts - Identidad visual según el tipo de usuario.
 *
 * El Superadministrador gestiona TODAS las cooperativas, por lo que no tiene
 * una identidad propia editable: usa la marca genérica del sistema, igual que
 * clientes e invitados. Solo el personal vinculado a una cooperativa
 * (administrador, encargado, oficinista, chofer y ayudante) usa el white-label
 * de themeStore.
 */

import { computed, reactive } from 'vue'
import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'
import { useAuthStore } from '../Store/authStore'
import { useThemeStore } from '../Store/themeStore'

export const NOMBRE_SISTEMA = 'Boletería Front'
export const COLOR_SISTEMA_PRIMARIO = '#1e40af'
export const COLOR_SISTEMA_SECUNDARIO = '#3b82f6'

export function useMarca() {
  const authStore = useAuthStore()
  const themeStore = useThemeStore()

  const rol = computed(() => String(authStore.role || '').toLowerCase().trim())
  const esSuperSesion = computed(
    () => authStore.isAuthenticated && esSuperAdmin(authStore.user?.email),
  )

  const usaIdentidadCooperativa = computed(() => {
    if (!authStore.isAuthenticated) return false
    if (esSuperSesion.value) return false
    if (rol.value === 'cliente' || rol.value === 'usuario final') return false
    return ['admin', 'administrador', 'encargado', 'oficinista', 'chofer', 'ayudante'].includes(rol.value)
  })

  const nombre = computed(() =>
    usaIdentidadCooperativa.value ? themeStore.nombre || NOMBRE_SISTEMA : NOMBRE_SISTEMA,
  )

  const logoUrl = computed(() => (usaIdentidadCooperativa.value ? themeStore.logoUrl : ''))

  const colorPrimario = computed(() =>
    usaIdentidadCooperativa.value ? themeStore.colorPrimario : COLOR_SISTEMA_PRIMARIO,
  )

  const colorSecundario = computed(() =>
    usaIdentidadCooperativa.value ? themeStore.colorSecundario : COLOR_SISTEMA_SECUNDARIO,
  )

  const subtitulo = computed(() =>
    usaIdentidadCooperativa.value
      ? 'Cooperativa de transporte'
      : 'Cooperativas de Transporte del Ecuador',
  )

  // reactive() desenvuelve los computed refs, de modo que las plantillas puedan
  // usar `marca.nombre` directamente (sin .value) y no falle el renderizado.
  return reactive({
    nombre,
    logoUrl,
    colorPrimario,
    colorSecundario,
    subtitulo,
    usaIdentidadCooperativa,
  })
}
