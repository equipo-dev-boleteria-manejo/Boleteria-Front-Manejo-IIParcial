/**
 * useCooperativaActual.ts - Contexto de la cooperativa de la sesión.
 *
 * Resuelve la cooperativa activa, detecta al superadministrador y centraliza
 * las reglas de qué roles puede crear cada usuario.
 */

import { computed } from 'vue'
import { useAuthStore } from '../Store/authStore'
import { useOperacionStore } from '../Store/operacionStore'
import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'

export function useCooperativaActual() {
  const authStore = useAuthStore()
  const operacion = useOperacionStore()

  const esSuper = computed(() => esSuperAdmin(authStore.user?.email))

  const cooperativaId = computed(() => {
    const id = authStore.user?.cooperativaId
    // El ID real de la sesión manda aunque todavía no esté en el catálogo local:
    // useOperacionRemota se encarga de registrarlo. Solo se usa la primera
    // cooperativa local cuando la sesión no informa una cooperativa.
    if (typeof id === 'number' && id > 0) return id
    return operacion.cooperativaPorDefecto?.id ?? 1
  })

  const cooperativa = computed(() => operacion.obtenerCooperativa(cooperativaId.value) ?? null)

  /**
   * Roles que el usuario de la sesión puede asignar:
   * - Superadmin: todos (incluye administradores de cooperativa).
   * - Administrador de cooperativa: oficinistas, choferes y clientes de su cooperativa.
   * - Otros: ninguno.
   */
  const rolesPermitidos = computed<string[]>(() => {
    if (esSuper.value) return ['admin', 'encargado', 'ayudante', 'oficinista', 'chofer', 'cliente']
    const rol = (authStore.user?.rol || '').toLowerCase()
    if (rol === 'admin' || rol === 'administrador') {
      return ['oficinista', 'chofer', 'cliente']
    }
    return []
  })

  const puedeGestionarUsuarios = computed(() => rolesPermitidos.value.length > 0)

  return {
    authStore,
    operacion,
    esSuper,
    cooperativaId,
    cooperativa,
    rolesPermitidos,
    puedeGestionarUsuarios,
  }
}
