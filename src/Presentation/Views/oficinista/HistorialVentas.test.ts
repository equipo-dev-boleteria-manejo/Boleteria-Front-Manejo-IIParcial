// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import HistorialVentas from './HistorialVentas.vue'
import { useAuthStore } from '../../Store/authStore'
import { RolUsuario, EstadoVenta, MetodoPago } from '../../../Domain/Constants/EstadosSistema'
import type { VentaHistorial } from '../../../Domain/Entities/VentaHistorial'

const mocks = vi.hoisted(() => ({
  cargarHistorial: vi.fn().mockResolvedValue([]),
  feedback: {
    showSuccess: vi.fn(),
    showError: vi.fn(),
    showWarning: vi.fn(),
    showInfo: vi.fn(),
    confirm: vi.fn(),
  },
}))

const ventas: VentaHistorial[] = [
  {
    id: 101,
    fecha: '2026-11-20T10:00:00.000Z',
    rutaId: 7,
    origen: 'Quito',
    destino: 'Guayaquil',
    total: 30,
    estado: EstadoVenta.APROBADA_PAGO,
    metodoPago: MetodoPago.EFECTIVO,
    vendedorId: 'vendedor-1',
    vendedorNombre: 'Ana Oficinista',
    aprobadoPorId: null,
    pasajeros: [
      {
        boletoId: 201,
        asientoId: 4,
        cedula: '1710000001',
        nombres: 'Juan',
        apellidos: 'Pérez',
        codigoQr: 'QR-201',
        codigoBarras: 'CB-201',
        estado: 'Emitido',
      },
    ],
  },
  {
    id: 102,
    fecha: '2026-11-21T14:30:00.000Z',
    rutaId: 8,
    origen: 'Ambato',
    destino: 'Cuenca',
    total: 18.5,
    estado: EstadoVenta.PENDIENTE,
    metodoPago: MetodoPago.TRANSFERENCIA,
    vendedorId: 'vendedor-2',
    vendedorNombre: 'Luis Vendedor',
    aprobadoPorId: null,
    pasajeros: [],
  },
]

type RefLike<T> = { value: T }

const archivo = vi.hoisted(() => ({
  ventas: null as unknown as RefLike<VentaHistorial[]>,
  cargando: null as unknown as RefLike<boolean>,
  error: null as unknown as RefLike<string | null>,
}))

vi.mock('../../Composables/useHistorialVentas', async () => {
  const { ref, computed } = await import('vue')
  const ventas = ref<VentaHistorial[]>([])
  const cargando = ref(false)
  const error = ref<string | null>(null)
  archivo.ventas = ventas
  archivo.cargando = cargando
  archivo.error = error

  return {
    useHistorialVentas: () => ({
      ventas,
      loading: cargando,
      error,
      totalVentas: computed(() => ventas.value.length),
      montoTotal: computed(() => Number(ventas.value.reduce((t, v) => t + Number(v.total ?? 0), 0).toFixed(2))),
      totalAprobadas: computed(
        () => ventas.value.filter((v) => v.estado === EstadoVenta.APROBADA_PAGO).length,
      ),
      totalPendientes: computed(
        () => ventas.value.filter((v) => v.estado === EstadoVenta.PENDIENTE).length,
      ),
      totalBoletos: computed(() => ventas.value.reduce((t, v) => t + v.pasajeros.length, 0)),
      cargarHistorial: mocks.cargarHistorial,
    }),
  }
})

vi.mock('../../Composables/useFeedback', () => ({ useFeedback: () => mocks.feedback }))

function stubs() {
  return {
    ButtonBase: {
      props: ['variant', 'size'],
      template: '<button><slot /></button>',
    },
    MetricCard: { props: ['title', 'value'], template: '<div>{{ title }} {{ value }}</div>' },
    PageSizeFilter: {
      props: ['modelValue', 'options'],
      template: '<select :value="modelValue" @change="$emit(\'update:modelValue\', $event.target.value)"></select>',
    },
    PaginationControls: { template: '<div />' },
    RefreshButton: { template: '<button>Actualizar</button>' },
    SearchInput: {
      props: ['modelValue', 'placeholder'],
      template:
        '<input :placeholder="placeholder" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
    },
    SelectFilter: {
      props: ['modelValue', 'label', 'options'],
      template:
        '<select :aria-label="label" :value="modelValue" @change="$emit(\'update:modelValue\', $event.target.value)"><option value="Todos">Todos</option><option v-for="op in options" :key="op.value" :value="op.value">{{ op.label }}</option></select>',
    },
  }
}

async function montar() {
  const wrapper = mount(HistorialVentas, { global: { stubs: stubs() } })
  await flushPromises()
  return wrapper
}

describe('Historial de Ventas del oficinista', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.user = {
      id: 'usr-oficinista',
      email: 'oficinista.demo@boleteria-demo.com',
      rol: RolUsuario.OFICINISTA,
      nombre: 'Ana Oficinista',
      cooperativaId: 4,
    }
    archivo.ventas.value = []
    archivo.cargando.value = false
    archivo.error.value = null
  })

  it('carga el historial al entrar con la cooperativa de la sesión', async () => {
    await montar()

    expect(mocks.cargarHistorial).toHaveBeenCalledWith(4)
  })

  it('muestra los filtros de búsqueda y el estado vacío', async () => {
    const wrapper = await montar()

    const texto = wrapper.text()
    expect(wrapper.find('input[placeholder*="Buscar por venta"]').exists()).toBe(true)
    expect(texto).toContain('Aún no hay ventas registradas')
    expect(wrapper.find('input[aria-label="Fecha desde"]').exists()).toBe(true)
    expect(wrapper.find('input[aria-label="Fecha hasta"]').exists()).toBe(true)
    expect(texto).toContain('Limpiar filtros')
  })

  it('lista las ventas con sus pasajeros y totales', async () => {
    archivo.ventas.value = ventas
    const wrapper = await montar()

    const texto = wrapper.text()
    expect(texto).toContain('Venta #101')
    expect(texto).toContain('Quito → Guayaquil')
    expect(texto).toContain('1710000001')
    expect(texto).toContain('$30.00')
    expect(texto).toContain('Venta #102')
  })

  it('filtra por texto libre sobre cédula, pasajero y código de boleto', async () => {
    archivo.ventas.value = ventas
    const wrapper = await montar()

    const buscador = wrapper.find('input[placeholder*="Buscar por venta"]')
    await buscador.setValue('1710000001')
    expect(wrapper.text()).toContain('Venta #101')
    expect(wrapper.text()).not.toContain('Venta #102')

    await buscador.setValue('QR-201')
    expect(wrapper.text()).toContain('Venta #101')
    expect(wrapper.text()).not.toContain('Venta #102')

    await buscador.setValue('Luis')
    expect(wrapper.text()).not.toContain('Venta #101')
    expect(wrapper.text()).toContain('Venta #102')
  })

  it('filtra por estado, método de pago y rango de fechas', async () => {
    archivo.ventas.value = ventas
    const wrapper = await montar()

    const estado = wrapper.find('select[aria-label="Estado:"]')
    await estado.setValue(EstadoVenta.PENDIENTE)
    expect(wrapper.text()).not.toContain('Venta #101')
    expect(wrapper.text()).toContain('Venta #102')

    await estado.setValue('Todos')
    const metodo = wrapper.find('select[aria-label="Método:"]')
    await metodo.setValue(MetodoPago.EFECTIVO)
    expect(wrapper.text()).toContain('Venta #101')
    expect(wrapper.text()).not.toContain('Venta #102')

    await metodo.setValue('Todos')
    await wrapper.find('input[aria-label="Fecha desde"]').setValue('2026-11-21')
    expect(wrapper.text()).not.toContain('Venta #101')
    expect(wrapper.text()).toContain('Venta #102')
  })

  it('muestra el detalle de pasajeros al expandir una venta', async () => {
    archivo.ventas.value = ventas
    const wrapper = await montar()

    expect(wrapper.text()).not.toContain('Asiento')

    const boton = wrapper
      .findAll('button')
      .find((item) => item.attributes('aria-label') === 'Ver pasajeros de la venta 101')
    expect(boton, 'debe existir el botón de detalle').toBeDefined()
    await boton!.trigger('click')
    await flushPromises()

    const texto = wrapper.text()
    expect(texto).toContain('Asiento')
    expect(texto).toContain('QR-201')
    expect(texto).toContain('Emitido')
  })

  it('restablece los filtros con Limpiar filtros', async () => {
    archivo.ventas.value = ventas
    const wrapper = await montar()

    await wrapper.find('input[placeholder*="Buscar por venta"]').setValue('QR-201')
    expect(wrapper.text()).not.toContain('Venta #102')

    const boton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('Limpiar filtros'))
    expect(boton, 'debe existir el botón Limpiar filtros').toBeDefined()
    await boton!.trigger('click')

    expect(wrapper.text()).toContain('Venta #101')
    expect(wrapper.text()).toContain('Venta #102')
  })

  it('muestra el error del composable', async () => {
    archivo.error.value = 'No hay conexión con Supabase'
    const wrapper = await montar()

    expect(wrapper.find('[role="alert"]').text()).toContain('No se pudo cargar el historial')
    expect(wrapper.text()).toContain('No hay conexión con Supabase')
  })

  it('reporta fallos de recarga con useFeedback', async () => {
    mocks.cargarHistorial.mockRejectedValueOnce(new Error('Sin acceso'))
    const wrapper = await montar()

    const boton = wrapper.findAll('button').find((item) => item.text().includes('Actualizar'))
    expect(boton, 'debe existir el botón Actualizar').toBeDefined()
    await boton!.trigger('click')
    await flushPromises()

    expect(mocks.feedback.showError).toHaveBeenCalledWith('Sin acceso')
  })
})
