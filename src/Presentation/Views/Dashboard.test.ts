// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import Dashboard from './Dashboard.vue'
import { useAuthStore } from '../Store/authStore'
import { RolUsuario } from '../../Domain/Constants/EstadosSistema'

const resumenActual = ref<any>(null)

vi.mock('../Composables/useDashboard', () => ({
  useDashboard: () => ({
    resumen: resumenActual,
    loading: ref(false),
    error: ref(null),
    kpis: ref([
      { etiqueta: 'KPI de prueba', valor: 7, indicador: 'Indicador', icono: 'ticket' },
    ]),
    ventasSemana: ref([]),
    estadoFlota: ref({ activos: 0, mantenimiento: 0, inactivos: 0 }),
    metodosPago: ref([]),
    topRutas: ref([]),
    fechaInicio: ref(''),
    fechaFin: ref(''),
    periodoSeleccionado: ref('semana'),
    cambiarPeriodo: vi.fn(),
    cargarDashboard: vi.fn(),
  }),
}))

vi.mock('vue-chartjs', () => ({
  Bar: { template: '<div data-test="chart-bar" />' },
  Doughnut: { template: '<div data-test="chart-doughnut" />' },
}))

describe('Dashboard por rol', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    resumenActual.value = null
  })

  function montar(email: string, rol: string, tipo: string, mensaje: string) {
    const auth = useAuthStore()
    auth.user = { id: 'usr-1', email, rol, nombre: 'Usuario Demo' }
    resumenActual.value = {
      tipo,
      mensajeRol: mensaje,
      kpis: [],
      ventasSemana: [],
      ventasDetalladas: [],
      metodosPago: [],
      topRutas: [],
      estadoFlota: { activos: 0, mantenimiento: 0, inactivos: 0 },
      metricasGenerales: {
        totalUsuarios: 0,
        totalBusesActivos: 0,
        totalRutasHoy: 0,
        ventasDelDia: 0,
        boletosEmitidosHoy: 0,
      },
    }
    return mount(Dashboard, {
      global: {
        stubs: { 'router-link': { template: '<a><slot /></a>' } },
      },
    })
  }

  it('muestra el panel de viajes al cliente sin analítica de flota', async () => {
    const wrapper = montar(
      'cliente.demo@boleteria-demo.com',
      RolUsuario.CLIENTE,
      'cliente',
      'Bienvenido/a Usuario Demo, consulta tus viajes y boletos',
    )
    await flushPromises()

    const texto = wrapper.text()
    expect(texto).toContain('Mi Panel de Viajes')
    expect(texto).toContain('Comprar boleto')
    expect(texto).toContain('Mis Boletos')
    expect(texto).toContain('Tus viajes y boletos')
    expect(texto).not.toContain('Disponibilidad de Flota')
    expect(texto).not.toContain('Ingresos y Recaudación')
  })

  it('muestra el panel de conductor con sus accesos de ruta y abordaje', async () => {
    const wrapper = montar(
      'chofer.demo@boleteria-demo.com',
      RolUsuario.CHOFER,
      'chofer',
      'Panel de Turnos y Hojas de Ruta del Conductor',
    )
    await flushPromises()

    const texto = wrapper.text()
    expect(texto).toContain('Mi Panel de Chofer')
    expect(texto).toContain('Mis Rutas')
    expect(texto).toContain('Control de Abordaje')
    expect(texto).toContain('Tu jornada de conductor')
    expect(texto).not.toContain('Canales de Pago')
  })

  it('muestra el panel de ventanilla al oficinista con analítica de ventas', async () => {
    const wrapper = montar(
      'oficinista.demo@boleteria-demo.com',
      RolUsuario.OFICINISTA,
      'cooperativa',
      'Módulo Operativo de Boletería y Ventas',
    )
    await flushPromises()

    const texto = wrapper.text()
    expect(texto).toContain('Panel de Ventanilla')
    expect(texto).toContain('Venta en Ventanilla')
    expect(texto).toContain('Ingresos y Recaudación')
    expect(texto).not.toContain('Disponibilidad de Flota')
  })

  it('muestra analítica completa al administrador de cooperativa', async () => {
    const wrapper = montar(
      'cooperativa.demo@boleteria-demo.com',
      RolUsuario.ADMIN,
      'admin',
      'Panel de Control y Analítica de Flota (Geotab Analytics)',
    )
    await flushPromises()

    expect(wrapper.text()).toContain('Panel de Control y Analítica')
    expect(wrapper.text()).toContain('Disponibilidad de Flota')
  })

  it('muestra administración global al superadministrador', async () => {
    const wrapper = montar(
      'admin.demo@boleteria-demo.com',
      RolUsuario.ADMIN,
      'admin',
      'Panel de Control y Analítica de Flota (Geotab Analytics)',
    )
    await flushPromises()

    const texto = wrapper.text()
    expect(texto).toContain('Panel de Superadministración')
    expect(texto).toContain('Cooperativas')
    expect(texto).toContain('Marcas de Buses')
    expect(texto).not.toContain('Disponibilidad de Flota')
  })
})
