<template>
  <div class="space-y-6">
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen del historial de ventas">
      <MetricCard
        title="Ventas registradas"
        :value="cargandoLista && !ventas.length ? '—' : totalVentas"
        icon="🧾"
        description="Historial de la cooperativa"
        variant="default"
      />
      <MetricCard
        title="Monto total"
        :value="cargandoLista && !ventas.length ? '—' : `$${formatearPrecio(montoTotal)}`"
        icon="💰"
        description="Suma de las ventas listadas"
        variant="default"
      />
      <MetricCard
        title="Aprobadas"
        :value="cargandoLista && !ventas.length ? '—' : totalAprobadas"
        icon="✅"
        description="Pagos confirmados"
        variant="success"
      />
      <MetricCard
        title="Pendientes"
        :value="cargandoLista && !ventas.length ? '—' : totalPendientes"
        icon="⏳"
        description="Por validar"
        variant="danger"
      />
    </section>

    <div
      v-if="error"
      role="alert"
      aria-live="assertive"
      class="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm"
    >
      <span class="text-base" aria-hidden="true">⚠️</span>
      <div>
        <p class="font-bold">No se pudo cargar el historial</p>
        <p class="mt-0.5 text-xs leading-relaxed">{{ error }}</p>
      </div>
    </div>

    <div
      class="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs md:flex-row md:items-center md:justify-between"
    >
      <div class="w-full md:w-80">
        <SearchInput
          id="historial-ventas-busqueda"
          v-model="busqueda"
          placeholder="Buscar por venta, cédula, pasajero, ruta o código..."
        />
      </div>

      <div class="flex w-full flex-wrap items-end justify-end gap-2.5 md:w-auto">
        <label class="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Desde
          <input
            v-model="fechaDesde"
            type="date"
            aria-label="Fecha desde"
            class="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <label class="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Hasta
          <input
            v-model="fechaHasta"
            type="date"
            aria-label="Fecha hasta"
            class="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <SelectFilter v-model="filtroEstado" label="Estado:" :options="opcionesEstado" />
        <SelectFilter v-model="filtroMetodo" label="Método:" :options="opcionesMetodo" />
        <PageSizeFilter v-model="pageSize" :options="[5, 10, 20, 50]" />
        <RefreshButton :loading="cargandoLista" @click="recargar" />
        <ButtonBase
          variant="outline"
          size="sm"
          :class="vista.botonSuave"
          @click="resetFiltros"
        >
          Limpiar filtros
        </ButtonBase>
      </div>
    </div>

    <TableBase
      :columns="columnas"
      :loading="cargandoLista && !ventas.length"
      :empty="ventasFiltradas.length === 0"
      :empty-icon="ventas.length ? '🔍' : '🧾'"
      :empty-title="ventas.length ? 'No se encontraron ventas' : 'Aún no hay ventas registradas'"
      :empty-description="
        ventas.length
          ? 'No existe ninguna venta que coincida con la búsqueda o los filtros aplicados.'
          : 'Las ventas emitidas en ventanilla y las transferencias aprobadas aparecerán aquí.'
      "
      aria-label="Historial de ventas de la cooperativa"
    >
      <template v-if="ventas.length" #empty-action>
        <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="resetFiltros">
          Restablecer filtros
        </ButtonBase>
      </template>

      <template #default>
        <template v-for="venta in ventasPaginadas" :key="venta.id">
          <tr class="transition-colors hover:bg-slate-50/50">
            <td class="px-6 py-3">
              <div class="text-sm font-bold leading-tight text-slate-900">Venta #{{ venta.id }}</div>
              <div class="text-xs text-slate-400">{{ formatearFecha(venta.fecha) }}</div>
            </td>
            <td class="px-6 py-3">
              <div class="font-bold text-slate-900">{{ venta.origen }} → {{ venta.destino }}</div>
              <div class="text-xs text-slate-400">
                Ruta #{{ venta.rutaId }} · {{ venta.vendedorNombre }}
              </div>
            </td>
            <td class="px-6 py-3 text-slate-500">
              {{ venta.pasajeros.map((p) => p.cedula).filter(Boolean).join(', ') || 'Sin cédula' }}
            </td>
            <td class="px-6 py-3 text-center">
              <span
                class="inline-block rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
                :class="claseEstado(venta.estado)"
              >
                {{ etiquetaEstado(venta.estado) }}
              </span>
            </td>
            <td class="px-6 py-3 text-slate-500">{{ venta.metodoPago }}</td>
            <td class="px-6 py-3 text-right font-black text-slate-900">
              ${{ formatearPrecio(venta.total) }}
            </td>
            <td class="px-6 py-3 text-center text-slate-500">
              {{ venta.pasajeros.length }}
            </td>
            <td class="px-6 py-3 text-right">
              <ButtonBase
                variant="outline"
                size="sm"
                :class="vista.botonSuave"
                :aria-label="`Ver pasajeros de la venta ${venta.id}`"
                @click="alternarDetalle(venta.id)"
              >
                {{ detalleAbierto.has(venta.id) ? 'Ocultar' : 'Ver pasajeros' }}
              </ButtonBase>
            </td>
          </tr>
          <tr v-if="detalleAbierto.has(venta.id)" :key="`detalle-${venta.id}`">
            <td :colspan="columnas.length" class="bg-slate-50/70 px-6 py-3">
              <p v-if="!venta.pasajeros.length" class="text-xs font-semibold text-slate-500">
                Esta venta no tiene boletos registrados.
              </p>
              <table v-else class="w-full text-left text-xs">
                <thead class="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th class="py-1.5">Boleto</th>
                    <th class="py-1.5">Asiento</th>
                    <th class="py-1.5">Cédula</th>
                    <th class="py-1.5">Pasajero</th>
                    <th class="py-1.5">Código QR</th>
                    <th class="py-1.5">Estado</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  <tr v-for="pasajero in venta.pasajeros" :key="pasajero.boletoId">
                    <td class="py-1.5 font-semibold">#{{ pasajero.boletoId }}</td>
                    <td class="py-1.5">{{ pasajero.asientoId }}</td>
                    <td class="py-1.5">{{ pasajero.cedula || '—' }}</td>
                    <td class="py-1.5">{{ `${pasajero.nombres} ${pasajero.apellidos}`.trim() || '—' }}</td>
                    <td class="py-1.5 font-mono text-[10px] text-slate-500">
                      {{ pasajero.codigoQr || pasajero.codigoBarras || '—' }}
                    </td>
                    <td class="py-1.5">{{ pasajero.estado }}</td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </template>
      </template>

      <template v-if="ventasFiltradas.length > 0" #footer>
        <p>
          Se muestran {{ totalBoletos }} boletos en {{ totalVentas }} ventas. Usa la búsqueda para
          encontrar una cédula, un número de venta o un código de boleto.
        </p>
        <p class="font-semibold text-slate-600">{{ ventasFiltradas.length }} ventas filtradas</p>
      </template>

      <template v-if="totalPages > 1" #pagination>
        <PaginationControls
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="pageSize"
          :has-prev-page="hasPrevPage"
          :has-next-page="hasNextPage"
          @prev="prevPage"
          @next="nextPage"
          @set-page="setPage"
        />
      </template>
    </TableBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import MetricCard from '../../Components/MetricCard.vue'
import PageSizeFilter from '../../Components/PageSizeFilter.vue'
import PaginationControls from '../../Components/PaginationControls.vue'
import RefreshButton from '../../Components/RefreshButton.vue'
import SearchInput from '../../Components/SearchInput.vue'
import SelectFilter from '../../Components/SelectFilter.vue'
import TableBase from '../../Components/TableBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { useHistorialVentas } from '../../Composables/useHistorialVentas'
import { usePagination } from '../../Composables/usePagination'
import { useVistaTema } from '../../Composables/useVistaTema'
import { EstadoVenta, MetodoPago } from '../../../Domain/Constants/EstadosSistema'
import type { VentaHistorial } from '../../../Domain/Entities/VentaHistorial'
import { obtenerMensajeError } from '../../Utils/configuracion'

const vista = useVistaTema()
const { showError } = useFeedback()
const { cooperativaId } = useCooperativaActual()
const {
  ventas,
  loading,
  error,
  totalVentas,
  montoTotal,
  totalAprobadas,
  totalPendientes,
  totalBoletos,
  cargarHistorial,
} = useHistorialVentas()

const busqueda = ref('')
const fechaDesde = ref('')
const fechaHasta = ref('')
const filtroEstado = ref('Todos')
const filtroMetodo = ref('Todos')
const detalleAbierto = ref<Set<number>>(new Set())
const cargandoLista = computed(() => loading.value && !ventas.value.length)

const opcionesEstado = [
  { value: 'Todos', label: 'Todos' },
  { value: EstadoVenta.PENDIENTE, label: 'Pendiente' },
  { value: EstadoVenta.APROBADA_PAGO, label: 'Aprobada' },
  { value: EstadoVenta.CANCELADA, label: 'Cancelada' },
]

const opcionesMetodo = [
  { value: 'Todos', label: 'Todos' },
  { value: MetodoPago.EFECTIVO, label: 'Efectivo' },
  { value: MetodoPago.TRANSFERENCIA, label: 'Transferencia' },
  { value: MetodoPago.DEPOSITO, label: 'Depósito' },
  { value: MetodoPago.TARJETA, label: 'Tarjeta' },
]

const columnas = [
  { key: 'venta', label: 'Venta' },
  { key: 'ruta', label: 'Ruta y vendedor' },
  { key: 'cedulas', label: 'Pasajeros' },
  { key: 'estado', label: 'Estado', align: 'center' as const },
  { key: 'metodo', label: 'Método' },
  { key: 'total', label: 'Total', align: 'right' as const },
  { key: 'boletos', label: 'Boletos', align: 'center' as const },
  { key: 'acciones', label: 'Detalle', align: 'right' as const },
]

function formatearPrecio(valor: number): string {
  return Number(valor ?? 0).toFixed(2)
}

function formatearFecha(valor?: string | null): string {
  if (!valor) return 'Fecha no registrada'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return 'Fecha no registrada'
  return fecha.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function fechaISO(valor?: string | null): string {
  if (!valor) return ''
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  const local = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function normalizar(valor: string): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function textoBusqueda(venta: VentaHistorial): string {
  return [
    `#${venta.id}`,
    String(venta.id),
    `${venta.origen} ${venta.destino}`,
    `ruta ${venta.rutaId}`,
    venta.vendedorNombre,
    venta.vendedorId ?? '',
    venta.estado,
    venta.metodoPago,
    ...venta.pasajeros.flatMap((pasajero) => [
      pasajero.cedula,
      pasajero.nombres,
      pasajero.apellidos,
      `asiento ${pasajero.asientoId}`,
      `boleto ${pasajero.boletoId}`,
      pasajero.codigoQr ?? '',
      pasajero.codigoBarras ?? '',
    ]),
  ]
    .filter(Boolean)
    .join(' ')
}

function etiquetaEstado(estado: string): string {
  if (estado === EstadoVenta.APROBADA_PAGO) return 'Aprobada'
  if (estado === EstadoVenta.PENDIENTE) return 'Pendiente'
  if (estado === EstadoVenta.CANCELADA) return 'Cancelada'
  return estado
}

function claseEstado(estado: string): string {
  if (estado === EstadoVenta.APROBADA_PAGO) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  }
  if (estado === EstadoVenta.PENDIENTE) {
    return 'border-amber-200 bg-amber-50 text-amber-700'
  }
  return 'border-red-200 bg-red-50 text-red-700'
}

const ventasFiltradas = computed(() => {
  const termino = normalizar(busqueda.value)
  return ventas.value.filter((venta) => {
    const fecha = fechaISO(venta.fecha)
    const coincideTexto = !termino || normalizar(textoBusqueda(venta)).includes(termino)
    const coincideDesde = !fechaDesde.value || (Boolean(fecha) && fecha >= fechaDesde.value)
    const coincideHasta = !fechaHasta.value || (Boolean(fecha) && fecha <= fechaHasta.value)
    const coincideEstado = filtroEstado.value === 'Todos' || venta.estado === filtroEstado.value
    const coincideMetodo = filtroMetodo.value === 'Todos' || venta.metodoPago === filtroMetodo.value

    return coincideTexto && coincideDesde && coincideHasta && coincideEstado && coincideMetodo
  })
})

const {
  currentPage,
  pageSize,
  totalItems,
  totalPages,
  paginatedItems: ventasPaginadas,
  hasPrevPage,
  hasNextPage,
  prevPage,
  nextPage,
  setPage,
} = usePagination(ventasFiltradas, { initialPageSize: 10 })

watch([busqueda, fechaDesde, fechaHasta, filtroEstado, filtroMetodo, pageSize], () => {
  currentPage.value = 1
})

function alternarDetalle(ventaId: number): void {
  const nuevo = new Set(detalleAbierto.value)
  if (nuevo.has(ventaId)) {
    nuevo.delete(ventaId)
  } else {
    nuevo.add(ventaId)
  }
  detalleAbierto.value = nuevo
}

function resetFiltros(): void {
  busqueda.value = ''
  fechaDesde.value = ''
  fechaHasta.value = ''
  filtroEstado.value = 'Todos'
  filtroMetodo.value = 'Todos'
  currentPage.value = 1
}

async function recargar(): Promise<void> {
  try {
    await cargarHistorial(cooperativaId.value)
    currentPage.value = 1
  } catch (err: unknown) {
    showError(
      obtenerMensajeError(err, 'No se pudo cargar el historial de ventas de la cooperativa.'),
    )
  }
}

onMounted(() => {
  void recargar()
})

watch(cooperativaId, () => {
  void recargar()
})
</script>
