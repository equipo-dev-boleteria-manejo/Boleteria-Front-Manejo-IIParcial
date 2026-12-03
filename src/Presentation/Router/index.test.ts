// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { router, routes } from './index'
import { useAuthStore } from '../Store/authStore'
import { RolUsuario } from '../../Domain/Constants/EstadosSistema'
import { CONTEXTO_BUSQUEDA_PUBLICA } from '../Utils/destinoInicio'

const SUPERADMIN = 'admin.demo@boleteria-demo.com'
const COOPERATIVA = 'cooperativa.demo@boleteria-demo.com'
const OFICINISTA = 'oficinista.demo@boleteria-demo.com'
const CHOFER = 'chofer.demo@boleteria-demo.com'
const CLIENTE = 'cliente.demo@boleteria-demo.com'

describe('guards de rutas por rol', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.ready = true
    auth.user = null
    await router.push('/')
  })

  function iniciarSesion(email: string, rol: string) {
    const auth = useAuthStore()
    auth.ready = true
    auth.user = { id: `usr-${rol}`, email, rol, nombre: 'Usuario Demo' }
  }

  async function ir(path: string): Promise<string> {
    await router.push(path)
    return router.currentRoute.value.path
  }

  it('pide login para entrar al dashboard sin sesión', async () => {
    expect(await ir('/dashboard')).toBe('/login')
  })

  it('devuelve al superadministrador a su módulo si intenta abrir /login', async () => {
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/login')).toBe('/admin/cooperativas')
  })

  it('bloquea al superadministrador en rutas internas de la cooperativa', async () => {
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/admin/perfil')).toBe('/admin/cooperativas')
    expect(await ir('/oficinista/venta-boletos')).toBe('/admin/cooperativas')
    expect(await ir('/oficinista/historial-ventas')).toBe('/admin/cooperativas')
    expect(await ir('/admin/hoja-ruta-automatizada')).toBe('/admin/cooperativas')
  })

  it('no registra una ruta de perfil propio para el superadministrador', async () => {
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/admin/perfil-superadmin')).toBe('/')

    // Salir de la ruta evita una navegación duplicada al cambiar de cuenta.
    await ir('/')
    iniciarSesion(COOPERATIVA, RolUsuario.ADMIN)
    expect(await ir('/admin/perfil-superadmin')).toBe('/')
    expect(await ir('/admin/perfil')).toBe('/admin/perfil')
  })

  it('envía al administrador de cooperativa a su perfil y no al dashboard', async () => {
    iniciarSesion(COOPERATIVA, RolUsuario.ADMIN)
    expect(await ir('/login')).toBe('/admin/perfil')
    expect(await ir('/dashboard')).toBe('/admin/perfil')
    expect(await ir('/admin/cooperativas')).toBe('/admin/perfil')
    expect(await ir('/admin/marcas')).toBe('/admin/perfil')
    expect(await ir('/admin/plantillas')).toBe('/admin/plantillas')
    expect(await ir('/admin/hoja-ruta-automatizada')).toBe('/admin/hoja-ruta-automatizada')
  })

  it('permite al administrador de cooperativa gestionar la publicidad de sus frecuencias', async () => {
    iniciarSesion(COOPERATIVA, RolUsuario.ADMIN)
    expect(await ir('/admin/publicidad')).toBe('/admin/publicidad')

    await ir('/')
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/admin/publicidad')).toBe('/admin/cooperativas')
  })

  it('permite solo al administrador de cooperativa programar rutas y asignar chofer (CR-2026-0014)', async () => {
    iniciarSesion(COOPERATIVA, RolUsuario.ADMIN)
    expect(await ir('/admin/rutas')).toBe('/admin/rutas')

    await ir('/')
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/admin/rutas')).toBe('/admin/cooperativas')

    await ir('/')
    iniciarSesion(CHOFER, RolUsuario.CHOFER)
    expect(await ir('/admin/rutas')).toBe('/dashboard')
  }, 15000)

  it('permite al chofer consultar su historial de viajes', async () => {
    iniciarSesion(CHOFER, RolUsuario.CHOFER)
    expect(await ir('/chofer/historial-viajes')).toBe('/chofer/historial-viajes')

    await ir('/')
    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    expect(await ir('/chofer/historial-viajes')).toBe('/cliente/comprar-boleto')
  }, 15000)

  it('permite al cliente consultar su hoja de ruta', async () => {
    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    expect(await ir('/cliente/hoja-ruta')).toBe('/cliente/hoja-ruta')

    await ir('/')
    iniciarSesion(OFICINISTA, RolUsuario.OFICINISTA)
    expect(await ir('/cliente/hoja-ruta')).toBe('/dashboard')
  })

  it('permite al oficinista ventanilla, historial, transferencias y hojas de ruta, pero no administración', async () => {
    iniciarSesion(OFICINISTA, RolUsuario.OFICINISTA)
    expect(await ir('/oficinista/venta-boletos')).toBe('/oficinista/venta-boletos')
    expect(await ir('/oficinista/historial-ventas')).toBe('/oficinista/historial-ventas')
    expect(await ir('/oficinista/aprobar-pagos')).toBe('/oficinista/aprobar-pagos')
    expect(await ir('/admin/hoja-ruta-automatizada')).toBe('/admin/hoja-ruta-automatizada')
    expect(await ir('/admin/rutas')).toBe('/dashboard')
    expect(await ir('/admin/plantillas')).toBe('/dashboard')
  }, 15000)

  it('reserva el historial de ventas al oficinista y al encargado', async () => {
    iniciarSesion('encargado.demo@boleteria-demo.com', RolUsuario.ENCARGADO)
    expect(await ir('/oficinista/historial-ventas')).toBe('/oficinista/historial-ventas')

    await ir('/')
    iniciarSesion(CHOFER, RolUsuario.CHOFER)
    expect(await ir('/oficinista/historial-ventas')).toBe('/dashboard')

    await ir('/')
    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    expect(await ir('/oficinista/historial-ventas')).toBe('/cliente/comprar-boleto')
  }, 15000)

  it('permite al chofer sus rutas y control de abordaje, no venta ni administración', async () => {
    iniciarSesion(CHOFER, RolUsuario.CHOFER)
    expect(await ir('/chofer/mis-rutas')).toBe('/chofer/mis-rutas')
    expect(await ir('/chofer/validar-qr')).toBe('/chofer/validar-qr')
    expect(await ir('/oficinista/venta-boletos')).toBe('/dashboard')
    expect(await ir('/admin/hoja-ruta-automatizada')).toBe('/dashboard')
  })

  it('pide login para entrar a la compra de boletos del cliente', async () => {
    expect(await ir('/cliente/comprar-boleto')).toBe('/login')
  })

  it('permite al cliente su vista de compra y bloquea módulos de otros roles', async () => {
    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    expect(await ir('/cliente/comprar-boleto')).toBe('/cliente/comprar-boleto')
    expect(await ir('/cliente/mis-boletos')).toBe('/cliente/mis-boletos')
    expect(await ir('/oficinista/venta-boletos')).toBe('/cliente/comprar-boleto')
    expect(await ir('/admin/plantillas')).toBe('/cliente/comprar-boleto')
  })

  it('desde la búsqueda pública lleva a cada rol a su panel, no a /buscar', async () => {
    const consulta = {
      contexto: CONTEXTO_BUSQUEDA_PUBLICA,
      origen: 'Quito',
      destino: 'Guayaquil',
      fecha: '2099-01-01',
      pasajeros: '2',
      redirect: '/buscar?origen=Quito',
    }

    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    await router.push({ path: '/login', query: consulta })
    expect(router.currentRoute.value.path).toBe('/cliente/comprar-boleto')
    expect(router.currentRoute.value.query).toMatchObject({
      origen: 'Quito',
      destino: 'Guayaquil',
      fecha: '2099-01-01',
      pasajeros: '2',
    })

    await router.push('/')
    iniciarSesion(OFICINISTA, RolUsuario.OFICINISTA)
    await router.push({ path: '/login', query: consulta })
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })

  it('un cliente autenticado que abre /buscar entra a su compra con los filtros', async () => {
    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    await router.push({
      path: '/buscar',
      query: {
        origen: 'Quito',
        destino: 'Guayaquil',
        fecha: '2099-01-01',
        pasajeros: '2',
      },
    })

    expect(router.currentRoute.value.path).toBe('/cliente/comprar-boleto')
    expect(router.currentRoute.value.query).toMatchObject({
      origen: 'Quito',
      destino: 'Guayaquil',
      fecha: '2099-01-01',
      pasajeros: '2',
    })
  })

  it('protege las vistas de cuenta y las habilita para el cliente', async () => {
    expect(await ir('/cliente/perfil')).toBe('/login')
    iniciarSesion(CLIENTE, RolUsuario.CLIENTE)
    expect(await ir('/cliente/perfil')).toBe('/cliente/perfil')
    expect(await ir('/cliente/metodos-pago')).toBe('/cliente/metodos-pago')
    expect(await ir('/cliente/notificaciones')).toBe('/cliente/notificaciones')
  })

  it('limita /cliente/perfil a los roles con perfil editable', async () => {
    iniciarSesion(COOPERATIVA, RolUsuario.ADMIN)
    expect(await ir('/cliente/perfil')).toBe('/cliente/perfil')

    await ir('/')
    iniciarSesion(OFICINISTA, RolUsuario.OFICINISTA)
    expect(await ir('/cliente/perfil')).toBe('/cliente/perfil')

    await ir('/')
    iniciarSesion(CHOFER, RolUsuario.CHOFER)
    expect(await ir('/cliente/perfil')).toBe('/cliente/perfil')

    await ir('/')
    iniciarSesion('encargado.demo@boleteria-demo.com', 'encargado')
    expect(await ir('/cliente/perfil')).toBe('/dashboard')

    await ir('/')
    iniciarSesion('ayudante.demo@boleteria-demo.com', 'ayudante')
    expect(await ir('/cliente/perfil')).toBe('/dashboard')

    await ir('/')
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/cliente/perfil')).toBe('/admin/cooperativas')
  })

  it('reserva /cliente/metodos-pago para el cliente', async () => {
    iniciarSesion(OFICINISTA, RolUsuario.OFICINISTA)
    expect(await ir('/cliente/metodos-pago')).toBe('/dashboard')
  })

  it('excluye al superadministrador de /asientos-tarifas', async () => {
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/asientos-tarifas')).toBe('/admin/cooperativas')
  })

  it('abre /reportes solo a administradores y superadministrador', async () => {
    iniciarSesion(COOPERATIVA, RolUsuario.ADMIN)
    expect(await ir('/reportes')).toBe('/reportes')

    await ir('/')
    iniciarSesion(SUPERADMIN, RolUsuario.ADMIN)
    expect(await ir('/reportes')).toBe('/reportes')

    await ir('/')
    iniciarSesion(OFICINISTA, RolUsuario.OFICINISTA)
    expect(await ir('/reportes')).toBe('/dashboard')
  })

  it('carga todas las vistas mediante importación diferida', () => {
    const conComponente = routes.filter((ruta) => ruta.component)
    expect(conComponente.length).toBeGreaterThan(0)
    expect(conComponente.every((ruta) => typeof ruta.component === 'function')).toBe(true)
  })
})
