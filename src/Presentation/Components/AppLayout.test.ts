// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppLayout from './AppLayout.vue'
import { RolUsuario } from '../../Domain/Constants/EstadosSistema'
import { useAuthStore } from '../Store/authStore'
import { useNotificacionesStore } from '../Store/notificacionesStore'
import { useOperacionStore } from '../Store/operacionStore'
import { useThemeStore } from '../Store/themeStore'
import { useUiStore } from '../Store/uiStore'
import { claveTemaUsuario } from '../Utils/coloresPerfil'

describe('AppLayout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('muestra solo los módulos del superadmin y sin nombre de cooperativa', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-super',
      email: 'admin.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
    }
    const themeStore = useThemeStore()
    expect(themeStore.nombre).not.toBe('Boletería Front')

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/admin/cooperativas')
    await router.isReady()

    const wrapper = mount(AppLayout, {
      global: { plugins: [router] },
    })

    const texto = wrapper.text()
    expect(texto).toContain('Boletería Front')
    expect(texto).toContain('Superadministrador')
    expect(texto).not.toContain(themeStore.nombre)

    const enlaces = wrapper.findAll('a').map((a) => a.text())
    expect(enlaces).toEqual([
      'Dashboard',
      'Cooperativas',
      'Marcas de Buses',
      'Provincias y Ciudades',
      'Gestión de Usuarios',
      'Auditoría y Reportes',
    ])
    expect(texto).not.toContain('Nombre y colores propios')
    expect(texto).not.toContain('Catálogos Globales')
    expect(texto).not.toContain('Venta en Ventanilla')
  })

  it('mantiene la marca genérica y sin opciones de perfil en el desplegable del superadmin', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-super',
      email: 'admin.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/admin/cooperativas')
    await router.isReady()

    const wrapper = mount(AppLayout, {
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('Boletería Front')
    expect(wrapper.findAll('a').map((a) => a.text())).toEqual([
      'Dashboard',
      'Cooperativas',
      'Marcas de Buses',
      'Provincias y Ciudades',
      'Gestión de Usuarios',
      'Auditoría y Reportes',
    ])

    await wrapper.find('[aria-label="Abrir opciones de perfil"]').trigger('click')
    const opciones = wrapper.findAll('[role="menuitem"]').map((item) => item.text()).join(' ')
    expect(opciones).not.toContain('Perfil')
    expect(opciones).not.toContain('Editar mi perfil')
    expect(opciones).not.toContain('Nombre y colores propios')
    expect(opciones).toContain('Cooperativas')
    expect(opciones).toContain('Marcas de Buses')
    expect(opciones).toContain('Notificaciones')

    wrapper.unmount()
  })

  it.each([
    {
      caso: 'administrador de cooperativa',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
      esperado: 'Gestión de Usuarios',
      noEsperado: 'Dashboard',
      conMarcaCooperativa: true,
    },
    {
      caso: 'oficinista',
      email: 'oficinista@cooperativa.ec',
      rol: RolUsuario.OFICINISTA,
      esperado: 'Venta en Ventanilla',
      noEsperado: 'Flota y Buses',
      conMarcaCooperativa: true,
    },
    {
      caso: 'chofer',
      email: 'chofer@cooperativa.ec',
      rol: RolUsuario.CHOFER,
      esperado: 'Control de Abordaje',
      noEsperado: 'Venta en Ventanilla',
      conMarcaCooperativa: true,
    },
    {
      caso: 'encargado',
      email: 'encargado@cooperativa.ec',
      rol: RolUsuario.ENCARGADO,
      esperado: 'Venta en Ventanilla',
      noEsperado: 'Flota y Buses',
      conMarcaCooperativa: true,
    },
    {
      caso: 'ayudante',
      email: 'ayudante@cooperativa.ec',
      rol: RolUsuario.AYUDANTE,
      esperado: 'Control de Abordaje',
      noEsperado: 'Venta en Ventanilla',
      conMarcaCooperativa: true,
    },
    {
      caso: 'cliente',
      email: 'cliente@correo.ec',
      rol: RolUsuario.CLIENTE,
      esperado: 'Mis Boletos',
      noEsperado: 'Flota y Buses',
      conMarcaCooperativa: false,
    },
  ])('mantiene el menú del $caso', async (datos) => {
    const authStore = useAuthStore()
    authStore.user = {
      id: `usr-${datos.caso}`,
      email: datos.email,
      rol: datos.rol,
    }
    const themeStore = useThemeStore()

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(AppLayout, {
      global: { plugins: [router] },
    })
    const enlaces = wrapper.findAll('a').map((a) => a.text())

    expect(enlaces).toContain(datos.esperado)
    expect(enlaces).not.toContain(datos.noEsperado)
    expect(wrapper.text()).toContain(
      datos.conMarcaCooperativa ? themeStore.nombre : 'Boletería Front',
    )
  })

  it('muestra Comprar boleto en el menú del cliente', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: RolUsuario.CLIENTE,
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/cliente/comprar-boleto')
    await router.isReady()

    const wrapper = mount(AppLayout, {
      global: { plugins: [router] },
    })

    expect(wrapper.findAll('a').map((a) => a.text())).toEqual([
      'Dashboard',
      'Comprar boleto',
      'Mis Boletos',
      'Mi Hoja de Ruta',
    ])
  })

  it('cierra la sesión y redirige a la portada pública', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-oficinista',
      email: 'oficinista.demo@boleteria-demo.com',
      rol: RolUsuario.OFICINISTA,
    }
    const uiStore = useUiStore()
    vi.spyOn(uiStore, 'showConfirm').mockResolvedValue(true)

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/dashboard')
    await router.isReady()
    const pushSpy = vi.spyOn(router, 'push')

    const wrapper = mount(AppLayout, { global: { plugins: [router] } })
    const botonSalir = wrapper
      .findAll('button')
      .find((boton) => boton.text().includes('Cerrar Sesión'))
    expect(botonSalir).toBeDefined()

    await botonSalir!.trigger('click')
    await flushPromises()

    expect(pushSpy).toHaveBeenCalledWith('/')
    expect(authStore.user).toBeNull()
  })

  it('muestra exactamente el menú de configuración del usuario de cooperativa', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-coop',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/admin/perfil')
    await router.isReady()

    const wrapper = mount(AppLayout, {
      global: { plugins: [router] },
    })

    expect(wrapper.findAll('a').map((a) => a.text())).toEqual([
      'Perfil de Cooperativa',
      'Tipos de Asiento',
      'Plantillas de Asientos',
      'Grupos de Buses',
      'Flota y Buses',
      'Frecuencias',
      'Publicidad de Frecuencias',
      'Hojas de Ruta',
      'Rutas y Choferes',
      'Gestión de Usuarios',
      'Auditoría y Reportes',
    ])
  })

  it('muestra Hojas de Ruta también al oficinista, sin opciones de programación de rutas', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-ofi',
      email: 'oficinista.demo@boleteria-demo.com',
      rol: RolUsuario.OFICINISTA,
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/admin/hoja-ruta-automatizada')
    await router.isReady()

    const wrapper = mount(AppLayout, { global: { plugins: [router] } })
    const enlaces = wrapper.findAll('a').map((a) => a.text())

    expect(enlaces).toContain('Venta en Ventanilla')
    expect(enlaces).toContain('Historial de Ventas')
    expect(enlaces).toContain('Aprobar Transferencias')
    expect(enlaces).not.toContain('Auditoría y Reportes')
    expect(enlaces).toContain('Hojas de Ruta')
    expect(enlaces).not.toContain('Frecuencias')
    expect(enlaces).not.toContain('Flota y Buses')
    expect(enlaces).not.toContain('Rutas y Choferes')
    expect(wrapper.text()).not.toContain('Programación de rutas')
  })

  it('abre el menú de perfil del cliente con sus cuatro opciones', async () => {
    localStorage.clear()
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: RolUsuario.CLIENTE,
      nombres: 'Ana',
    }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/cliente/comprar-boleto')
    await router.isReady()

    const wrapper = mount(AppLayout, { global: { plugins: [router] } })
    await flushPromises()

    await wrapper.find('[aria-label="Abrir opciones de perfil"]').trigger('click')

    const opciones = wrapper.findAll('[role="menuitem"]').map((item) => item.text())
    expect(opciones).toHaveLength(5)
    expect(opciones.join(' ')).toContain('Editar mi perfil')
    expect(opciones.join(' ')).toContain('Tus reservas')
    expect(opciones.join(' ')).toContain('Métodos de pago')
    expect(opciones.join(' ')).toContain('Notificaciones')

    wrapper.unmount()
  })

  it('muestra el centro de notificaciones y permite marcarlas como leídas', async () => {
    localStorage.clear()
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: RolUsuario.CLIENTE,
    }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/cliente/comprar-boleto')
    await router.isReady()

    const wrapper = mount(AppLayout, { global: { plugins: [router] } })
    await flushPromises()
    const notificaciones = useNotificacionesStore()
    expect(notificaciones.totalNoLeidas).toBe(3)

    await wrapper.find('[aria-label="Ver notificaciones"]').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('3 sin leer')

    const marcar = wrapper
      .findAll('button')
      .find((boton) => boton.text().includes('Marcar todas'))
    await marcar!.trigger('click')
    await flushPromises()

    expect(notificaciones.totalNoLeidas).toBe(0)
    wrapper.unmount()
  })

  it('cambia el color del panel lateral según el usuario', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/dashboard')
    await router.isReady()

    const authStore = useAuthStore()
    authStore.user = { id: 'cli-1', email: 'cliente@correo.ec', rol: RolUsuario.CLIENTE }
    const cliente = mount(AppLayout, { global: { plugins: [router] } })
    const estiloCliente = cliente.find('aside').attributes('style') || ''
    cliente.unmount()

    authStore.user = { id: 'cho-1', email: 'chofer@cooperativa.ec', rol: RolUsuario.CHOFER }
    const chofer = mount(AppLayout, { global: { plugins: [router] } })
    const estiloChofer = chofer.find('aside').attributes('style') || ''
    chofer.unmount()

    expect(estiloCliente).toContain('--sidebar-from')
    expect(estiloChofer).toContain('--sidebar-from')
    expect(estiloCliente).not.toBe(estiloChofer)
  })

  it('pinta el menú lateral con los colores de la cooperativa de la sesión', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'adm-1',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
      cooperativaId: 1,
    }
    const operacion = useOperacionStore()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/dashboard')
    await router.isReady()

    operacion.actualizarCooperativa(1, {
      colorPrimario: '#ff0000',
      colorSecundario: '#00ff00',
    })
    const rojo = mount(AppLayout, { global: { plugins: [router] } })
    const estiloRojo = rojo.find('aside').attributes('style') || ''
    rojo.unmount()

    operacion.actualizarCooperativa(1, {
      colorPrimario: '#0000ff',
      colorSecundario: '#ffff00',
    })
    const azul = mount(AppLayout, { global: { plugins: [router] } })
    const estiloAzul = azul.find('aside').attributes('style') || ''
    azul.unmount()

    expect(estiloRojo).toContain('--sidebar-from')
    expect(estiloAzul).toContain('--sidebar-from')
    expect(estiloRojo).not.toBe(estiloAzul)
  })

  it('adapta el menú de perfil de chofer y oficinista a sus funciones', async () => {
    localStorage.clear()
    const authStore = useAuthStore()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/dashboard')
    await router.isReady()

    async function opcionesDe(user: {
      id: string
      email: string
      rol: string
    }): Promise<string> {
      authStore.user = user
      const wrapper = mount(AppLayout, { global: { plugins: [router] } })
      await flushPromises()
      await wrapper.find('[aria-label="Abrir opciones de perfil"]').trigger('click')
      const texto = wrapper.findAll('[role="menuitem"]').map((item) => item.text()).join(' ')
      wrapper.unmount()
      return texto
    }

    const chofer = await opcionesDe({
      id: 'cho-1',
      email: 'chofer.demo@boleteria-demo.com',
      rol: RolUsuario.CHOFER,
    })
    expect(chofer).toContain('Mis rutas')
    expect(chofer).toContain('Control de abordaje')
    expect(chofer).not.toContain('Tus reservas')
    expect(chofer).not.toContain('Métodos de pago')

    const oficinista = await opcionesDe({
      id: 'ofi-1',
      email: 'oficinista.demo@boleteria-demo.com',
      rol: RolUsuario.OFICINISTA,
    })
    expect(oficinista).toContain('Venta en Ventanilla')
    expect(oficinista).toContain('Historial de Ventas')
    expect(oficinista).toContain('Aprobar Transferencias')
    expect(oficinista).not.toContain('Tus reservas')
    expect(oficinista).not.toContain('Métodos de pago')
  })

  it('da a encargado el menú de oficinista y a ayudante el de chofer, sin Perfil propio', async () => {
    const authStore = useAuthStore()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/dashboard')
    await router.isReady()

    async function menuDe(rol: string, email: string, sinPerfil = false): Promise<string[]> {
      authStore.user = { id: `usr-${rol}`, email, rol }
      const wrapper = mount(AppLayout, { global: { plugins: [router] } })
      await flushPromises()
      const enlaces = wrapper.findAll('a').map((a) => a.text())
      await wrapper.find('[aria-label="Abrir opciones de perfil"]').trigger('click')
      const opciones = wrapper.findAll('[role="menuitem"]').map((item) => item.text()).join(' ')
      if (sinPerfil) {
        expect(opciones).not.toContain('Editar mi perfil')
        expect(opciones).not.toContain('Perfil de Cooperativa')
      }
      wrapper.unmount()
      return enlaces
    }

    const oficinista = await menuDe('oficinista', 'ofi@cooperativa.ec')
    const encargado = await menuDe(RolUsuario.ENCARGADO, 'enc@cooperativa.ec', true)
    const chofer = await menuDe('chofer', 'cho@cooperativa.ec')
    const ayudante = await menuDe(RolUsuario.AYUDANTE, 'ayu@cooperativa.ec', true)

    expect(encargado).toEqual(oficinista)
    expect(ayudante).toEqual(chofer)
    expect(encargado).not.toContain('Perfil de Cooperativa')
    expect(ayudante).not.toContain('Perfil de Cooperativa')
    expect(claveTemaUsuario({ rol: RolUsuario.ENCARGADO })).toBe('oficinista')
    expect(claveTemaUsuario({ rol: RolUsuario.AYUDANTE })).toBe('chofer')
  })
})
