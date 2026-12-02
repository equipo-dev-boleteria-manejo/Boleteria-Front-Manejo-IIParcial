<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: panel del chofer -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            🚌
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Panel del chofer
            </p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Mis Rutas Asignadas</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Consulta únicamente las frecuencias y hojas de ruta asignadas a tu bus. Inicia la
              ruta del día para habilitar el escaneo de códigos QR en el abordaje.
            </p>
          </div>
        </div>
        <span class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold ring-1 ring-white/20" :class="vista.descripcion">
          🔒 Solo tu unidad
        </span>
      </div>
    </section>

    <!-- Controles -->
    <CardBase>
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div class="w-full lg:w-72">
          <label for="chofer-bus" class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">Mi unidad asignada</label>
          <select
            id="chofer-bus"
            v-model.number="busSeleccionado"
            class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
            :class="vista.foco"
            :disabled="unidadesDelChofer.size > 0"
          >
            <option v-for="bus in buses" :key="bus.id" :value="bus.id">
              Bus {{ bus.numero }} · {{ bus.placa }}
            </option>
          </select>
          <p class="mt-1 text-[10px] font-semibold text-slate-400">
            {{ ayudaUnidad }}
          </p>
        </div>
        <div class="w-full lg:w-52">
          <InputBase id="chofer-fecha" v-model="fecha" label="Fecha a consultar" type="date" />
        </div>
        <div class="flex flex-1 flex-wrap items-center justify-end gap-2">
          <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="fecha = hoy">Hoy</ButtonBase>
          <ButtonBase size="sm" :disabled="!fecha" :class="vista.boton" @click="irAValidar">
            <span aria-hidden="true">📷</span>
            Escanear QR
          </ButtonBase>
        </div>
      </div>

      <div v-if="!buses.length" class="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
        ⚠️ Tu unidad se asigna desde las rutas programadas. Si aún no aparece, contacta al administrador.
      </div>
    </CardBase>

    <!-- Resumen -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen del bus">
      <div class="rounded-2xl border bg-white px-4 py-3 shadow-sm" :class="vista.borde">
        <p class="text-2xl font-black" :class="vista.acentoTexto">{{ turnosDelDia.length }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Turnos del día</p>
      </div>
      <div class="rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
        <p class="text-2xl font-black text-emerald-600">{{ turnosIniciados }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Iniciados</p>
      </div>
      <div class="rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
        <p class="text-2xl font-black text-slate-800">{{ turnosPendientes }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pendientes</p>
      </div>
      <div class="rounded-2xl border bg-white px-4 py-3 shadow-sm" :class="vista.borde">
        <p class="text-2xl font-black" :class="vista.acentoTexto">{{ proximosTurnos.length }}</p>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Próximos turnos</p>
      </div>
    </section>

    <!-- Turnos del día seleccionado -->
    <CardBase
      :title="`Turnos del ${formatearFecha(fecha)}`"
      subtitle="Solo se muestran las frecuencias asignadas a tu bus en hojas guardadas o publicadas."
    >
      <div v-if="!turnosDelDia.length" class="py-10 text-center">
        <div class="text-4xl">🛣️</div>
        <h3 class="mt-3 text-sm font-black text-slate-800">No tienes rutas asignadas para esta fecha</h3>
        <p class="mx-auto mt-1 max-w-md text-xs text-slate-500">
          La cooperativa aún no ha guardado o publicado una hoja de ruta que incluya tu bus en
          este día. Revisa otra fecha o consulta con el administrador.
        </p>
      </div>

      <div v-else class="space-y-3">
        <article
          v-for="turno in turnosDelDia"
          :key="`${turno.celda.frecuenciaId}-${turno.celda.fecha}`"
          class="rounded-2xl border bg-white p-4 shadow-sm transition"
          :class="vista.borde"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-black" :class="vista.chip">
                {{ turno.frecuencia.horaSalida.slice(0, 2) }}:{{ turno.frecuencia.horaSalida.slice(3, 5) }}
              </div>
              <div>
                <h3 class="text-sm font-black text-slate-900">
                  {{ turno.frecuencia.cantonOrigen }} → {{ turno.frecuencia.cantonDestino }}
                </h3>
                <p class="mt-0.5 text-[11px] font-semibold text-slate-500">
                  {{ turno.frecuencia.provinciaOrigen }} → {{ turno.frecuencia.provinciaDestino }} ·
                  {{ turno.frecuencia.esDirecto ? 'Directo' : `Con paradas (${turno.frecuencia.paradas.length})` }}
                </p>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    Hoja #{{ turno.hoja.id }}
                  </span>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                    :class="turno.hoja.estado === 'Publicada' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'"
                  >
                    {{ turno.hoja.estado }}
                  </span>
                  <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" :class="vista.chip">
                    Bus {{ nombreBus(turno.celda.busId) }}
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-col items-end gap-1.5">
              <span
                v-if="turno.celda.iniciada"
                class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200"
              >
                ✅ Ruta iniciada
              </span>
              <ButtonBase
                v-else-if="esHoy && puedeIniciar(turno)"
                size="sm"
                variant="success"
                @click="iniciar(turno)"
              >
                <span aria-hidden="true">▶️</span>
                Iniciar ruta/frecuencia
              </ButtonBase>
              <span
                v-else-if="esHoy"
                class="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500"
              >
                Sin permiso para iniciar
              </span>
              <span
                v-else
                class="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500"
              >
                Programada
              </span>
              <button
                v-if="turno.celda.iniciada"
                type="button"
                class="text-[11px] font-bold hover:underline"
                :class="vista.acentoTexto"
                @click="irAValidar"
              >
                Abrir escáner QR →
              </button>
            </div>
          </div>

          <!-- Lista de pasajeros del turno -->
          <div class="mt-4 border-t border-slate-100 pt-4">
            <div class="mb-2 flex items-center justify-between gap-2">
              <h4 class="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Lista de pasajeros
              </h4>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" :class="vista.chip">
                {{ pasajerosDe(turno).length }}
              </span>
            </div>

            <div
              v-if="cargandoPasajeros"
              class="py-5 text-center text-xs text-slate-400"
              role="status"
            >
              Consultando pasajeros del turno…
            </div>
            <div
              v-else-if="!pasajerosDe(turno).length"
              class="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-5 text-center text-xs text-slate-500"
            >
              No hay boletos vendidos para esta frecuencia, fecha y bus.
            </div>
            <div v-else class="overflow-x-auto rounded-xl border border-slate-200">
              <table class="w-full text-left text-xs" aria-label="Pasajeros del turno">
                <thead class="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" class="px-3 py-2">Nombre</th>
                    <th scope="col" class="px-3 py-2">Cédula</th>
                    <th scope="col" class="px-3 py-2">Asiento</th>
                    <th scope="col" class="px-3 py-2">Tipo</th>
                    <th scope="col" class="px-3 py-2">Estado de pago</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="(pasajero, indice) in pasajerosDe(turno)" :key="`${pasajero.asiento}-${indice}`">
                    <td class="px-3 py-2 font-bold text-slate-800">{{ pasajero.nombre || 'Sin nombre' }}</td>
                    <td class="px-3 py-2 font-mono text-slate-600">{{ pasajero.cedula || '—' }}</td>
                    <td class="px-3 py-2 font-black" :class="vista.acentoTexto">#{{ pasajero.asiento }}</td>
                    <td class="px-3 py-2 text-slate-600">{{ pasajero.tipo }}</td>
                    <td class="px-3 py-2">
                      <span
                        class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        :class="pasajero.estadoPago === 'Pagado' ? 'bg-emerald-50 text-emerald-700' : pasajero.estadoPago === 'Cancelado' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'"
                      >
                        {{ pasajero.estadoPago }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-if="errorPasajeros" class="mt-2 text-[11px] font-semibold text-red-600" role="alert">
              {{ errorPasajeros }}
            </p>
          </div>
        </article>
      </div>
    </CardBase>

    <!-- Próximos turnos -->
    <CardBase v-if="proximosTurnos.length" title="Próximos turnos" subtitle="Siguientes asignaciones de tu bus.">
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="turno in proximosTurnos"
          :key="`prox-${turno.celda.frecuenciaId}-${turno.celda.fecha}`"
          type="button"
          class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition"
          :class="vista.botonSuave"
          @click="fecha = turno.celda.fecha"
        >
          <span>
            <span class="block text-xs font-black text-slate-800">{{ turno.frecuencia.cantonOrigen }} → {{ turno.frecuencia.cantonDestino }}</span>
            <span class="block text-[10px] text-slate-400">{{ formatearFecha(turno.celda.fecha) }} · {{ turno.frecuencia.horaSalida }}</span>
          </span>
          <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-500">
            {{ turno.frecuencia.horaSalida }}
          </span>
        </button>
      </div>
    </CardBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import { useAuthStore } from '../../Store/authStore'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import { usePasajerosTurno } from '../../Composables/usePasajerosTurno'
import { useVistaTema } from '../../Composables/useVistaTema'
import { supabaseConfigurado } from '../../Utils/configuracion'
import type {
  CeldaHojaRuta,
  FrecuenciaOperativa,
  HojaRutaAutomatizada,
} from '../../../Domain/Entities/Operacion'
import { RolUsuario } from '../../../Domain/Constants/EstadosSistema'

const router = useRouter()
const vista = useVistaTema()
const authStore = useAuthStore()
const { operacion, cooperativaId } = useCooperativaActual()
const { showSuccess, showError } = useFeedback()
const remoto = useOperacionRemota()

const hoy = operacion.hoyISO()
const fecha = ref(hoy)

const busesDeLaCooperativa = computed(() =>
  operacion.buses.filter(
    (bus) => bus.cooperativaId === cooperativaId.value && bus.estado === 'Activo',
  ),
)

const esHoy = computed(() => fecha.value === hoy)

const turnosDelDia = computed(() => {
  if (!busSeleccionado.value || !fecha.value) return []
  return operacion.celdasDeBus(busSeleccionado.value, fecha.value)
})

const turnosIniciados = computed(() => turnosDelDia.value.filter((t) => t.celda.iniciada).length)
const turnosPendientes = computed(() => turnosDelDia.value.filter((t) => !t.celda.iniciada).length)

const {
  rutas,
  cargando: cargandoPasajeros,
  error: errorPasajeros,
  cargarPasajeros,
  pasajerosDe,
} = usePasajerosTurno()

const unidadesDelChofer = computed(() => {
  const ids = new Set<number>()
  const choferId = authStore.user?.id
  if (!choferId) return ids
  rutas.value.forEach((ruta) => {
    if (ruta.choferId === choferId) ids.add(ruta.busId)
  })
  return ids
})

// El chofer no elige unidad: se toma de las rutas que tiene asignadas. Mientras
// no haya asignación se muestran las unidades activas solo para consulta.
const buses = computed(() => {
  const asignadas = busesDeLaCooperativa.value.filter((bus) => unidadesDelChofer.value.has(bus.id))
  return asignadas.length ? asignadas : busesDeLaCooperativa.value
})
const ayudaUnidad = computed(() =>
  unidadesDelChofer.value.size
    ? 'Unidad asignada desde tus rutas programadas. No puedes seleccionar otra unidad.'
    : 'Aún no hay una unidad asignada a tu usuario; las rutas programadas la mostrarán automáticamente.',
)
const busSeleccionado = ref<number>(buses.value[0]?.id ?? 0)

watch(buses, (lista) => {
  if (!lista.some((bus) => bus.id === busSeleccionado.value)) {
    busSeleccionado.value = lista[0]?.id ?? 0
  }
}, { immediate: true })

onMounted(async () => {
  if (!supabaseConfigurado) return
  await remoto.sincronizarHojasRuta(cooperativaId.value)
})

watch(
  turnosDelDia,
  (lista) => {
    void cargarPasajeros(lista)
  },
  { immediate: true },
)

const proximosTurnos = computed(() => {
  if (!busSeleccionado.value) return []
  const resultado: Array<{ hoja: HojaRutaAutomatizada; celda: CeldaHojaRuta; frecuencia: FrecuenciaOperativa }> = []
  operacion.hojas
    .filter((h) => h.estado === 'Guardada' || h.estado === 'Publicada')
    .forEach((hoja) => {
      hoja.celdas
        .filter((celda) => celda.busId === busSeleccionado.value && celda.fecha > fecha.value)
        .forEach((celda) => {
          const frecuencia = operacion.frecuencias.find((f) => f.id === celda.frecuenciaId)
          if (frecuencia) resultado.push({ hoja, celda, frecuencia })
        })
    })
  return resultado
    .sort((a, b) => `${a.celda.fecha}${a.frecuencia.horaSalida}`.localeCompare(`${b.celda.fecha}${b.frecuencia.horaSalida}`))
    .slice(0, 9)
})

function nombreBus(busId: number | null): string {
  if (!busId) return '—'
  return operacion.buses.find((b) => b.id === busId)?.numero ?? String(busId)
}

function formatearFecha(valor: string): string {
  if (!valor) return '—'
  const fechaDate = new Date(`${valor}T00:00:00`)
  if (Number.isNaN(fechaDate.getTime())) return valor
  return fechaDate.toLocaleDateString('es-EC', { weekday: 'long', day: '2-digit', month: 'long' })
}

type TurnoIniciable = {
  hoja: HojaRutaAutomatizada
  celda: CeldaHojaRuta
}

function puedeIniciar(turno: TurnoIniciable): boolean {
  if (authStore.role !== RolUsuario.CHOFER || !authStore.user?.id) return false
  if (turno.hoja.cooperativaId !== cooperativaId.value) return false
  if (!turno.celda.busId || !buses.value.some((bus) => bus.id === turno.celda.busId)) {
    return false
  }

  const rutaAsignada = rutas.value.find(
    (ruta) =>
      ruta.frecuenciaId === turno.celda.frecuenciaId &&
      ruta.fecha === turno.celda.fecha &&
      ruta.busId === turno.celda.busId,
  )
  if (rutaAsignada?.choferId) {
    return rutaAsignada.choferId === authStore.user.id
  }
  return true
}

async function iniciar(turno: TurnoIniciable): Promise<void> {
  if (!puedeIniciar(turno)) {
    showError('Solo el chofer asignado puede iniciar la ruta.')
    return
  }

  try {
    operacion.iniciarCelda(turno.hoja.id, turno.celda.frecuenciaId, turno.celda.fecha)
    if (supabaseConfigurado) {
      const guardado = await remoto.actualizarCeldaRemota(
        turno.hoja.id,
        turno.celda.frecuenciaId,
        turno.celda.fecha,
        { iniciada: true },
      )
      if (!guardado) {
        showError(remoto.error.value || 'No se pudo registrar el inicio en Supabase.')
        return
      }
    }
    showSuccess('Ruta iniciada. El escaneo de QR quedó habilitado para esta frecuencia.')
  } catch (err: unknown) {
    showError(err instanceof Error ? err.message : 'No se pudo iniciar la ruta.')
  }
}

function irAValidar(): void {
  router.push('/chofer/validar-qr')
}
</script>
