// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import Inicio from './Inicio.vue'
import { useAuthStore } from '../Store/authStore'

const mocksPublicidad = vi.hoisted(() => ({
  listarDestacadasPortada: vi.fn(async () => []),
  destacadasPortada: null as any,
}))

vi.mock('../Composables/usePublicidades', async () => {
  const { ref } = await import('vue')
  mocksPublicidad.destacadasPortada = ref([])
  return {
    usePublicidades: () => ({
      destacadasPortada: mocksPublicidad.destacadasPortada,
      listarDestacadasPortada: mocksPublicidad.listarDestacadasPortada,
    }),
  }
})

/** Router de prueba con todos los destinos que la portada puede enlazar. */
function crearRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Inicio },
      { path: '/login', component: { template: '<div />' } },
      { path: '/buscar', component: { template: '<div />' } },
      { path: '/cliente/comprar-boleto', component: { template: '<div />' } },
      { path: '/cliente/mis-boletos', component: { template: '<div />' } },
      { path: '/admin/perfil', component: { template: '<div />' } },
      { path: '/admin/cooperativas', component: { template: '<div />' } },
      { path: '/dashboard', component: { template: '<div />' } },
    ],
  })
}

describe('Inicio (portada pública)', () => {
  let pinia: ReturnType<typeof createPinia>

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    mocksPublicidad.listarDestacadasPortada.mockReset()
    mocksPublicidad.listarDestacadasPortada.mockResolvedValue([])
    if (mocksPublicidad.destacadasPortada) mocksPublicidad.destacadasPortada.value = []
  })

  async function preparar(usuario?: { email: string; rol: string }) {
    const router = crearRouter()
    await router.push('/')
    await router.isReady()

    const auth = useAuthStore()
    auth.ready = true
    auth.user = usuario ? { id: 'usr-1', ...usuario } : null
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue(undefined)

    const wrapper = mount(Inicio, {
      global: { plugins: [pinia, router] },
    })
    const boton = (texto: string) =>
      wrapper.findAll('button').find((item) => item.text().trim() === texto)
    const enlacePanel = () =>
      wrapper.findAll('a').find((item) => item.text().trim() === 'Ir a mi panel')

    return { router, logout, wrapper, boton, enlacePanel }
  }

  it('renderiza la portada sin errores y con los combo box de origen y destino', async () => {
    const { wrapper } = await preparar()

    expect(wrapper.text()).toContain('Tu próximo viaje')
    expect(wrapper.text()).toContain('Boletería Front')
    expect(wrapper.findAll('select').length).toBe(2)
    expect(wrapper.text()).toContain('Seleccione el origen')
    expect(wrapper.text()).toContain('Seleccione el destino')

    // El calendario usa el mismo foco/tema que el buscador de resultados.
    const fecha = wrapper.find('input[type="date"]')
    expect(fecha.classes()).toContain('focus:border-blue-500')
    expect(fecha.element.parentElement?.className).toContain('focus-within:ring-slate-100')
  })

  it('muestra Iniciar sesión y Registrarse para el invitado sin sesión', async () => {
    const { router, logout, boton } = await preparar()

    expect(boton('Iniciar sesión')).toBeDefined()
    expect(boton('Registrarse')).toBeDefined()

    await boton('Iniciar sesión')!.trigger('click')
    await flushPromises()

    expect(logout).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('Registrarse abre el login en modo registro para el invitado', async () => {
    const { router, logout, boton } = await preparar()

    await boton('Registrarse')!.trigger('click')
    await flushPromises()

    expect(logout).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query).toEqual({ mode: 'register' })
  })

  it('muestra Ir a mi panel en lugar de login/registro cuando hay sesión activa', async () => {
    const { router, logout, boton, enlacePanel } = await preparar({
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: 'admin',
    })

    expect(boton('Iniciar sesión')).toBeUndefined()
    expect(boton('Registrarse')).toBeUndefined()
    expect(enlacePanel()).toBeDefined()
    expect(enlacePanel()!.attributes('href')).toBe('/admin/perfil')

    await enlacePanel()!.trigger('click')
    await flushPromises()

    expect(logout).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/admin/perfil')
  })

  it.each([
    {
      caso: 'cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: 'cliente',
      destino: '/cliente/comprar-boleto',
    },
    {
      caso: 'superadmin',
      email: 'admin@transporte.ec',
      rol: 'admin',
      destino: '/admin/cooperativas',
    },
    {
      caso: 'chofer',
      email: 'chofer.demo@boleteria-demo.com',
      rol: 'chofer',
      destino: '/dashboard',
    },
  ])('lleva el panel de $caso a $destino', async ({ email, rol, destino }) => {
    const { enlacePanel } = await preparar({ email, rol })

    expect(enlacePanel()!.attributes('href')).toBe(destino)
  })

  it('envía los cuatro campos obligatorios al buscador compacto de resultados', async () => {
    const { router, wrapper } = await preparar()
    const selects = wrapper.findAll('select')
    await selects[0].setValue('Quito')
    await selects[1].setValue('Guayaquil')
    await wrapper.find('input[type="date"]').setValue('2099-01-01')
    await wrapper.find('input[type="number"]').setValue('2')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/buscar')
    expect(router.currentRoute.value.query).toEqual({
      origen: 'Quito',
      destino: 'Guayaquil',
      fecha: '2099-01-01',
      pasajeros: '2',
    })
  })

  it('muestra la sección de frecuencias destacadas solo cuando existen', async () => {
    mocksPublicidad.destacadasPortada.value = [
      {
        publicidadId: 1,
        cooperativaId: 7,
        frecuenciaId: 10,
        cooperativaNombre: 'Coop Demo',
        ciudadOrigen: 'Quito',
        ciudadDestino: 'Guayaquil',
        horaSalida: '08:00',
        tarifaBase: 12.5,
        diasOperacion: ['Lunes'],
        esDirecto: true,
      },
    ]

    const { wrapper } = await preparar()

    expect(wrapper.text()).toContain('Frecuencias destacadas')
    expect(wrapper.text()).toContain('Quito → Guayaquil')
    expect(wrapper.text()).toContain('Coop Demo')
  })

  it('no muestra la sección de frecuencias destacadas cuando no hay datos', async () => {
    mocksPublicidad.destacadasPortada.value = []
    const { wrapper } = await preparar()

    expect(wrapper.text()).not.toContain('Frecuencias destacadas')
  })
})
