import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../Store/authStore'
import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'
import {
  destinoDesdeBusquedaPublica,
  destinoInicioSesion,
  destinoTrasAutenticacionDesdeLogin,
  normalizeRole,
} from '../Utils/destinoInicio'

const ADMIN = ['admin', 'administrador']
// Encargado y ayudante son Roles del PDF: comparten menú operativo con
// oficinista y chofer respectivamente, pero no tienen Perfil propio.
const OFICINISTA = ['oficinista', 'encargado']
const CHOFER = ['chofer', 'ayudante']
const CLIENTE = ['cliente', 'usuario final']

const TODOS = [...ADMIN, ...OFICINISTA, ...CHOFER, ...CLIENTE]
// Perfil editable: administrador, oficinista, chofer y cliente. Quedan fuera
// el superadministrador (por correo) y los roles operativos encargado/ayudante.
const PERFIL_EDITABLE = [...ADMIN, 'oficinista', 'chofer', ...CLIENTE]

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../Views/Login.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    name: 'Inicio',
    component: () => import('../Views/Inicio.vue'),
    meta: { public: true },
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../Views/Dashboard.vue'),
    meta: { roles: TODOS, excluirAdminCooperativa: true },
  },
  {
    path: '/asientos-tarifas',
    name: 'AsientosTarifas',
    component: () => import('../Views/AsientosTarifasView.vue'),
    meta: { roles: [...ADMIN, ...OFICINISTA, ...CLIENTE], excluirSuperadmin: true },
  },
  {
    path: '/admin/usuarios',
    name: 'Usuarios',
    component: () => import('../Views/Usuarios.vue'),
    meta: { roles: ADMIN },
  },
  {
    path: '/admin/cooperativas',
    name: 'CooperativasAdmin',
    component: () => import('../Views/admin/CooperativasAdmin.vue'),
    meta: { roles: ADMIN, superadmin: true },
  },
  {
    path: '/admin/catalogos',
    redirect: '/admin/marcas',
  },
  {
    path: '/admin/marcas',
    name: 'MarcasBusesAdmin',
    component: () => import('../Views/admin/CatalogosGlobales.vue'),
    props: { vista: 'marcas' },
    meta: { roles: ADMIN, superadmin: true },
  },
  {
    path: '/admin/ubicaciones',
    name: 'UbicacionesAdmin',
    component: () => import('../Views/admin/CatalogosGlobales.vue'),
    props: { vista: 'ubicaciones' },
    meta: { roles: ADMIN, superadmin: true },
  },
  {
    path: '/admin/perfil',
    name: 'PerfilCooperativa',
    component: () => import('../Views/admin/PerfilCooperativa.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/grupos',
    name: 'GruposBuses',
    component: () => import('../Views/admin/GruposBuses.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/tipos-asiento',
    name: 'TiposAsientos',
    component: () => import('../Views/admin/TiposAsientos.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/plantillas',
    name: 'PlantillasAsientos',
    component: () => import('../Views/admin/PlantillasAsientos.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/hoja-ruta-automatizada',
    name: 'HojaRutaAutomatizada',
    component: () => import('../Views/admin/HojaRutaAutomatizada.vue'),
    meta: { roles: [...ADMIN, ...OFICINISTA], excluirSuperadmin: true },
  },
  {
    // Programación diaria de rutas y asignación de chofer. Solo para el
    // administrador de cooperativa: el oficinista trabaja con Hojas de Ruta.
    path: '/admin/rutas',
    name: 'RutasAdmin',
    component: () => import('../Views/admin/RutasAdmin.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/buses',
    name: 'BusesAdmin',
    component: () => import('../Views/admin/BusesAdmin.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/frecuencias',
    name: 'FrecuenciasAdmin',
    component: () => import('../Views/admin/FrecuenciasAdmin.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/admin/publicidad',
    name: 'PublicidadFrecuencias',
    component: () => import('../Views/admin/PublicidadFrecuencias.vue'),
    meta: { roles: ADMIN, excluirSuperadmin: true },
  },
  {
    path: '/chofer/validar-qr',
    name: 'ValidarQRChofer',
    component: () => import('../Views/chofer/ValidarQR.vue'),
    meta: { roles: CHOFER },
  },
  {
    path: '/chofer/mis-rutas',
    name: 'MisRutasChofer',
    component: () => import('../Views/chofer/MisRutas.vue'),
    meta: { roles: CHOFER },
  },
  {
    path: '/chofer/historial-viajes',
    name: 'HistorialViajesChofer',
    component: () => import('../Views/chofer/HistorialViajes.vue'),
    meta: { roles: CHOFER },
  },
  {
    path: '/cliente/comprar-boleto',
    name: 'ComprarBoletoCliente',
    component: () => import('../Views/cliente/ComprarBoleto.vue'),
    meta: { roles: CLIENTE },
  },
  {
    path: '/cliente/perfil',
    name: 'PerfilCliente',
    component: () => import('../Views/cliente/PerfilCliente.vue'),
    meta: { roles: PERFIL_EDITABLE, excluirSuperadmin: true },
  },
  {
    path: '/cliente/metodos-pago',
    name: 'MetodosPago',
    component: () => import('../Views/cliente/MetodosPago.vue'),
    meta: { roles: CLIENTE },
  },
  {
    path: '/cliente/notificaciones',
    name: 'Notificaciones',
    component: () => import('../Views/cliente/Notificaciones.vue'),
    meta: { roles: TODOS },
  },
  {
    path: '/buscar',
    name: 'BuscarRutas',
    component: () => import('../Views/cliente/BuscarRutas.vue'),
    meta: { public: true },
  },
  {
    path: '/cliente/mis-boletos',
    name: 'MisBoletosCliente',
    component: () => import('../Views/cliente/MisBoletos.vue'),
    meta: { roles: CLIENTE },
  },
  {
    path: '/cliente/hoja-ruta',
    name: 'HojaRutaPasajero',
    component: () => import('../Views/cliente/HojaRutaPasajero.vue'),
    meta: { roles: CLIENTE },
  },
  {
    path: '/oficinista/venta-boletos',
    name: 'VentaBoletosOficinista',
    component: () => import('../Views/oficinista/VentaBoletos.vue'),
    meta: { roles: OFICINISTA },
  },
  {
    path: '/oficinista/aprobar-pagos',
    name: 'AprobarPago',
    component: () => import('../Views/oficinista/AprobarPago.vue'),
    meta: { roles: OFICINISTA },
  },
  {
    path: '/oficinista/historial-ventas',
    name: 'HistorialVentasOficinista',
    component: () => import('../Views/oficinista/HistorialVentas.vue'),
    meta: { roles: OFICINISTA },
  },
  {
    path: '/reportes',
    name: 'Reportes',
    component: () => import('../Views/reportes/Reportes.vue'),
    meta: { roles: ADMIN, incluirEnSuperadmin: true },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  if (!authStore.ready) {
    await authStore.initializeAuth()
  }

  if (to.path === '/login' && authStore.isAuthenticated) {
    const destino = destinoTrasAutenticacionDesdeLogin(
      to.query as Record<string, unknown>,
      { email: authStore.user?.email, rol: authStore.user?.rol },
      (ruta) => {
        const resuelta = router.resolve(ruta)
        return {
          path: resuelta.path,
          meta: resuelta.meta as {
            public?: boolean
            roles?: string[]
            superadmin?: boolean
          },
        }
      },
    )
    // router.resolve separa la query del path; devolver solo `path` con "?"
    // haría que Vue Router descartara los filtros al cambiar de ruta.
    return router.resolve(destino)
  }

  // /buscar sigue siendo público para quien no tiene sesión, pero una vez
  // autenticado el usuario debe trabajar dentro de su panel. Esto cubre también
  // el caso en que un redirect externo lo devuelva a la búsqueda tras el login.
  if (to.path === '/buscar' && authStore.isAuthenticated) {
    const destino = destinoDesdeBusquedaPublica(
      to.query as Record<string, unknown>,
      { email: authStore.user?.email, rol: authStore.user?.rol },
    )
    return router.resolve(destino)
  }

  if (to.meta.public) {
    return true
  }

  if (!authStore.isAuthenticated) {
    return { path: '/login' }
  }

  const allowedRoles = (to.meta.roles as string[] | undefined) || []

  if (allowedRoles.length === 0) {
    return true
  }

  const email = authStore.user?.email
  const userRole = normalizeRole(authStore.role)
  const destino = destinoInicioSesion(email, userRole)
  const esSuper = esSuperAdmin(email)
  const normalizedAllowedRoles = allowedRoles.map(normalizeRole)

  // El superadministrador no pertenece a la cooperativa: no puede entrar por
  // URL a módulos operativos que no están en su menú.
  if (esSuper && to.meta.excluirSuperadmin) return { path: destino }
  // El administrador de cooperativa tampoco tiene Dashboard en su menú.
  if (!esSuper && userRole === 'admin' && to.meta.excluirAdminCooperativa) {
    return { path: destino }
  }
  if (to.meta.superadmin && !esSuper) return { path: destino }
  if (!userRole || !normalizedAllowedRoles.includes(userRole)) return { path: destino }

  return true
})

export default router