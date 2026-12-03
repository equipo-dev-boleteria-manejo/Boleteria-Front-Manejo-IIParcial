// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useOperacionStore } from '../../Store/operacionStore'
import BuscarRutas from './BuscarRutas.vue'
import { Bus } from '../../../Domain/Entities/Bus'
import { Frecuencia, ParadaIntermedia } from '../../../Domain/Entities/Frecuencia'
import { Ruta } from '../../../Domain/Entities/Ruta'

const datosRutas = vi.hoisted(() => ({
  rutas: [] as unknown[],
  buses: [] as unknown[],
  frecuencias: [] as unknown[],
}))

const mocksPublicidad = vi.hoisted(() => ({
  listarDestacadasPortada: vi.fn(async () => []),
  destacadasPortada: null as any,
}))

vi.mock('../../Composables/usePublicidades', async () => {
  const { ref } = await import('vue')
  mocksPublicidad.destacadasPortada = ref([])
  return {
    usePublicidades: () => ({
      destacadasPortada: mocksPublicidad.destacadasPortada,
      listarDestacadasPortada: mocksPublicidad.listarDestacadasPortada,
    }),
  }
})

vi.mock('../../../Application/UseCases/ObtenerAsientosLibresPorRuta', () => ({
  ObtenerAsientosLibresPorRuta: class {
    async ejecutar(): Promise<Record<number, number>> {
      return {}
    }
  },
}))

vi.mock('../../Composables/useRutas', async () => {
  const { ref, shallowRef } = await import('vue')
  return {
    useRutas: () => ({
      rutas: ref(datosRutas.rutas),
      buses: shallowRef(datosRutas.buses),
      frecuencias: shallowRef(datosRutas.frecuencias),
      cargarRutas: vi.fn(async () => undefined),
      cargarBuses: vi.fn(async () => undefined),
      cargarFrecuencias: vi.fn(async () => undefined),
    }),
  }
})

describe('BuscarRutas (búsqueda pública compacta)', () => {
  let pinia: ReturnType<typeof createPinia>

  beforeEach(() => {
    localStorage.clear()
    pinia = createPinia()
    setActivePinia(pinia)
    datosRutas.rutas = []
    datosRutas.buses = []
    datosRutas.frecuencias = []
    mocksPublicidad.listarDestacadasPortada.mockReset()
    mocksPublicidad.listarDestacadasPortada.mockResolvedValue([])
    if (mocksPublicidad.destacadasPortada) mocksPublicidad.destacadasPortada.value = []
  })

  async function montar(query = '/buscar') {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/buscar', component: BuscarRutas },
        { path: '/login', component: { template: '<div />' } },
      ],
    })
    await router.push(query)
    await router.isReady()

    const wrapper = mount(BuscarRutas, {
      global: {
        plugins: [pinia, router],
        stubs: {
          ModalBase: true,
          ComprobanteBoletoModal: true,
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  function prepararSalida(): void {
    const ruta = new Ruta(1, 1, '2099-01-01')
    ruta.id = 10
    ruta.horaSalida = '07:30'
    ruta.esDirecta = false
    const frecuencia = new Frecuencia(
      1,
      'Quito',
      'Guayaquil',
      '07:30',
      'FRE-001',
      false,
    )
    frecuencia.id = 1
    frecuencia.tarifaBase = 4
    frecuencia.establecerParadas([
      new ParadaIntermedia('Ambato', 1, 60),
      new ParadaIntermedia('Riobamba', 2, 120),
    ])
    const bus = new Bus(1, '01', 'ABC123', 2)
    bus.id = 1
    bus.estructura = 'DosPisos'
    bus.marcaChasis = 'Volvo'
    bus.marcaCarroceria = 'Marcopolo'

    datosRutas.rutas = [ruta]
    datosRutas.frecuencias = [frecuencia]
    datosRutas.buses = [bus]

    // La venta solo se habilita con hoja publicada para la fecha.
    const operacion = useOperacionStore()
    const existente = operacion.hojas.find(
      (h: any) => h.grupoId === 1 && h.fechaInicio === '2099-01-01',
    )
    if (existente) {
      operacion.eliminarHoja(existente.id)
    }
    const hoja = operacion.crearHojaAutomatizada(
      1,
      '2099-01-01',
      1,
      'pruebas@boleteria-demo.com',
    )
    operacion.cambiarEstadoHoja(hoja.id, 'Guardada')
    operacion.cambiarEstadoHoja(hoja.id, 'Publicada')
  }

  it('exige los cuatro campos antes de mostrar resultados', async () => {
    const wrapper = await montar()

    const selects = wrapper.findAll('select')
    expect(selects).toHaveLength(2)
    expect(selects[0].attributes('required')).toBeDefined()
    expect(selects[1].attributes('required')).toBeDefined()
    expect(wrapper.find('input[type="date"]').attributes('required')).toBeDefined()
    expect(wrapper.find('input[type="number"]').attributes('required')).toBeDefined()

    expect(wrapper.text()).toContain('Completa los cuatro campos para buscar')
    expect(wrapper.text()).not.toContain('No hay salidas para esos datos')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  it('usa la misma tarjeta compacta que la portada y no muestra métricas de administración', async () => {
    const wrapper = await montar()
    const form = wrapper.find('form')

    expect(form.classes()).toContain('rounded-3xl')
    expect(wrapper.text()).toContain('Sin registro para buscar')
    expect(wrapper.text()).toContain('Buscar pasajes')
    expect(wrapper.text()).not.toContain('Rutas disponibles')
    expect(wrapper.text()).not.toContain('Asientos totales')
    expect(wrapper.text()).not.toContain('Mostrar:')
  })

  it('envía la búsqueda al login sin redirect a /buscar', async () => {
    prepararSalida()
    const wrapper = await montar(
      '/buscar?origen=Quito&destino=Guayaquil&fecha=2099-01-01&pasajeros=2',
    )
    // Selects: origen, destino, cooperativa, asiento, chasis, carrocería, tipo de viaje.
    await wrapper.findAll('select')[6].setValue('Directo')
    await flushPromises()

    const href = wrapper.find('a[href^="/login"]').attributes('href') ?? ''
    expect(href).toContain('contexto=busqueda-publica')
    expect(href).toContain('origen=Quito')
    expect(href).toContain('pasajeros=2')
    expect(href).toContain('tipoViaje=Directo')
    expect(href).not.toContain('redirect=')
  })

  it('muestra filtros opcionales y tarifa desde con recargo informativo', async () => {
    prepararSalida()
    const wrapper = await montar(
      '/buscar?origen=Quito&destino=Guayaquil&fecha=2099-01-01&pasajeros=2',
    )

    // 2 obligatorios + 5 opcionales.
    expect(wrapper.findAll('select')).toHaveLength(7)
    expect(wrapper.text()).toContain('Filtros opcionales')
    expect(wrapper.text()).toContain('desde $4.00')
    expect(wrapper.text()).toContain('VIP +30% $5.20')
    expect(wrapper.text()).toContain('1 salida disponible')
    expect(wrapper.text()).toContain('asientos libres (exactos)')
  })

  it('combina los filtros opcionales con la búsqueda y permite limpiarlos', async () => {
    prepararSalida()
    const wrapper = await montar(
      '/buscar?origen=Quito&destino=Guayaquil&fecha=2099-01-01&pasajeros=2',
    )

    const selects = wrapper.findAll('select')
    await selects[6].setValue('Directo') // la salida de prueba es con paradas
    await flushPromises()

    expect(wrapper.text()).toContain('Filtros activos')
    expect(wrapper.text()).toContain('Directo')
    expect(wrapper.text()).toContain('No hay salidas para esos datos')

    const limpiar = wrapper
      .findAll('button')
      .find((boton) => boton.text().trim() === 'Limpiar filtros')
    expect(limpiar).toBeDefined()
    await limpiar!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).not.toContain('Filtros activos')
    expect(wrapper.text()).toContain('1 salida disponible')
  })

  it('muestra el badge Destacada cuando la frecuencia está publicitada', async () => {
    prepararSalida()
    ;(datosRutas.buses[0] as any).cooperativaId = 1
    mocksPublicidad.destacadasPortada.value = [
      {
        publicidadId: 1,
        cooperativaId: 1,
        frecuenciaId: 1,
        cooperativaNombre: 'Coop',
        ciudadOrigen: 'Quito',
        ciudadDestino: 'Guayaquil',
        horaSalida: '07:30',
        tarifaBase: 4,
        diasOperacion: ['Lunes'],
        esDirecto: false,
      },
    ]

    const wrapper = await montar(
      '/buscar?origen=Quito&destino=Guayaquil&fecha=2099-01-01&pasajeros=2',
    )

    expect(wrapper.text()).toContain('⭐ Destacada')
  })
})
