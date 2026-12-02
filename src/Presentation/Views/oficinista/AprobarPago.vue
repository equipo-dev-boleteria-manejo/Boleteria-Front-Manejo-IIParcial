<template>
  <div class="space-y-6">
    <!-- Tarjetas de Métricas / KPIs -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen de pagos por validar">
      <MetricCard
        title="Ventas pendientes"
        :value="cargandoLista && !ventasPendientes.length ? '—' : totalPendientes"
        icon="🧾"
        description="Transferencias por validar"
        variant="default"
      />
      <MetricCard
        title="Monto por validar"
        :value="cargandoLista && !ventasPendientes.length ? '—' : `$${formatearPrecio(montoPendiente)}`"
        icon="💰"
        description="Total en comprobantes"
        variant="default"
      />
      <MetricCard
        title="Con comprobante"
        :value="cargandoLista && !ventasPendientes.length ? '—' : conComprobante"
        icon="📎"
        description="Listas para revisar"
        variant="success"
      />
      <MetricCard
        title="Sin comprobante"
        :value="cargandoLista && !ventasPendientes.length ? '—' : sinComprobante"
        icon="⚠️"
        description="Requieren atención"
        variant="danger"
      />
    </section>

    <!-- Estado de error global -->
    <div
      v-if="errorCarga"
      role="alert"
      aria-live="assertive"
      class="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm sm:flex-row sm:items-start sm:justify-between"
    >
      <div class="flex items-start gap-2.5">
        <span class="text-base" aria-hidden="true">⚠️</span>
        <div>
          <p class="font-bold">No se pudo completar la operación</p>
          <p class="mt-0.5 text-xs leading-relaxed">{{ errorCarga }}</p>
        </div>
      </div>
      <button
        type="button"
        class="self-start rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
        @click="errorCarga = null"
      >
        Descartar
      </button>
    </div>

    <!-- Barra de Búsqueda y Filtros Unificada -->
    <div class="flex flex-col md:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs">
      <div class="w-full md:w-80">
        <SearchInput
          v-model="busqueda"
          placeholder="Buscar por venta, ruta o vendedor..."
        />
      </div>

      <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
        <SelectFilter
          label="Comprobante:"
          v-model="filtroComprobante"
          :options="opcionesComprobante"
        />

        <PageSizeFilter v-model="pageSize" :options="[5, 10, 20, 50]" />

        <RefreshButton :loading="cargandoLista" @click="recargar" />

        <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="irAVentaBoletos">
          <span aria-hidden="true">🎟️</span>
          Vender en taquilla
        </ButtonBase>
      </div>
    </div>

    <!-- Catálogo de ventas pendientes -->
    <TableBase
      :columns="columnas"
      :loading="cargandoLista && !ventasPendientes.length"
      :empty="ventasFiltradas.length === 0"
      :empty-icon="ventasPendientes.length ? '🔍' : '✅'"
      :empty-title="ventasPendientes.length ? 'No se encontraron ventas' : 'No hay pagos por validar'"
      :empty-description="
        ventasPendientes.length
          ? 'No existen ventas que coincidan con la búsqueda o el filtro de comprobante.'
          : 'Las compras por transferencia aparecerán aquí hasta que apruebes o rechaces el comprobante.'
      "
      aria-label="Ventas pendientes de validación"
    >
      <template v-if="ventasPendientes.length" #empty-action>
        <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="resetFiltros">
          Restablecer Filtros
        </ButtonBase>
      </template>

      <tr
        v-for="venta in ventasPaginadas"
        :key="venta.id"
        class="hover:bg-slate-50/50 transition-colors"
      >
        <td class="px-6 py-3">
          <div class="font-bold text-slate-900 text-sm leading-tight">Venta #{{ venta.id }}</div>
          <div class="text-slate-400 text-xs">{{ venta.metodoPago }}</div>
        </td>
        <td class="px-6 py-3">
          <div class="font-bold text-slate-900">
            {{ venta.ciudadOrigenVenta }} → {{ venta.ciudadDestinoVenta }}
          </div>
          <div class="text-slate-400 text-xs">Ruta #{{ venta.rutaId }}</div>
        </td>
        <td class="px-6 py-3 text-slate-500">{{ formatearFecha(venta.fechaVenta) }}</td>
        <td class="px-6 py-3">
          <span class="truncate font-mono text-[11px] text-slate-500">
            {{ venta.usuarioVendedorId || 'No registrado' }}
          </span>
        </td>
        <td class="px-6 py-3 text-center">
          <span
            class="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs"
            :class="
              tieneComprobante(venta)
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            "
          >
            {{ tieneComprobante(venta) ? 'Adjunto' : 'Sin comprobante' }}
          </span>
        </td>
        <td class="px-6 py-3 text-right font-black text-slate-900">
          ${{ formatearPrecio(venta.total) }}
        </td>
        <td class="px-6 py-3 text-right">
          <div class="flex items-center justify-end gap-2">
            <ActionButton
              action="primary"
              :class="vista.botonSuave"
              label="Revisar pago"
              :loading="cargandoDetalle && ventaSeleccionada?.id === venta.id"
              :disabled="procesando"
              :aria-label="`Revisar el pago de la venta ${venta.id}`"
              @click="abrirVenta(venta)"
            >
              <template #icon>
                <svg
                  class="h-3.5 w-3.5" :class="vista.acentoTexto"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </template>
            </ActionButton>
          </div>
        </td>
      </tr>

      <template v-if="ventasFiltradas.length > 0" #footer>
        <p>Las ventas con comprobante pueden aprobarse; las que no tienen requieren atención.</p>
        <p class="font-semibold text-slate-600">{{ ventasFiltradas.length }} ventas listadas</p>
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

    <ModalDetalleVenta
      v-model="modalAbierto"
      :venta="ventaSeleccionada"
      :boletos="boletosVenta"
      :loading="procesando"
      @approve="aprobar"
      @reject="rechazar"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ActionButton from '../../Components/ActionButton.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import MetricCard from '../../Components/MetricCard.vue'
import ModalDetalleVenta from '../../Components/ModalDetalleVenta.vue'
import PageSizeFilter from '../../Components/PageSizeFilter.vue'
import PaginationControls from '../../Components/PaginationControls.vue'
import RefreshButton from '../../Components/RefreshButton.vue'
import SearchInput from '../../Components/SearchInput.vue'
import SelectFilter from '../../Components/SelectFilter.vue'
import TableBase from '../../Components/TableBase.vue'
import { useAuthStore } from '../../Store/authStore'
import { useControlBoletos } from '../../Composables/useControlBoletos'
import { usePagination } from '../../Composables/usePagination'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'
import type { Venta } from '../../../Domain/Entities/Venta'
import {
  MENSAJE_SESION_REQUERIDA,
  MENSAJE_SUPABASE_NO_CONFIGURADO,
  obtenerMensajeError,
  supabaseConfigurado,
} from '../../Utils/configuracion'

const router = useRouter()
const authStore = useAuthStore()
const vista = useVistaTema()
const { showError, showSuccess, confirm } = useFeedback()
const {
  ventasPendientes,
  boletosVenta,
  totalPendientes,
  montoPendiente,
  loading,
  cargarVentasPendientes,
  cargarBoletosVenta,
  aprobarPago,
  rechazarPago,
} = useControlBoletos()

const modalAbierto = ref(false)
const ventaSeleccionada = ref<Venta | null>(null)
const cargandoDetalle = ref(false)
const procesando = ref(false)
const errorCarga = ref<string | null>(null)
const cargandoLista = computed(() => loading.value && !procesando.value)

// Filtros y búsqueda
const busqueda = ref('')
const filtroComprobante = ref<string>('Todos')

const opcionesComprobante = [
  { value: 'Todos', label: 'Todos' },
  { value: 'ConComprobante', label: 'Con comprobante' },
  { value: 'SinComprobante', label: 'Sin comprobante' },
]

const columnas = [
  { key: 'venta', label: 'Venta' },
  { key: 'ruta', label: 'Ruta' },
  { key: 'fecha', label: 'Fecha' },
  { key: 'vendedor', label: 'Vendedor' },
  { key: 'comprobante', label: 'Comprobante', align: 'center' as const },
  { key: 'total', label: 'Total', align: 'right' as const },
  { key: 'acciones', label: 'Acciones', align: 'right' as const },
]

function formatearPrecio(valor: number): string {
  return Number(valor ?? 0).toFixed(2)
}

function formatearFecha(valor?: Date | string | null): string {
  if (!valor) return 'Fecha no registrada'
  const fecha = valor instanceof Date ? valor : new Date(valor)
  if (Number.isNaN(fecha.getTime())) return 'Fecha no registrada'
  return fecha.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function tieneComprobante(venta: Venta): boolean {
  return Boolean(venta.comprobanteUrl && venta.comprobanteUrl.trim())
}

const conComprobante = computed(
  () => ventasPendientes.value.filter(tieneComprobante).length,
)
const sinComprobante = computed(
  () => ventasPendientes.value.length - conComprobante.value,
)

const ventasFiltradas = computed(() =>
  ventasPendientes.value.filter((venta) => {
    const termino = busqueda.value.toLowerCase().trim()
    const coincideBusqueda =
      !termino ||
      String(venta.id ?? '').includes(termino) ||
      `${venta.ciudadOrigenVenta} ${venta.ciudadDestinoVenta}`
        .toLowerCase()
        .includes(termino) ||
      String(venta.usuarioVendedorId ?? '').toLowerCase().includes(termino)

    const tiene = tieneComprobante(venta)
    const coincideComprobante =
      filtroComprobante.value === 'Todos' ||
      (filtroComprobante.value === 'ConComprobante' && tiene) ||
      (filtroComprobante.value === 'SinComprobante' && !tiene)

    return coincideBusqueda && coincideComprobante
  }),
)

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

watch([busqueda, filtroComprobante, pageSize], () => {
  currentPage.value = 1
})

function resetFiltros(): void {
  busqueda.value = ''
  filtroComprobante.value = 'Todos'
  currentPage.value = 1
}

async function recargar(): Promise<void> {
  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }

  try {
    await cargarVentasPendientes()
    errorCarga.value = null
    currentPage.value = 1
  } catch (error) {
    errorCarga.value = obtenerMensajeError(error, 'No se pudieron cargar las ventas pendientes de validación.')
    showError(errorCarga.value)
  }
}

function irAVentaBoletos(): void {
  void router.push('/oficinista/venta-boletos')
}

async function abrirVenta(venta: Venta): Promise<void> {
  if (!venta.id) {
    showError('La venta seleccionada no tiene un identificador válido.')
    return
  }

  ventaSeleccionada.value = venta
  cargandoDetalle.value = true

  try {
    await cargarBoletosVenta(venta.id)
    modalAbierto.value = true
  } catch (error) {
    showError(
      obtenerMensajeError(error, 'No se pudieron cargar los boletos de la venta seleccionada.'),
    )
  } finally {
    cargandoDetalle.value = false
  }
}

function cerrarModal(): void {
  modalAbierto.value = false
  ventaSeleccionada.value = null
}

async function aprobar(): Promise<void> {
  const venta = ventaSeleccionada.value
  if (!venta?.id) return

  if (!authStore.user?.id) {
    showError(MENSAJE_SESION_REQUERIDA)
    return
  }
  if (!tieneComprobante(venta)) {
    showError('Esta venta no tiene un comprobante asociado y no puede aprobarse.')
    return
  }
  if (!boletosVenta.value.length) {
    showError('No se encontraron boletos asociados a esta venta. No es posible aprobarla.')
    return
  }

  const confirmado = await confirm({
    title: 'Aprobar pago',
    message: `¿Confirmas que el comprobante de la venta #${venta.id} por $${formatearPrecio(
      venta.total,
    )} es válido? Los boletos quedarán emitidos.`,
    confirmText: 'Aprobar pago',
    cancelText: 'Cancelar',
    type: 'warning',
  })
  if (!confirmado) return

  procesando.value = true
  try {
    await aprobarPago(venta.id, authStore.user.id)
    cerrarModal()
    showSuccess(`La venta #${venta.id} fue aprobada y sus boletos ya están emitidos.`)
    await recargar()
  } catch (error) {
    showError(obtenerMensajeError(error, 'Ocurrió un error al aprobar la venta.'))
  } finally {
    procesando.value = false
  }
}

async function rechazar(observacion: string): Promise<void> {
  const venta = ventaSeleccionada.value
  if (!venta?.id) return

  if (!authStore.user?.id) {
    showError(MENSAJE_SESION_REQUERIDA)
    return
  }

  const confirmado = await confirm({
    title: 'Rechazar pago',
    message: observacion
      ? `¿Confirmas rechazar la venta #${venta.id}? Motivo: ${observacion}`
      : `¿Confirmas rechazar la venta #${venta.id}? Sus boletos serán cancelados.`,
    confirmText: 'Rechazar pago',
    cancelText: 'Cancelar',
    type: 'warning',
  })
  if (!confirmado) return

  procesando.value = true
  try {
    await rechazarPago(venta.id, authStore.user.id, observacion || undefined)
    cerrarModal()
    showSuccess(`La venta #${venta.id} fue rechazada y sus boletos quedaron cancelados.`)
    await recargar()
  } catch (error) {
    showError(obtenerMensajeError(error, 'Ocurrió un error al rechazar la venta.'))
  } finally {
    procesando.value = false
  }
}

onMounted(() => {
  void recargar()
})
</script>
