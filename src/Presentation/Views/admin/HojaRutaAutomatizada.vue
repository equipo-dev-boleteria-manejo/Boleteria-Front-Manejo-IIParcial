<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: matriz de programación automática -->
    <section class="relative overflow-hidden rounded-3xl border p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute inset-0 opacity-10" aria-hidden="true" style="background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 28px 28px;"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">📅</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Rotación automática de flota</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Hoja de Ruta Automatizada</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Selecciona el grupo de buses, la fecha de inicio en el calendario y pulsa
              <strong>Generar borrador</strong>. El sistema cruza todas las frecuencias activas con
              las fechas, asigna los buses en diagonal y reserva 2 unidades para descanso por ciclo
              (N frecuencias + 2 buses).
            </p>
          </div>
        </div>
        <span class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold ring-1 ring-white/20" :class="vista.descripcion">
          🔁 N frecuencias → N + 2 buses
        </span>
      </div>
    </section>

    <!-- Controles de generación -->
    <CardBase>
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div class="w-full lg:w-72">
          <label for="hoja-grupo" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">Grupo de buses</label>
          <select
            id="hoja-grupo"
            v-model.number="grupoSeleccionado"
            class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2" :class="vista.foco"
          >
            <option v-if="!grupos.length" :value="0">No hay grupos registrados</option>
            <option v-for="grupo in grupos" :key="grupo.id" :value="grupo.id">{{ grupo.nombre }}</option>
          </select>
          <p class="mt-1 text-[10px] font-semibold text-slate-400">
            {{ frecuenciasActivas.length }} frecuencias · {{ busesGrupo.length }} buses activos
          </p>
        </div>
        <div class="w-full lg:w-52">
          <InputBase v-model="fechaInicio" id="hoja-fecha-inicio" label="Fecha de inicio / vigencia" type="date" />
        </div>
        <div class="w-full lg:w-32">
          <InputBase v-model="dias" id="hoja-dias" label="Días" type="number" min="1" max="31" />
        </div>
        <div class="flex flex-1 flex-wrap items-center justify-end gap-2">
          <ButtonBase
            :class="vista.boton"
            :disabled="!grupoSeleccionado || hojaActual?.estado === 'Publicada'"
            @click="generar"
          >
            <span aria-hidden="true">⚙️</span>
            Generar borrador
          </ButtonBase>
          <ButtonBase
            v-if="hojaActual?.estado === 'Borrador'"
            variant="secondary"
            :class="vista.boton"
            @click="guardarHoja"
          >
            Guardar hoja final
          </ButtonBase>
          <ButtonBase
            v-if="hojaActual?.estado === 'Guardada'"
            variant="success"
            @click="publicarHoja"
          >
            Publicar
          </ButtonBase>
          <ButtonBase
            v-if="hojaActual?.estado === 'Guardada'"
            variant="outline"
            :class="vista.botonSuave"
            @click="volverABorrador"
          >
            Volver a Borrador
          </ButtonBase>
        </div>
      </div>

      <div
        v-if="alerta"
        class="mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
        :class="alerta.tipo === 'error' ? 'border-red-200 bg-red-50 text-red-700' : vista.chip"
      >
        {{ alerta.mensaje }}
      </div>

      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="rounded-xl bg-slate-50 px-3 py-2">
          <p class="text-lg font-black text-slate-900">{{ frecuenciasActivas.length }}</p>
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Frecuencias activas</p>
        </div>
        <div class="rounded-xl bg-slate-50 px-3 py-2">
          <p class="text-lg font-black text-slate-900">{{ busesGrupo.length }}</p>
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Buses activos del grupo</p>
        </div>
        <div class="rounded-xl bg-slate-50 px-3 py-2">
          <p class="text-lg font-black" :class="busesSuficientes ? 'text-emerald-600' : 'text-red-600'">{{ busesRequeridos }}</p>
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Buses requeridos (N+2)</p>
        </div>
        <div class="rounded-xl bg-slate-50 px-3 py-2">
          <p class="text-lg font-black text-slate-900">{{ hojaActual ? hojaActual.dias : 0 }}</p>
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Días programados</p>
        </div>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[10px] font-bold">
        <span class="rounded-full bg-amber-100 px-2.5 py-1 uppercase tracking-wider text-amber-800">Borrador · no vendible</span>
        <span class="text-slate-400">→</span>
        <span class="rounded-full px-2.5 py-1 uppercase tracking-wider" :class="vista.chip">Guardada · pendiente de publicar</span>
        <span class="text-slate-400">→</span>
        <span class="rounded-full bg-emerald-100 px-2.5 py-1 uppercase tracking-wider text-emerald-800">Publicada · Visible y bloqueada</span>
      </div>
    </CardBase>

    <!-- Carga inicial desde Supabase -->
    <CardBase v-if="cargandoRemoto">
      <div
        class="animate-pulse space-y-4"
        role="status"
        aria-label="Cargando grupos, frecuencias y hojas de ruta"
        data-test="skeleton-operacion"
      >
        <div class="h-5 w-56 rounded bg-slate-200"></div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div v-for="indice in 4" :key="indice" class="h-16 rounded-xl bg-slate-100"></div>
        </div>
        <div class="h-32 rounded-xl bg-slate-100"></div>
      </div>
    </CardBase>

    <!-- Matriz -->
    <CardBase v-else-if="hojaActual" padding="none">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
        <div>
          <h3 class="text-sm font-black text-slate-900">Hoja #{{ hojaActual.id }} · {{ nombreGrupo(hojaActual.grupoId) }}</h3>
          <p class="text-[11px] text-slate-500">
            {{ hojaActual.fechaInicio }} → {{ operacion.sumarDias(hojaActual.fechaInicio, hojaActual.dias - 1) }}
            · {{ frecuenciasDeLaHoja.length }} frecuencias × {{ hojaActual.dias }} fechas
          </p>
        </div>
        <div class="flex items-center gap-2">
          <span class="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider" :class="estadoClase(hojaActual.estado)">
            {{ hojaActual.estado }}
          </span>
          <button
            type="button"
            class="rounded-lg border border-red-200 px-2.5 py-1 text-[10px] font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="hojaActual.estado === 'Publicada'"
            @click="eliminarHoja"
          >
            Eliminar
          </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-xs" aria-label="Matriz de hoja de ruta automatizada">
          <thead>
            <tr class="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th scope="col" class="sticky left-0 z-10 min-w-[240px] bg-slate-50 px-4 py-3">
                Origen - destino - hora
              </th>
              <th v-for="fecha in fechas" :key="fecha" scope="col" class="min-w-[104px] px-2 py-3 text-center">
                <span class="block text-slate-700">{{ etiquetaDia(fecha) }}</span>
                <span class="block text-[9px] font-bold text-slate-400">{{ fecha.slice(5) }}</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="frecuencia in frecuenciasDeLaHoja" :key="frecuencia.id" class="hover:bg-slate-50/50">
              <td class="sticky left-0 z-10 bg-white px-4 py-2">
                <p class="font-black text-slate-900">{{ etiquetaFrecuencia(frecuencia) }}</p>
                <p class="text-[10px] font-semibold text-slate-400">
                  {{ frecuencia.esDirecto ? 'Directo' : 'Con paradas' }} · ${{ frecuencia.tarifaBase.toFixed(2) }}
                </p>
              </td>
              <td v-for="fecha in fechas" :key="`${frecuencia.id}-${fecha}`" class="px-1.5 py-2 text-center">
                <template v-if="celdaDe(frecuencia.id, fecha)">
                  <select
                    :value="celdaDe(frecuencia.id, fecha)?.busId ?? ''"
                    :disabled="!puedeEditar || hojaActual?.estado === 'Publicada'"
                    class="w-full rounded-lg border px-1.5 py-1.5 text-[11px] font-bold focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
                    :class="celdaDe(frecuencia.id, fecha)?.manual ? [vista.botonSuave, 'ring-1'] : 'border-slate-200 bg-white text-slate-700'"
                    :aria-label="`Bus de ${etiquetaFrecuencia(frecuencia)} del ${fecha}`"
                    @change="cambiarBus(frecuencia.id, fecha, $event)"
                  >
                    <option value="">Sin bus</option>
                    <option v-for="bus in todosLosBuses" :key="bus.id" :value="bus.id">
                      Bus {{ bus.numero }}{{ bus.estado === 'Activo' ? '' : ' · en parada' }}
                    </option>
                  </select>
                </template>
                <span v-else class="text-[10px] font-semibold text-slate-300">—</span>
              </td>
            </tr>

            <tr class="bg-emerald-50/60 text-emerald-900">
              <td class="sticky left-0 z-10 bg-emerald-50 px-4 py-2">
                <p class="font-black">Descanso rotativo</p>
                <p class="text-[10px] font-semibold text-emerald-700">2 buses por día · sin frecuencia asignada</p>
              </td>
              <td v-for="fecha in fechas" :key="`descanso-${fecha}`" class="px-2 py-2 text-center">
                <span
                  v-for="busId in busesEnDescansoPara(fecha)"
                  :key="`${fecha}-${busId}`"
                  class="mx-0.5 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-emerald-700 ring-1 ring-emerald-200"
                >
                  🛑 {{ nombreBus(busId) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Utilización y descansos -->
      <div class="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
        <p class="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
          Rotación diagonal y días de descanso
        </p>
        <div class="flex flex-wrap gap-2">
          <span v-for="bus in todosLosBuses" :key="bus.id" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600">
            🚌 {{ bus.numero }}
            <span class="text-slate-400">{{ asignacionesDe(bus.id) }} turnos</span>
            <span v-if="descansosDe(bus.id) > 0" class="rounded-full bg-emerald-50 px-1.5 py-0.5 text-emerald-700">{{ descansosDe(bus.id) }} descanso{{ descansosDe(bus.id) > 1 ? 's' : '' }}</span>
            <span v-if="bus.estado !== 'Activo'" class="rounded-full bg-rose-50 px-1.5 py-0.5 text-rose-700">en parada</span>
          </span>
        </div>
        <p class="mt-2 text-[10px] font-semibold text-slate-500">
          Ejemplo diagonal: el bus de la primera frecuencia del día 18 pasa a la segunda frecuencia el día 19; el ciclo se repite cada {{ busesRequeridos }} buses.
        </p>
      </div>

      <div class="border-t px-5 py-2.5 text-[11px] font-semibold" :class="vista.chip">
        💡 Los clientes solo pueden comprar boletos cuando la hoja está <strong>Publicada</strong>.
        El estado <strong>Guardada</strong> todavía no habilita ventas. Los cambios manuales se resaltan con el color del rol.
      </div>
    </CardBase>

    <CardBase v-else>
      <div class="py-10 text-center">
        <div class="text-4xl">🗓️</div>
        <h3 class="mt-3 text-sm font-black text-slate-800">Aún no hay una hoja para esta fecha</h3>
        <p class="mx-auto mt-1 max-w-md text-xs text-slate-500">
          Selecciona el grupo y la fecha de inicio, luego pulsa
          <strong>Generar borrador</strong> para crear la matriz con rotación diagonal y 2 días de descanso.
        </p>
      </div>
    </CardBase>

    <!-- Incidencias e informes (informativos) -->
    <CardBase
      v-if="hojaActual && hojaActual.estado !== 'Publicada'"
      title="Incidencias y buses en parada"
      subtitle="Informativo: el reporte no altera la rotación ni la hoja administrativa."
    >
      <div class="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <p class="text-[10px] font-black uppercase tracking-wider text-slate-500">Registrar una parada</p>
          <label for="incidente-bus" class="mt-3 block text-[11px] font-bold text-slate-600">Bus</label>
          <select id="incidente-bus" v-model.number="busIncidente" class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800">
            <option v-for="bus in todosLosBuses" :key="bus.id" :value="bus.id">Bus {{ bus.numero }}{{ bus.estado === 'Activo' ? '' : ' · en parada' }}</option>
          </select>
          <label for="incidente-tipo" class="mt-3 block text-[11px] font-bold text-slate-600">Motivo</label>
          <select id="incidente-tipo" v-model="tipoIncidente" class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800">
            <option>Avería</option>
            <option>Mantenimiento</option>
            <option>Parada</option>
          </select>
          <label for="incidente-detalle" class="mt-3 block text-[11px] font-bold text-slate-600">Detalle</label>
          <input
            id="incidente-detalle"
            v-model="detalleIncidente"
            type="text"
            maxlength="120"
            placeholder="Ej. Bus 30 en mantenimiento"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2" :class="vista.foco"
          />
          <ButtonBase class="mt-3 w-full" variant="secondary" :class="vista.boton" :disabled="!busIncidente" @click="registrarParada">
            Registrar y poner en parada
          </ButtonBase>
          <button
            v-if="busSeleccionadoEnParada"
            type="button"
            class="mt-2 w-full rounded-xl border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-50"
            @click="reactivarSeleccionado"
          >
            Reactivar bus seleccionado
          </button>
        </div>

        <div>
          <p class="text-[10px] font-black uppercase tracking-wider text-slate-500">Reportes de esta hoja</p>
          <div v-if="incidentes.length" class="mt-2 space-y-2">
            <article v-for="incidente in incidentes" :key="incidente.id" class="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
              <div>
                <p class="text-xs font-black text-slate-800">
                  {{ incidente.tipo }} · {{ nombreBus(incidente.busAfectadoId) }}
                  <template v-if="incidente.busReemplazoId"> → {{ nombreBus(incidente.busReemplazoId) }}</template>
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">{{ incidente.motivo }}</p>
              </div>
              <div class="text-right">
                <p class="text-[10px] font-bold text-slate-400">{{ incidente.fecha }}</p>
                <p class="text-[10px] font-semibold text-slate-400">{{ incidente.registradoPor }}</p>
              </div>
            </article>
          </div>
          <div v-else class="mt-2 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center">
            <p class="text-2xl">📝</p>
            <p class="mt-2 text-xs font-bold text-slate-600">Sin incidencias registradas</p>
            <p class="mt-1 text-[11px] text-slate-400">Los reemplazos manuales de la matriz aparecerán aquí.</p>
          </div>
        </div>
      </div>
    </CardBase>

    <!-- Hojas existentes -->
    <CardBase v-if="hojasGrupo.length" title="Hojas generadas del grupo" subtitle="Historial de borradores, hojas guardadas y publicadas.">
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="hoja in hojasGrupo"
          :key="hoja.id"
          type="button"
          class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition" :class="vista.botonSuave"
          @click="fechaInicio = hoja.fechaInicio; dias = hoja.dias"
        >
          <span>
            <span class="block text-xs font-black text-slate-800">#{{ hoja.id }} · {{ hoja.fechaInicio }}</span>
            <span class="block text-[10px] text-slate-400">{{ hoja.dias }} días · {{ hoja.creadaPor }}</span>
          </span>
          <span class="rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider" :class="estadoClase(hoja.estado)">{{ hoja.estado }}</span>
        </button>
      </div>
    </CardBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import { useVistaTema } from '../../Composables/useVistaTema'
import { supabaseConfigurado } from '../../Utils/configuracion'
import type {
  EstadoHojaAutomatizada,
  FrecuenciaOperativa,
  HojaRutaAutomatizada,
  TipoIncidenteHoja,
} from '../../../Domain/Entities/Operacion'

const { operacion, cooperativaId, authStore } = useCooperativaActual()
const { showSuccess, showError, confirm } = useFeedback()
const vista = useVistaTema()
const remoto = useOperacionRemota()
const cargandoRemoto = ref(false)

/**
 * En modo demo (sin credenciales) la operación sigue funcionando solo en local.
 * Con Supabase configurado, cada cambio se persiste antes de darlo por hecho.
 */
async function persistir(accion: () => Promise<boolean>, mensaje: string): Promise<boolean> {
  if (!supabaseConfigurado) return true
  const ok = await accion()
  if (!ok) showError(remoto.error.value || mensaje)
  return ok
}

const grupos = computed(() => operacion.gruposDe(cooperativaId.value))
const grupoSeleccionado = ref<number>(grupos.value[0]?.id ?? 0)
const fechaInicio = ref(operacion.hoyISO())
const dias = ref<number | string>(14)
const alerta = ref<{ tipo: 'error' | 'info'; mensaje: string } | null>(null)

const busIncidente = ref<number>(0)
const tipoIncidente = ref<TipoIncidenteHoja>('Avería')
const detalleIncidente = ref('')

const frecuenciasActivas = computed(() =>
  operacion
    .frecuenciasDeGrupo(grupoSeleccionado.value, cooperativaId.value)
    .filter((f) => f.activa),
)

const busesGrupo = computed(() =>
  operacion.busesDeGrupo(grupoSeleccionado.value, cooperativaId.value),
)
const todosLosBuses = computed(() =>
  operacion.todosBusesDeGrupo(grupoSeleccionado.value, cooperativaId.value),
)
const busesRequeridos = computed(() => frecuenciasActivas.value.length + 2)

watch(grupos, (lista) => {
  if (!lista.some((g) => g.id === grupoSeleccionado.value)) {
    grupoSeleccionado.value = lista[0]?.id ?? 0
  }
}, { immediate: true })

watch(todosLosBuses, (lista) => {
  if (!lista.some((bus) => bus.id === busIncidente.value)) {
    busIncidente.value = lista[0]?.id ?? 0
  }
}, { immediate: true })
const busesSuficientes = computed(() => busesGrupo.value.length >= busesRequeridos.value)

// La matriz debe construirse con los grupos, buses y frecuencias reales de la
// cooperativa. Si Supabase no está configurado se conserva el modo demo local.
onMounted(async () => {
  if (!supabaseConfigurado) return
  cargandoRemoto.value = true
  try {
    const [gruposOk, frecuenciasOk, hojasOk] = await Promise.all([
      remoto.sincronizarGruposYBuses(cooperativaId.value),
      remoto.sincronizarFrecuencias(cooperativaId.value),
      remoto.sincronizarHojasRuta(cooperativaId.value),
    ])
    if (!gruposOk || !frecuenciasOk || !hojasOk) {
      const mensaje =
        'No se pudieron cargar buses, frecuencias y hojas reales de Supabase. Verifica la conexión antes de generar la hoja.'
      alerta.value = { tipo: 'error', mensaje }
      showError(mensaje)
    }
  } finally {
    cargandoRemoto.value = false
  }
})

const hojaActual = computed<HojaRutaAutomatizada | undefined>(() =>
  operacion.hojaDeFecha(grupoSeleccionado.value, fechaInicio.value),
)

const hojasGrupo = computed(() => operacion.hojasDeGrupo(grupoSeleccionado.value))
const puedeEditar = computed(() => Boolean(hojaActual.value && hojaActual.value.estado !== 'Publicada'))

const frecuenciasDeLaHoja = computed<FrecuenciaOperativa[]>(() => {
  if (!hojaActual.value) return []
  const ids = new Set(hojaActual.value.celdas.map((celda) => celda.frecuenciaId))
  return operacion
    .frecuenciasDeGrupo(hojaActual.value.grupoId, hojaActual.value.cooperativaId)
    .filter((frecuencia) => ids.has(frecuencia.id))
    .sort((a, b) => a.horaSalida.localeCompare(b.horaSalida))
})

const fechas = computed(() => {
  if (!hojaActual.value) return []
  return Array.from({ length: hojaActual.value.dias }, (_, index) =>
    operacion.sumarDias(hojaActual.value!.fechaInicio, index),
  )
})

const incidentes = computed(() => operacion.incidentesDeHoja(hojaActual.value?.id))
const busSeleccionadoEnParada = computed(() =>
  todosLosBuses.value.some((bus) => bus.id === busIncidente.value && bus.estado !== 'Activo'),
)

function nombreGrupo(id: number): string {
  return operacion.grupos.find((g) => g.id === id)?.nombre ?? 'Grupo'
}

function nombreBus(id: number | null | undefined): string {
  if (!id) return '—'
  return operacion.buses.find((bus) => bus.id === id)?.numero ?? String(id)
}

function etiquetaFrecuencia(frecuencia: FrecuenciaOperativa): string {
  return `${frecuencia.cantonOrigen} - ${frecuencia.cantonDestino} - ${frecuencia.horaSalida}`
}

function etiquetaDia(fecha: string): string {
  return operacion.nombreDia(fecha).slice(0, 3)
}

function celdaDe(frecuenciaId: number, fecha: string) {
  return hojaActual.value?.celdas.find((c) => c.frecuenciaId === frecuenciaId && c.fecha === fecha)
}

function asignacionesDe(busId: number): number {
  return hojaActual.value?.celdas.filter((c) => c.busId === busId).length ?? 0
}

function descansosDe(busId: number): number {
  if (!hojaActual.value) return 0
  const registrados = (hojaActual.value.descansos ?? []).filter((d) => d.busId === busId).length
  return registrados || Math.max(0, hojaActual.value.dias - asignacionesDe(busId))
}

function busesEnDescansoPara(fecha: string): number[] {
  if (!hojaActual.value) return []
  const registrados = operacion.busesEnDescanso(hojaActual.value.id, fecha)
  if (registrados.length) return registrados
  return todosLosBuses.value
    .filter((bus) => !hojaActual.value!.celdas.some((celda) => celda.fecha === fecha && celda.busId === bus.id))
    .map((bus) => bus.id)
}

function estadoClase(estado: EstadoHojaAutomatizada): string {
  if (estado === 'Publicada') return 'bg-emerald-100 text-emerald-800'
  if (estado === 'Guardada') return vista.value.chip
  return 'bg-amber-100 text-amber-800'
}

async function generar(): Promise<void> {
  alerta.value = null
  if (!grupoSeleccionado.value) {
    const mensaje = 'Registra un grupo de buses antes de generar la hoja.'
    alerta.value = { tipo: 'error', mensaje }
    showError(mensaje)
    return
  }
  if (hojaActual.value?.estado === 'Publicada') {
    const mensaje = 'Una hoja publicada no puede reemplazarse.'
    alerta.value = { tipo: 'error', mensaje }
    showError(mensaje)
    return
  }

  try {
    if (hojaActual.value) {
      const aceptado = await confirm({
        title: 'Regenerar hoja de ruta',
        message: `Ya existe la hoja #${hojaActual.value.id} para esta fecha. Se reemplazará por una nueva matriz y se perderán sus cambios manuales.`,
        type: 'warning',
        confirmText: 'Regenerar',
      })
      if (!aceptado) return
      const eliminada = await persistir(
        () => remoto.eliminarHojaRemota(hojaActual.value!.id),
        'No se pudo eliminar la hoja anterior en Supabase.',
      )
      if (!eliminada) return
      operacion.eliminarHoja(hojaActual.value.id)
    }

    const diasValidos = Math.max(1, Math.min(31, Number(dias.value) || 1))
    const hoja = operacion.crearHojaAutomatizada(
      grupoSeleccionado.value,
      fechaInicio.value,
      diasValidos,
      authStore.user?.email || 'Operador',
    )
    const guardada = await persistir(
      () => remoto.guardarHojaRemota(hoja),
      'No se pudo guardar el borrador en Supabase. La hoja local se descartó.',
    )
    if (!guardada) {
      operacion.eliminarHoja(hoja.id)
      return
    }
    showSuccess(
      `Borrador generado con ${hoja.celdas.length} turnos y ${hoja.descansos?.length ?? 0} días de descanso.`,
    )
  } catch (err: unknown) {
    const mensaje = err instanceof Error ? err.message : 'No se pudo generar la hoja de ruta.'
    alerta.value = { tipo: 'error', mensaje }
    showError(mensaje)
  }
}

async function cambiarBus(frecuenciaId: number, fecha: string, event: Event): Promise<void> {
  const valor = (event.target as HTMLSelectElement).value
  const busId = valor ? Number(valor) : null
  if (!hojaActual.value || hojaActual.value.estado === 'Publicada') return
  const anterior = celdaDe(frecuenciaId, fecha)?.busId
  if (anterior === busId) return

  try {
    const bus = todosLosBuses.value.find((item) => item.id === busId)
    const hojaId = hojaActual.value.id
    operacion.reemplazarBusEnCelda(hojaId, frecuenciaId, fecha, busId, {
      registradoPor: authStore.user?.email || 'Operador',
      motivo:
        bus && bus.estado !== 'Activo'
          ? `Reemplazo informativo: ${nombreBus(anterior)} → ${nombreBus(busId)} (bus en parada).`
          : `Reemplazo manual: ${nombreBus(anterior)} → ${nombreBus(busId)}.`,
      tipo: bus && bus.estado !== 'Activo' ? 'Parada' : 'Reemplazo',
    })
    const guardado = await persistir(
      () =>
        remoto.actualizarCeldaRemota(hojaId, frecuenciaId, fecha, {
          busId,
          manual: true,
        }),
      'No se pudo guardar el cambio de bus en Supabase.',
    )
    if (!guardado) return
    showSuccess('Bus reemplazado y reporte informativo registrado.')
  } catch (err: unknown) {
    showError(err instanceof Error ? err.message : 'No se pudo reemplazar el bus.')
    ;(event.target as HTMLSelectElement).value = String(celdaDe(frecuenciaId, fecha)?.busId ?? '')
  }
}

async function cambiarEstado(
  estado: 'Borrador' | 'Guardada' | 'Publicada',
  mensajeExito: string,
  mensajeError: string,
): Promise<void> {
  const hoja = hojaActual.value
  if (!hoja) return
  try {
    // Primero se confirma en Supabase y solo entonces se refleja el cambio en local,
    // para no dejar un estado publicado que la base de datos no reconoce.
    const guardado = await persistir(
      () => remoto.actualizarEstadoHojaRemota(hoja.id, estado),
      mensajeError,
    )
    if (!guardado) return
    operacion.cambiarEstadoHoja(hoja.id, estado)
    showSuccess(mensajeExito)
  } catch (err: unknown) {
    showError(err instanceof Error ? err.message : mensajeError)
  }
}

async function guardarHoja(): Promise<void> {
  await cambiarEstado(
    'Guardada',
    'Hoja guardada como final. La venta de boletos quedó habilitada para sus fechas.',
    'No se pudo guardar la hoja.',
  )
}

async function publicarHoja(): Promise<void> {
  await cambiarEstado(
    'Publicada',
    'Hoja publicada. Ya está visible para clientes y choferes.',
    'No se pudo publicar la hoja.',
  )
}

async function volverABorrador(): Promise<void> {
  if (hojaActual.value?.estado !== 'Guardada') return
  await cambiarEstado(
    'Borrador',
    'Hoja devuelta a borrador. La venta de boletos quedó suspendida.',
    'No se pudo devolver la hoja a borrador.',
  )
}

async function eliminarHoja(): Promise<void> {
  const hoja = hojaActual.value
  if (!hoja) return
  if (hoja.estado === 'Publicada') {
    showError('Una hoja publicada no puede eliminarse.')
    return
  }

  const aceptado = await confirm({
    title: 'Eliminar hoja de ruta',
    message: `Se eliminará la hoja #${hoja.id} del ${hoja.fechaInicio} con todas sus celdas. Esta acción no se puede deshacer.`,
    type: 'warning',
    confirmText: 'Eliminar',
  })
  if (!aceptado) return

  const eliminada = await persistir(
    () => remoto.eliminarHojaRemota(hoja.id),
    'No se pudo eliminar la hoja en Supabase.',
  )
  if (!eliminada) return
  operacion.eliminarHoja(hoja.id)
  showSuccess('Hoja de ruta eliminada.')
}

function registrarParada(): void {
  if (!hojaActual.value || hojaActual.value.estado === 'Publicada') {
    showError('Una hoja publicada no admite incidencias.')
    return
  }
  if (!busIncidente.value) {
    showError('Selecciona un bus para registrar la incidencia.')
    return
  }
  try {
    operacion.ponerBusEnParada(busIncidente.value, {
      hojaId: hojaActual.value.id,
      fecha: fechaInicio.value,
      tipo: tipoIncidente.value,
      motivo: detalleIncidente.value || `${tipoIncidente.value} del bus ${nombreBus(busIncidente.value)}.`,
      registradoPor: authStore.user?.email || 'Operador',
    })
    detalleIncidente.value = ''
    showSuccess('Incidencia registrada. El bus quedó en parada; la hoja no se modificó.')
  } catch (err: unknown) {
    showError(err instanceof Error ? err.message : 'No se pudo registrar la incidencia.')
  }
}

function reactivarSeleccionado(): void {
  if (!busIncidente.value) return
  operacion.reactivarBus(busIncidente.value)
  showSuccess(`Bus ${nombreBus(busIncidente.value)} reactivado.`)
}
</script>
