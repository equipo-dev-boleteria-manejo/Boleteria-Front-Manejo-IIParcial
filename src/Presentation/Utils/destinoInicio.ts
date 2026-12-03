/**
 * destinoInicio.ts - Destino por defecto y validación de redirecciones post-login.
 *
 * El Superadministrador solo gestiona cooperativas y catálogos globales,
 * por lo que su pantalla de entrada es el registro de cooperativas.
 * El administrador de cooperativa entra por el perfil de su cooperativa.
 * El cliente entra directamente a comprar boletos, que es su vista principal.
 * El resto de roles entra a su dashboard, que ya muestra información propia.
 */

import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'

export interface DestinoLoginContexto {
  email?: string | null
  rol?: string | null
}

interface RutaResuelta {
  path: string
  meta?: {
    public?: boolean
    roles?: string[]
    superadmin?: boolean
  }
}

/** Marca usada por el login cuando viene de la búsqueda pública (/buscar). */
export const CONTEXTO_BUSQUEDA_PUBLICA = 'busqueda-publica'

const RUTA_BUSQUEDA = '/buscar'

function esRutaBusqueda(ruta: string): boolean {
  const normalizada = ruta.split(/[?#]/)[0] || ''
  return normalizada === RUTA_BUSQUEDA || normalizada.startsWith(`${RUTA_BUSQUEDA}/`)
}

const CLAVES_BUSQUEDA = [
  'origen',
  'destino',
  'fecha',
  'pasajeros',
  'cooperativa',
  'tipoAsiento',
  'marcaChasis',
  'marcaCarroceria',
  'tipoViaje',
] as const

/** Normalización canónica de roles compartida por router, menú y vistas. */
export function normalizeRole(valor: string | null | undefined): string {
  const normalizado = (valor || '').toLowerCase().trim()
  if (normalizado === 'administrador') return 'admin'
  if (normalizado === 'usuario final') return 'cliente'
  return normalizado
}

/** Alias conservado para los consumidores existentes de este módulo. */
export const normalizarRolDestino = normalizeRole

export function destinoInicioSesion(email?: string | null, rol?: string | null): string {
  if (esSuperAdmin(email)) return '/admin/cooperativas'
  // El administrador de cooperativa no tiene Dashboard en su menú: entra por
  // el perfil de su cooperativa, que es el primer módulo de configuración.
  if (normalizarRolDestino(rol) === 'admin') return '/admin/perfil'
  // Para el cliente, "Mi panel" es la compra de boletos; no un dashboard genérico.
  if (normalizarRolDestino(rol) === 'cliente') return '/cliente/comprar-boleto'
  return '/dashboard'
}

/** Construye la query del login conservando la búsqueda hecha sin sesión. */
export function consultaLoginDesdeBusqueda(
  parametros: Record<string, string | number | undefined | null>,
): Record<string, string> {
  const consulta: Record<string, string> = { contexto: CONTEXTO_BUSQUEDA_PUBLICA }
  for (const clave of CLAVES_BUSQUEDA) {
    const valor = parametros[clave]
    if (valor === undefined || valor === null) continue
    const texto = String(valor).trim()
    if (texto) consulta[clave] = texto
  }
  return consulta
}

export function esBusquedaPublica(consulta: Record<string, unknown>): boolean {
  return consulta.contexto === CONTEXTO_BUSQUEDA_PUBLICA
}

/**
 * El login iniciado desde /buscar nunca debe devolver a la bús pública.
 * Cada rol entra a su vista; el cliente además recupera los filtros de la
 * búsqueda previa en /cliente/comprar-boleto.
 */
export function destinoDesdeBusquedaPublica(
  consulta: Record<string, unknown>,
  contexto: DestinoLoginContexto,
): string {
  const destino = destinoInicioSesion(contexto.email, contexto.rol)
  if (destino !== '/cliente/comprar-boleto') return destino

  const parametros = new URLSearchParams()
  for (const clave of CLAVES_BUSQUEDA) {
    const valor = consulta[clave]
    if (typeof valor === 'string' && valor.trim()) parametros.set(clave, valor.trim())
  }
  const sufijo = parametros.toString()
  return sufijo ? `${destino}?${sufijo}` : destino
}

/**
 * Resuelve el destino usando toda la query del login.
 * Un `redirect` a /buscar se ignora cuando la marca de búsqueda pública está
 * presente: el usuario debe caer en su panel, no en la página que vio antes.
 */
export function destinoTrasAutenticacionDesdeLogin(
  consulta: Record<string, unknown>,
  contexto: DestinoLoginContexto,
  resolver?: (ruta: string) => RutaResuelta | null,
): string {
  if (esBusquedaPublica(consulta)) {
    return destinoDesdeBusquedaPublica(consulta, contexto)
  }
  return destinoTrasAutenticacion(consulta.redirect, contexto, resolver)
}

/**
 * Resuelve el destino después de autenticarse.
 *
 * - Sin `redirect`, o con uno inválido, se usa el destino del rol.
 * - Un `redirect` solo se respeta si apunta a una ruta interna conocida
 *   permitida para el rol (por ejemplo volver a los resultados de búsqueda).
 * - Nunca se permite volver a `/login` ni saltar a rutas de otro rol.
 */
export function destinoTrasAutenticacion(
  redirect: unknown,
  contexto: DestinoLoginContexto,
  resolver?: (ruta: string) => RutaResuelta | null,
): string {
  const destinoRol = destinoInicioSesion(contexto.email, contexto.rol)
  if (typeof redirect !== 'string' || !redirect.startsWith('/') || redirect.startsWith('//')) {
    return destinoRol
  }

  const [ruta] = redirect.split(/[?#]/)
  // La búsqueda pública es el punto de partida, nunca el destino tras login.
  // Aunque se pierda la marca de contexto, un redirect a /buscar se descarta.
  if (!ruta || ruta === '/login' || esRutaBusqueda(ruta)) return destinoRol

  if (resolver) {
    const resuelta = resolver(redirect)
    if (!resuelta || !resuelta.path || resuelta.path === '/login' || esRutaBusqueda(resuelta.path)) {
      return destinoRol
    }

    const meta = resuelta.meta ?? {}
    const esSuper = esSuperAdmin(contexto.email)
    if (meta.superadmin && !esSuper) return destinoRol

    const roles = (meta.roles ?? []).map(normalizarRolDestino)
    if (roles.length) {
      const rol = normalizarRolDestino(contexto.rol)
      if (!rol || !roles.includes(rol)) return destinoRol
    }
  }

  return redirect
}
