<template>
  <div class="space-y-6">
    <!-- Tarjetas de Métricas / KPIs -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen de boletos">
      <MetricCard
        title="Total Boletos"
        :value="loading && !boletos.length ? '—' : totalBoletos"
        icon="🎫"
        description="En tus compras registradas"
        variant="default"
      />
      <MetricCard
        title="Emitidos"
        :value="loading && !boletos.length ? '—' : boletosEmitidos"
        icon="✅"
        description="Listos para abordar"
        variant="success"
      />
      <MetricCard
        title="Por validar"
        :value="loading && !boletos.length ? '—' : boletosPendientes"
        icon="⏳"
        description="Esperando aprobación"
        variant="warning"
      />
      <MetricCard
        title="Total gastado"
        :value="loading && !boletos.length ? '—' : `$${formatearPrecio(totalGastado)}`"
        icon="💳"
        description="Invertido en pasajes"
        variant="default"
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
    <div class="flex flex-col md:flex-row items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 shadow-xs" :class="vista.borde">
      <div class="w-full md:w-80">
        <SearchInput
          v-model="cedula"
          placeholder="Ingresa la cédula del pasajero (10 dígitos)..."
        />
      </div>

      <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
        <PageSizeFilter v-model="pageSize" :options="[5, 10, 20, 50]" />

        <ButtonBase type="button" :loading="loading" :disabled="loading" :class="vista.boton" @click="buscar">
          <span aria-hidden="true">🔎</span>
          Consultar
        </ButtonBase>

        <RefreshButton :loading="loading" @click="buscar" />
      </div>
    </div>

    <p class="text-[11px] leading-relaxed text-slate-400">
      Consulta con la cédula registrada al momento de la compra. Si iniciaste sesión,
      usamos automáticamente la cédula de tu perfil.
    </p>

    <!-- Catálogo de boletos -->
    <TableBase
      :columns="columnas"
      :loading="loading && !boletos.length"
      :empty="grupos.length === 0"
      empty-icon="🎫"
      empty-title="No encontramos boletos"
      empty-description="Revisa que la cédula sea correcta o realiza una compra en la sección de búsqueda de rutas."
      aria-label="Historial de boletos"
    >
      <tr
        v-for="grupo in gruposPaginados"
        :key="grupo.ventaId"
        class="transition-colors hover:bg-slate-50"
      >
        <td class="px-6 py-3">
          <div class="font-bold text-slate-900 text-sm leading-tight">Venta #{{ grupo.ventaId }}</div>
          <div class="text-slate-400 text-xs">Ruta #{{ grupo.rutaId }}</div>
        </td>
        <td class="px-6 py-3">
          <span class="font-bold text-slate-900">{{ etiquetaRuta(grupo) }}</span>
        </td>
        <td class="px-6 py-3 text-slate-500">{{ formatearFechaGrupo(grupo) }}</td>
        <td class="px-6 py-3 text-center">
          <span class="inline-flex items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-bold" :class="vista.chip">
            {{ grupo.boletos.length }}
          </span>
        </td>
        <td class="px-6 py-3 text-right font-black text-slate-900">
          ${{ formatearPrecio(grupo.total) }}
        </td>
        <td class="px-6 py-3 text-center">
          <span
            class="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs"
            :class="claseEstado(grupo.estado)"
          >
            {{ grupo.estado }}
          </span>
        </td>
        <td class="px-6 py-3 text-right">
          <div class="flex items-center justify-end gap-2">
            <ActionButton
              action="primary"
              label="Comprobante"
              :aria-label="`Ver comprobante de la venta ${grupo.ventaId}`"
              @click="abrirComprobante(grupo)"
            >
              <template #icon>
                <svg
                  class="h-3.5 w-3.5"
                  :class="vista.acentoTexto"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </template>
            </ActionButton>
            <ActionButton
              v-for="(boleto, indiceBoleto) in grupo.boletos"
              :key="boleto.id ?? `${grupo.ventaId}-${indiceBoleto}`"
              action="success"
              label="Descargar"
              :aria-label="`Descargar boleto del asiento ${boleto.asientoId} de la venta ${grupo.ventaId}`"
              :loading="descargando === `${grupo.ventaId}-${boleto.asientoId}`"
              @click="descargarBoleto(grupo, boleto)"
            >
              <template #icon>
                <svg
                  class="h-3.5 w-3.5 text-emerald-600"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 3v12m0 0l4-4m-4 4l-4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                  />
                </svg>
              </template>
            </ActionButton>
          </div>
        </td>
      </tr>

      <template v-if="grupos.length > 0" #footer>
        <p>Los boletos se agrupan por venta y se listan del más reciente al más antiguo.</p>
        <p class="font-semibold text-slate-600">{{ grupos.length }} compras listadas</p>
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

    <ComprobanteBoletoModal
      v-model="mostrarComprobante"
      :boletos="boletosSeleccionados"
      :contexto="comprobanteContexto"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import ActionButton from '../../Components/ActionButton.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import MetricCard from '../../Components/MetricCard.vue'
import PageSizeFilter from '../../Components/PageSizeFilter.vue'
import PaginationControls from '../../Components/PaginationControls.vue'
import RefreshButton from '../../Components/RefreshButton.vue'
import SearchInput from '../../Components/SearchInput.vue'
import TableBase from '../../Components/TableBase.vue'
import ComprobanteBoletoModal from '../../Components/ComprobanteBoletoModal.vue'
import { useAuthStore } from '../../Store/authStore'
import { usePagination } from '../../Composables/usePagination'
import { useFeedback } from '../../Composables/useFeedback'
import { useRutas } from '../../Composables/useRutas'
import { useTickets } from '../../Composables/useTickets'
import { useVistaTema } from '../../Composables/useVistaTema'
import type { Boleto } from '../../../Domain/Entities/Boleto'
import type { IVentaRepository } from '../../../Domain/Repositories/IVentaRepository'
import { useComprobanteVenta } from '../../Composables/useComprobanteVenta'
import type { RutaDisponible } from '../../Utils/rutasDisponibles'
import { construirRutasDisponibles } from '../../Utils/rutasDisponibles'
import { abrirComprobante as abrirUrlComprobante, descargarBoletoComoHtml } from '../../Utils/descargaBoleto'
import {
  MENSAJE_SUPABASE_NO_CONFIGURADO,
  obtenerMensajeError,
  supabaseConfigurado,
} from '../../Utils/configuracion'

interface GrupoBoletos {
  ventaId: number
  rutaId: number
  boletos: Boleto[]
  total: number
  estado: string
  creadoEn: number
  ruta: RutaDisponible | null
}

interface ContextoComprobanteVista {
  origen?: string
  destino?: string
  fecha?: string
  horaSalida?: string
  estado?: string
  total?: number
  ventaId?: number
}

const props = defineProps<{
  /** Repositorio inyectable para resolver la URL del comprobante de una venta. */
  ventaRepo?: IVentaRepository
}>()

const { obtenerUrlComprobante } = useComprobanteVenta(props.ventaRepo)
const vista = useVistaTema()
const authStore = useAuthStore()
const { showError } = useFeedback()
const { boletos, loading, gruposPorVenta, totalBoletos, totalGastado, cargarHistorial } = useTickets()
const {
  rutas,
  buses,
  frecuencias,
  cargarRutas,
  cargarBuses,
  cargarFrecuencias,
} = useRutas()

const cedula = ref(authStore.user?.cedula ?? '')
const mostrarComprobante = ref(false)
const grupoSeleccionado = ref<GrupoBoletos | null>(null)
const errorCarga = ref<string | null>(null)
const descargando = ref<string | null>(null)

const columnas = [
  { key: 'venta', label: 'Venta' },
  { key: 'ruta', label: 'Ruta' },
  { key: 'fecha', label: 'Fecha' },
  { key: 'boletos', label: 'Boletos', align: 'center' as const },
  { key: 'total', label: 'Total', align: 'right' as const },
  { key: 'estado', label: 'Estado', align: 'center' as const },
  { key: 'acciones', label: 'Acciones', align: 'right' as const },
]

const rutasPorId = computed(() => {
  const mapa = new Map<number, RutaDisponible>()
  construirRutasDisponibles(rutas.value, frecuencias.value, buses.value, {
    incluirNoVendibles: true,
  }).forEach((item) => {
    if (item.ruta.id !== undefined) mapa.set(item.ruta.id, item)
  })
  return mapa
})

const grupos = computed<GrupoBoletos[]>(() =>
  gruposPorVenta.value.map((grupo) => ({
    ...grupo,
    ruta: rutasPorId.value.get(grupo.rutaId) ?? null,
  })),
)

const {
  currentPage,
  pageSize,
  totalItems,
  totalPages,
  paginatedItems: gruposPaginados,
  hasPrevPage,
  hasNextPage,
  prevPage,
  nextPage,
  setPage,
} = usePagination(grupos, { initialPageSize: 10 })

const boletosEmitidos = computed(
  () =>
    boletos.value.filter((boleto) => {
      const estado = String(boleto.estado ?? '').toLowerCase()
      return (
        estado.includes('emitido') ||
        estado.includes('aprobado') ||
        estado.includes('abordado')
      )
    }).length,
)

const boletosPendientes = computed(
  () =>
    boletos.value.filter((boleto) => {
      const estado = String(boleto.estado ?? '').toLowerCase()
      return estado.includes('proceso') || estado.includes('pendiente')
    }).length,
)

const boletosSeleccionados = computed(() => grupoSeleccionado.value?.boletos ?? [])

const comprobanteContexto = computed<ContextoComprobanteVista | null>(() => {
  const grupo = grupoSeleccionado.value
  if (!grupo) return null

  return {
    origen: grupo.ruta?.origen,
    destino: grupo.ruta?.destino,
    fecha: grupo.ruta?.fecha,
    horaSalida: grupo.ruta?.horaSalida,
    estado: grupo.estado,
    total: grupo.total,
    ventaId: grupo.ventaId,
  }
})

watch(pageSize, () => {
  currentPage.value = 1
})

function formatearPrecio(valor: number): string {
  return Number(valor ?? 0).toFixed(2)
}

function etiquetaRuta(grupo: GrupoBoletos): string {
  if (!grupo.ruta) return `Ruta #${grupo.rutaId}`
  return `${grupo.ruta.origen} → ${grupo.ruta.destino}`
}

function formatearFechaGrupo(grupo: GrupoBoletos): string {
  const fecha = grupo.ruta?.fecha
  if (fecha) {
    const fechaDate = new Date(`${fecha}T00:00:00`)
    if (!Number.isNaN(fechaDate.getTime())) {
      return fechaDate.toLocaleDateString('es-EC', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    }
  }

  const creado = grupo.boletos.find((boleto) => boleto.createdAt)?.createdAt
  if (creado) {
    const fechaDate = new Date(creado)
    if (!Number.isNaN(fechaDate.getTime())) {
      return fechaDate.toLocaleDateString('es-EC', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    }
  }

  return 'Fecha por confirmar'
}

function claseEstado(valor: string): string {
  const estado = String(valor ?? '').toLowerCase()
  if (estado.includes('cancel')) {
    return 'bg-red-50 text-red-700 ring-1 ring-red-200'
  }
  if (estado.includes('proceso') || estado.includes('pendiente')) {
    return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  }
  if (estado.includes('abord')) {
    return 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
  }
  return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
}

async function cargarCatalogoRutas(): Promise<void> {
  try {
    await Promise.all([cargarRutas(), cargarFrecuencias(), cargarBuses()])
  } catch {
    /* El catálogo de rutas solo enriquece la vista; no bloquea los boletos. */
  }
}

async function cargarHistorialActual(): Promise<void> {
  const valor = cedula.value.replace(/\D/g, '').trim()
  cedula.value = valor

  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }
  if (!valor) {
    showError('Ingresa la cédula del pasajero para consultar sus boletos.')
    return
  }

  try {
    await cargarHistorial(valor)
    errorCarga.value = null
    currentPage.value = 1
  } catch (error) {
    errorCarga.value = obtenerMensajeError(error, 'No se pudo cargar el historial de boletos.')
    showError(errorCarga.value)
  }
}

function buscar(): void {
  void cargarHistorialActual()
}

function abrirComprobante(grupo: GrupoBoletos): void {
  grupoSeleccionado.value = grupo
  mostrarComprobante.value = true
}

async function descargarBoleto(grupo: GrupoBoletos, boleto: Boleto): Promise<void> {
  const clave = `${grupo.ventaId}-${boleto.asientoId}`
  descargando.value = clave

  try {
    const url = await obtenerUrlComprobante(grupo.ventaId)
    if (url && abrirUrlComprobante(url)) return

    const pasajero = `${boleto.nombresPasajero ?? ''} ${boleto.apellidosPasajero ?? ''}`.trim()
    descargarBoletoComoHtml({
      pasajero: pasajero || 'Pasajero no registrado',
      cedula: boleto.cedulaPasajero,
      ruta: etiquetaRuta(grupo),
      bus: grupo.ruta?.bus?.numero ? `Bus ${grupo.ruta.bus.numero}` : undefined,
      asiento: boleto.asientoId,
      fechaHora: [formatearFechaGrupo(grupo), grupo.ruta?.horaSalida]
        .filter(Boolean)
        .join(' · '),
      total: boleto.precioFinal ?? 0,
      estado: boleto.estado ?? grupo.estado,
      codigo: boleto.codigoBarras ?? boleto.codigoQr ?? undefined,
    })
  } finally {
    descargando.value = null
  }
}

watch(
  () => authStore.user,
  (usuarioActual) => {
    if (usuarioActual?.cedula && !cedula.value) {
      cedula.value = usuarioActual.cedula
      void cargarHistorialActual()
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }

  void cargarCatalogoRutas()

  if (cedula.value) {
    void cargarHistorialActual()
  }
})
</script>
