<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: historial del chofer -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            🧭
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Panel del chofer
            </p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Historial de Viajes</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Consulta las frecuencias ya programadas para tu unidad, con el estado de inicio
              registrado en cada hoja de ruta. No modifica la operación: solo informa tu trayectoria.
            </p>
          </div>
        </div>
        <span class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold ring-1 ring-white/20" :class="vista.descripcion">
          🚌 Solo tus unidades
        </span>
      </div>
    </section>

    <!-- Resumen -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen del historial">
      <div class="rounded-2xl border bg-white px-4 py-3 shadow-sm" :class="vista.borde">
        <p class="text-2xl font-black" :class="vista.acentoTexto">{{ viajes.length }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Viajes asignados</p>
      </div>
      <div class="rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
        <p class="text-2xl font-black text-emerald-600">{{ iniciados }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Iniciados</p>
      </div>
      <div class="rounded-2xl border border-amber-100 bg-white px-4 py-3 shadow-sm">
        <p class="text-2xl font-black text-amber-600">{{ pendientes }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sin iniciar</p>
      </div>
      <div class="rounded-2xl border bg-white px-4 py-3 shadow-sm" :class="vista.borde">
        <p class="text-2xl font-black" :class="vista.acentoTexto">{{ unidades.length }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unidades usadas</p>
      </div>
    </section>

    <!-- Filtros -->
    <CardBase title="Filtrar historial" subtitle="Rango de fechas y estado de inicio de la frecuencia.">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <InputBase id="historial-desde" v-model="desde" label="Desde" type="date" />
        <InputBase id="historial-hasta" v-model="hasta" label="Hasta" type="date" />
        <div>
          <label for="historial-estado" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
            Estado
          </label>
          <select
            id="historial-estado"
            v-model="estado"
            class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2"
            :class="vista.foco"
          >
            <option value="Todos">Todos</option>
            <option value="Iniciados">Iniciados</option>
            <option value="Pendientes">Sin iniciar</option>
          </select>
        </div>
        <div class="flex gap-2">
          <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="desde = hoy; hasta = hoy">
            Hoy
          </ButtonBase>
          <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="limpiarFiltros">
            Limpiar
          </ButtonBase>
        </div>
      </div>
    </CardBase>

    <!-- Listado -->
    <CardBase
      :title="`Viajes registrados (${viajesFiltrados.length})`"
      subtitle="Se listan de más reciente a más antiguo. El estado se toma de la hoja de ruta asignada."
    >
      <div v-if="cargando" class="py-10 text-center text-xs font-bold text-slate-500" role="status">
        Sincronizando hojas de ruta…
      </div>

      <div v-else-if="!viajesFiltrados.length" class="py-10 text-center">
        <div class="text-4xl">🛣️</div>
        <h3 class="mt-3 text-sm font-black text-slate-800">No hay viajes en este rango</h3>
        <p class="mx-auto mt-1 max-w-md text-xs text-slate-500">
          Verifica las fechas o confirma que tus unidades estén asignadas en las rutas programadas.
        </p>
      </div>

      <div v-else class="space-y-3">
        <article
          v-for="viaje in viajesFiltrados"
          :key="viaje.clave"
          class="rounded-2xl border bg-white p-4 shadow-sm transition"
          :class="vista.borde"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-black" :class="vista.chip">
                {{ viaje.frecuencia.horaSalida }}
              </div>
              <div>
                <h3 class="text-sm font-black text-slate-900">
                  {{ viaje.frecuencia.cantonOrigen }} → {{ viaje.frecuencia.cantonDestino }}
                </h3>
                <p class="mt-0.5 text-[11px] font-semibold text-slate-500">
                  {{ formatearFecha(viaje.celda.fecha) }} ·
                  {{ viaje.frecuencia.provinciaOrigen }} → {{ viaje.frecuencia.provinciaDestino }}
                </p>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    Hoja #{{ viaje.hoja.id }}
                  </span>
                  <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" :class="vista.chip">
                    Bus {{ viaje.busNumero }}<template v-if="viaje.busPlaca"> · {{ viaje.busPlaca }}</template>
                  </span>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                    :class="viaje.hoja.estado === 'Publicada' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'"
                  >
                    {{ viaje.hoja.estado }}
                  </span>
                </div>
              </div>
            </div>

            <span
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ring-1"
              :class="viaje.celda.iniciada
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                : 'bg-amber-50 text-amber-700 ring-amber-200'"
            >
              {{ viaje.celda.iniciada ? '✅ Ruta iniciada' : '⏳ Sin iniciar' }}
            </span>
          </div>

          <div class="mt-4 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500">
            {{ viaje.frecuencia.esDirecto ? 'Servicio directo' : `Con ${viaje.frecuencia.paradas.length} parada(s)` }}
            · Tarifa base ${{ viaje.frecuencia.tarifaBase.toFixed(2) }}
          </div>
        </article>
      </div>
    </CardBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import { useRutas } from '../../Composables/useRutas'
import { useVistaTema } from '../../Composables/useVistaTema'
import { supabaseConfigurado } from '../../Utils/configuracion'
import type {
  CeldaHojaRuta,
  FrecuenciaOperativa,
  HojaRutaAutomatizada,
} from '../../../Domain/Entities/Operacion'

interface ViajeHistorial {
  clave: string
  hoja: HojaRutaAutomatizada
  celda: CeldaHojaRuta
  frecuencia: FrecuenciaOperativa
  busNumero: string
  busPlaca: string
}

const vista = useVistaTema()
const { authStore, operacion, cooperativaId } = useCooperativaActual()
const { showError } = useFeedback()
const remoto = useOperacionRemota()
const { rutas, cargarRutas } = useRutas()

const hoy = ref(operacion.hoyISO())
const desde = ref('')
const hasta = ref<string>(hoy.value)
const estado = ref<'Todos' | 'Iniciados' | 'Pendientes'>('Todos')
const cargando = ref(false)

const viajes = computed<ViajeHistorial[]>(() => {
  const choferId = authStore.user?.id
  if (!choferId) return []

  const busesAsignados = new Set(
    rutas.value
      .filter((ruta) => ruta.choferId === choferId)
      .map((ruta) => ruta.busId),
  )
  if (!busesAsignados.size) return []

  const resultado: ViajeHistorial[] = []
  operacion.hojas
    .filter(
      (hoja) =>
        hoja.cooperativaId === cooperativaId.value &&
        (hoja.estado === 'Guardada' || hoja.estado === 'Publicada'),
    )
    .forEach((hoja) => {
      hoja.celdas.forEach((celda) => {
        if (!celda.busId || celda.descanso || !busesAsignados.has(celda.busId)) return
        const frecuencia = operacion.frecuencias.find((item) => item.id === celda.frecuenciaId)
        if (!frecuencia) return
        const bus = operacion.buses.find((item) => item.id === celda.busId)
        resultado.push({
          clave: `${hoja.id}-${celda.frecuenciaId}-${celda.fecha}`,
          hoja,
          celda,
          frecuencia,
          busNumero: bus?.numero ?? String(celda.busId),
          busPlaca: bus?.placa ?? '',
        })
      })
    })

  return resultado.sort((a, b) =>
    `${b.celda.fecha}${b.frecuencia.horaSalida}`.localeCompare(
      `${a.celda.fecha}${a.frecuencia.horaSalida}`,
    ),
  )
})

const viajesFiltrados = computed(() =>
  viajes.value.filter((viaje) => {
    if (desde.value && viaje.celda.fecha < desde.value) return false
    if (hasta.value && viaje.celda.fecha > hasta.value) return false
    if (estado.value === 'Iniciados' && !viaje.celda.iniciada) return false
    if (estado.value === 'Pendientes' && viaje.celda.iniciada) return false
    return true
  }),
)

const iniciados = computed(() => viajes.value.filter((viaje) => viaje.celda.iniciada).length)
const pendientes = computed(() => viajes.value.length - iniciados.value)
const unidades = computed(() =>
  Array.from(new Set(viajes.value.map((viaje) => viaje.celda.busId).filter(Boolean))),
)

function formatearFecha(valor: string): string {
  if (!valor) return '—'
  const fecha = new Date(`${valor}T00:00:00`)
  if (Number.isNaN(fecha.getTime())) return valor
  return fecha.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
}

function limpiarFiltros(): void {
  desde.value = ''
  hasta.value = hoy.value
  estado.value = 'Todos'
}

onMounted(async () => {
  if (!supabaseConfigurado) return
  cargando.value = true
  try {
    await remoto.sincronizarHojasRuta(cooperativaId.value)
    await cargarRutas()
  } catch (err: unknown) {
    showError(err instanceof Error ? err.message : 'No se pudo cargar el historial de viajes.')
  } finally {
    cargando.value = false
  }
})
</script>
