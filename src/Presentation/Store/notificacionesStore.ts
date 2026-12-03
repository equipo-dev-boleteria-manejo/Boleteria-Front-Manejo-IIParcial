/**
 * notificacionesStore.ts - Centro de notificaciones por cuenta.
 *
 * Persiste en Supabase cuando hay sesión/configuración disponible y usa
 * localStorage como caché/fallback para resiliencia offline.
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabaseConfigurado } from '../Utils/configuracion'
import { claveTemaUsuario } from '../Utils/coloresPerfil'
import { destinoInicioSesion } from '../Utils/destinoInicio'
import { notificacionesService } from '../../Infrastructure/Services/NotificacionesService'

export type TipoNotificacion = 'compra' | 'pago' | 'perfil' | 'sistema' | 'recordatorio'

export interface Notificacion {
  id: string
  titulo: string
  mensaje: string
  tipo: TipoNotificacion
  fecha: string
  leida: boolean
  ruta?: string
}

export interface NuevaNotificacion {
  titulo: string
  mensaje: string
  tipo?: TipoNotificacion
  ruta?: string
  fecha?: string
}

const STORAGE_KEY = 'boleteria_notificaciones_por_usuario'

function claveUsuario(usuario?: { id?: string; email?: string | null } | null): string {
  return usuario?.id || usuario?.email || 'invitado'
}

function idUnico(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `not-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}

function leerTodo(): Record<string, Notificacion[]> {
  if (typeof window === 'undefined' || !window.localStorage) return {}
  try {
    const crudo = window.localStorage.getItem(STORAGE_KEY)
    const parseado = crudo ? JSON.parse(crudo) : {}
    return parseado && typeof parseado === 'object' ? parseado : {}
  } catch {
    return {}
  }
}

function escribirTodo(datos: Record<string, Notificacion[]>): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos))
  } catch {
    // Sin almacenamiento las notificaciones siguen funcionando en memoria.
  }
}

function crearNotificacion(data: NuevaNotificacion): Notificacion {
  return {
    id: idUnico(),
    titulo: data.titulo,
    mensaje: data.mensaje,
    tipo: data.tipo ?? 'sistema',
    fecha: data.fecha ?? new Date().toISOString(),
    leida: false,
    ruta: data.ruta,
  }
}

interface UsuarioNotificable {
  id?: string
  email?: string | null
  rol?: string | null
}

/** Avisos de bienvenida acordes al rol: nunca se ofrecen reservas o tarjetas a operativos. */
function notificacionesIniciales(usuario?: UsuarioNotificable | null): Notificacion[] {
  const ahora = Date.now()
  const hace = (horas: number) => new Date(ahora - horas * 60 * 60 * 1000).toISOString()
  const rol = claveTemaUsuario(usuario)
  const inicio = destinoInicioSesion(usuario?.email, usuario?.rol)

  const porRol: Record<string, Array<Pick<NuevaNotificacion, 'titulo' | 'mensaje' | 'tipo' | 'ruta'>>> = {
    cliente: [
      { titulo: 'Métodos de pago listos', mensaje: 'Revisa tus tarjetas guardadas para agilizar tu próxima compra.', tipo: 'pago', ruta: '/cliente/metodos-pago' },
      { titulo: 'Consejo para tu viaje', mensaje: 'Llega 30 minutos antes de la salida y ten tu cédula a la mano.', tipo: 'recordatorio', ruta: '/cliente/mis-boletos' },
    ],
    chofer: [
      { titulo: 'Tienes rutas asignadas', mensaje: 'Revisa tus frecuencias y horarios antes de iniciar el turno.', tipo: 'recordatorio', ruta: '/chofer/mis-rutas' },
      { titulo: 'Control de abordaje listo', mensaje: 'Valida el QR de cada pasajero antes del despacho.', tipo: 'sistema', ruta: '/chofer/validar-qr' },
    ],
    oficinista: [
      { titulo: 'Transferencias por aprobar', mensaje: 'Revisa los comprobantes pendientes de validación.', tipo: 'pago', ruta: '/oficinista/aprobar-pagos' },
      { titulo: 'Turno de ventanilla', mensaje: 'La emisión de boletos está lista para tu jornada.', tipo: 'sistema', ruta: '/oficinista/venta-boletos' },
    ],
    admin: [
      { titulo: 'Revisa tu cooperativa', mensaje: 'Confirma logo, colores y datos de contacto de tu operación.', tipo: 'sistema', ruta: '/admin/perfil' },
      { titulo: 'Frecuencias activas', mensaje: 'Verifica rutas, tarifas y horarios publicados.', tipo: 'recordatorio', ruta: '/admin/frecuencias' },
    ],
    superadmin: [
      { titulo: 'Cooperativas registradas', mensaje: 'Consulta el panorama global de cooperativas del sistema.', tipo: 'sistema', ruta: '/admin/cooperativas' },
      { titulo: 'Catálogos globales', mensaje: 'Administra marcas de buses, provincias y ciudades.', tipo: 'recordatorio', ruta: '/admin/marcas' },
    ],
  }

  const mensajes = porRol[rol] ?? porRol.cliente
  return [
    crearNotificacion({
      titulo: '¡Bienvenido/a a tu panel!',
      mensaje: 'Tus accesos y avisos están listos según tu rol en el sistema.',
      tipo: 'sistema',
      ruta: inicio,
      fecha: hace(2),
    }),
    crearNotificacion({ ...mensajes[0], fecha: hace(26) }),
    crearNotificacion({ ...mensajes[1], fecha: hace(52) }),
  ]
}

export function formatearFechaNotificacion(fecha: string): string {
  const fechaDate = new Date(fecha)
  if (Number.isNaN(fechaDate.getTime())) return 'Fecha desconocida'
  const minutos = Math.floor((Date.now() - fechaDate.getTime()) / 60000)
  if (minutos < 1) return 'Ahora mismo'
  if (minutos < 60) return `Hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `Hace ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias < 7) return `Hace ${dias} d`
  return fechaDate.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const useNotificacionesStore = defineStore('notificaciones', () => {
  const items = ref<Notificacion[]>([])
  const usuarioClave = ref<string>('invitado')
  const usuarioIdActual = ref<string | null>(null)
  const cargando = ref(false)

  const total = computed(() => items.value.length)
  const noLeidas = computed(() => items.value.filter((item) => !item.leida))
  const totalNoLeidas = computed(() => noLeidas.value.length)

  function persistirCache(): void {
    const todo = leerTodo()
    todo[usuarioClave.value] = items.value
    escribirTodo(todo)
  }

  function puedeUsarSupabase(): boolean {
    return supabaseConfigurado && Boolean(usuarioIdActual.value)
  }

  async function sincronizarIniciales(usuario?: UsuarioNotificable | null): Promise<void> {
    if (!puedeUsarSupabase() || !usuarioIdActual.value) return
    const iniciales = notificacionesIniciales(usuario)
    const creadas: Notificacion[] = []
    for (const item of iniciales) {
      try {
        const creada = await notificacionesService.crear(usuarioIdActual.value, item)
        creadas.push(creada)
      } catch {
        creadas.push(item)
      }
    }
    items.value = creadas
    persistirCache()
  }

  async function cargar(usuario?: UsuarioNotificable | null): Promise<void> {
    const clave = claveUsuario(usuario)
    if (usuarioClave.value === clave && items.value.length) return

    usuarioClave.value = clave
    usuarioIdActual.value = usuario?.id ?? null

    const guardadas = leerTodo()[clave]
    if (Array.isArray(guardadas) && guardadas.length) {
      items.value = guardadas.map((item) => ({ ...item, leida: Boolean(item.leida) }))
    } else {
      // Semilla local inmediata para que la UI y los tests tengan estado estable.
      items.value = notificacionesIniciales(usuario)
      persistirCache()
    }

    if (!puedeUsarSupabase() || !usuarioIdActual.value) return

    cargando.value = true
    try {
      const remotas = await notificacionesService.listar(usuarioIdActual.value)
      if (remotas.length) {
        items.value = remotas
      } else {
        // Primera carga con Supabase: subir semilla local.
        const migradas: Notificacion[] = []
        for (const item of items.value) {
          try {
            const creada = await notificacionesService.crear(usuarioIdActual.value, item)
            migradas.push(creada)
          } catch {
            migradas.push(item)
          }
        }
        items.value = migradas
      }
      persistirCache()
    } catch {
      // Mantener estado local/caché si Supabase no está disponible.
    } finally {
      cargando.value = false
    }
  }

  function crear(data: NuevaNotificacion): Notificacion {
    const optimista = crearNotificacion(data)
    items.value = [optimista, ...items.value]
    persistirCache()

    if (puedeUsarSupabase() && usuarioIdActual.value) {
      void notificacionesService.crear(usuarioIdActual.value, data)
        .then((creada) => {
          items.value = items.value.map((item) => (item.id === optimista.id ? creada : item))
          persistirCache()
        })
        .catch(() => {
          // mantener versión optimista en caché
        })
    }
    return optimista
  }

  function marcarLeida(id: string): void {
    items.value = items.value.map((item) => (item.id === id ? { ...item, leida: true } : item))
    persistirCache()
    if (puedeUsarSupabase() && usuarioIdActual.value) {
      void notificacionesService.marcarLeida(usuarioIdActual.value, id).catch(() => {})
    }
  }

  function marcarTodas(): void {
    items.value = items.value.map((item) => ({ ...item, leida: true }))
    persistirCache()
    if (puedeUsarSupabase() && usuarioIdActual.value) {
      void notificacionesService.marcarTodas(usuarioIdActual.value).catch(() => {})
    }
  }

  function eliminar(id: string): void {
    items.value = items.value.filter((item) => item.id !== id)
    persistirCache()
    if (puedeUsarSupabase() && usuarioIdActual.value) {
      void notificacionesService.eliminar(usuarioIdActual.value, id).catch(() => {})
    }
  }

  function limpiar(): void {
    items.value = []
    persistirCache()
    if (puedeUsarSupabase() && usuarioIdActual.value) {
      void notificacionesService.limpiar(usuarioIdActual.value).catch(() => {})
    }
  }

  return {
    items,
    cargando,
    total,
    noLeidas,
    totalNoLeidas,
    cargar,
    crear,
    marcarLeida,
    marcarTodas,
    eliminar,
    limpiar,
  }
})