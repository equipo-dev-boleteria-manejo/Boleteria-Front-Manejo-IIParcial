/**
 * themeStore.ts - Identidad visual white-label de la cooperativa activa.
 *
 * Aplica los colores, el nombre y el logo de la cooperativa como variables
 * CSS globales para que Cooperativa, Encargado, Oficinista, Chofer y Ayudante
 * compartan la misma identidad sin duplicar estilos.
 *
 * Clientes, invitados y el Superadministrador conservan la paleta genérica
 * azul del sistema: el Superadmin administra TODAS las cooperativas y no tiene
 * una identidad propia editable.
 */

import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'
import type {
	RedesCooperativa,
	SoporteCooperativa,
} from '../../Domain/Entities/Operacion'
import { mezclarHex, normalizarHex } from '../Utils/coloresPerfil'
import { useAuthStore } from './authStore'
import { useOperacionStore } from './operacionStore'

export type { RedesCooperativa, SoporteCooperativa } from '../../Domain/Entities/Operacion'

export const COLOR_TEMA_GENERICO_PRIMARIO = '#1e40af'
export const COLOR_TEMA_GENERICO_SECUNDARIO = '#3b82f6'

export const ROLES_COOPERATIVA = [
  'admin',
  'administrador',
  'encargado',
  'oficinista',
  'chofer',
  'ayudante',
] as const

/** Roles que deben ver la identidad white-label de su cooperativa. */
export function esRolCooperativa(rol: string | null | undefined): boolean {
  const normalizado = String(rol ?? '').toLowerCase().trim()
  return (ROLES_COOPERATIVA as readonly string[]).includes(normalizado)
}

export interface DatosRedesSoporte {
  redes?: Partial<RedesCooperativa>
  soporte?: Partial<SoporteCooperativa>
}

const redesVacias = (): RedesCooperativa => ({ facebook: '', instagram: '', x: '', web: '' })
const soporteVacio = (): SoporteCooperativa => ({ email: '', telefono: '' })

/** Combina la cache anterior con los datos persistidos en la cooperativa. */
function combinarRedes(
  base: RedesCooperativa,
  cambios?: Partial<RedesCooperativa> | null,
): RedesCooperativa {
  return {
    facebook: cambios?.facebook ?? base.facebook,
    instagram: cambios?.instagram ?? base.instagram,
    x: cambios?.x ?? base.x,
    web: cambios?.web ?? base.web,
  }
}

function combinarSoporte(
  base: SoporteCooperativa,
  cambios?: Partial<SoporteCooperativa> | null,
): SoporteCooperativa {
  return {
    email: cambios?.email ?? base.email,
    telefono: cambios?.telefono ?? base.telefono,
  }
}

export const useThemeStore = defineStore('theme', () => {
  const operacion = useOperacionStore()
  const authStore = useAuthStore()
  const cooperativaActivaId = ref<number>(operacion.cooperativaPorDefecto?.id ?? 1)

  /**
   * Compatibilidad con la versión anterior del store: si una cooperativa todavía
   * no existe en `operacion.cooperativas`, sus datos se conservan aquí y se
   * migran al perfil en cuanto se guardan.
   */
  const identidadPorCooperativa = reactive<
    Record<number, { redes: RedesCooperativa; soporte: SoporteCooperativa }>
  >({})

  const cooperativa = computed(
    () =>
      operacion.obtenerCooperativa(cooperativaActivaId.value) ??
      operacion.cooperativaPorDefecto ??
      null,
  )

  const usaIdentidadCooperativa = computed(() => {
    if (!authStore.isAuthenticated) return false
    if (esSuperAdmin(authStore.user?.email)) return false
    return esRolCooperativa(authStore.user?.rol)
  })

  const colorPrimario = computed(() => cooperativa.value?.colorPrimario || COLOR_TEMA_GENERICO_PRIMARIO)
  const colorSecundario = computed(
    () => cooperativa.value?.colorSecundario || COLOR_TEMA_GENERICO_SECUNDARIO,
  )
  const nombre = computed(() => cooperativa.value?.nombre || 'Boletería Front')
  const logoUrl = computed(() => cooperativa.value?.logoUrl || '')

  const redes = computed<RedesCooperativa>(() => {
    const id = cooperativaActivaId.value
    const guardadas = operacion.obtenerCooperativa(id)?.redes
    return combinarRedes(identidadPorCooperativa[id]?.redes ?? redesVacias(), guardadas)
  })

  const soporte = computed<SoporteCooperativa>(() => {
    const id = cooperativaActivaId.value
    const guardado = operacion.obtenerCooperativa(id)?.soporte
    return combinarSoporte(identidadPorCooperativa[id]?.soporte ?? soporteVacio(), guardado)
  })

  function activarCooperativa(id: number): void {
    cooperativaActivaId.value = id
  }

  /** Guarda redes y soporte en el perfil persistido de la cooperativa. */
  function guardarDatosContacto(id: number, datos: DatosRedesSoporte): void {
    const actual = identidadPorCooperativa[id] ?? {
      redes: redesVacias(),
      soporte: soporteVacio(),
    }
    const perfil = operacion.obtenerCooperativa(id)
    const redesNuevas = combinarRedes(
      combinarRedes(actual.redes, perfil?.redes),
      datos.redes,
    )
    const soporteNuevo = combinarSoporte(
      combinarSoporte(actual.soporte, perfil?.soporte),
      datos.soporte,
    )

    identidadPorCooperativa[id] = { redes: redesNuevas, soporte: soporteNuevo }
    if (perfil) {
      operacion.actualizarCooperativa(id, {
        redes: redesNuevas,
        soporte: soporteNuevo,
      })
    }
  }

  /** Colores efectivos: genéricos para invitado/cliente/superadmin. */
  function aplicarTema(): void {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const primario = normalizarHex(
      usaIdentidadCooperativa.value ? colorPrimario.value : COLOR_TEMA_GENERICO_PRIMARIO,
      COLOR_TEMA_GENERICO_PRIMARIO,
    )
    const secundario = normalizarHex(
      usaIdentidadCooperativa.value ? colorSecundario.value : COLOR_TEMA_GENERICO_SECUNDARIO,
      COLOR_TEMA_GENERICO_SECUNDARIO,
    )
    root.style.setProperty('--color-primario', primario)
    root.style.setProperty('--color-secundario', secundario)
    root.style.setProperty('--color-primario-suave', `${primario}1a`)
    root.style.setProperty('--color-secundario-suave', `${secundario}1a`)
    root.style.setProperty('--color-primario-claro', mezclarHex(primario, '#ffffff', 0.72))
    root.style.setProperty('--color-secundario-claro', mezclarHex(secundario, '#ffffff', 0.68))
    root.style.setProperty('--color-primario-oscuro', mezclarHex(primario, '#000000', 0.22))
    root.style.setProperty('--color-secundario-oscuro', mezclarHex(secundario, '#000000', 0.18))
  }

  watch([colorPrimario, colorSecundario, nombre, usaIdentidadCooperativa], aplicarTema, {
    immediate: true,
  })

  return {
    cooperativaActivaId,
    cooperativa,
    colorPrimario,
    colorSecundario,
    nombre,
    logoUrl,
    redes,
    soporte,
    usaIdentidadCooperativa,
    activarCooperativa,
    guardarDatosContacto,
    aplicarTema,
  }
})
