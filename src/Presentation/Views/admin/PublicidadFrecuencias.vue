<template>
  <div class="space-y-5 font-sans">
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="absolute -bottom-16 right-24 h-44 w-44 rounded-full bg-amber-300/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            ⭐
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Publicidad · Frecuencias destacadas
            </p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Destacar frecuencias</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Marca con estrella las frecuencias de tu cooperativa que aparecerán como destacadas en la portada.
              Las destacadas se repiten todos los días y solo puedes usar los cupos contratados.
            </p>
          </div>
        </div>
        <div class="rounded-2xl bg-white/10 px-4 py-3 text-right ring-1 ring-white/20">
          <p class="text-[10px] font-black uppercase tracking-wider text-amber-200">Cupo disponible</p>
          <p class="text-2xl font-black">{{ cupoDisponible }} / {{ limite }}</p>
          <p class="text-[11px] text-white/80">{{ cupoUsado }} usado(s)</p>
        </div>
      </div>
    </section>

    <div
      v-if="!puedeGestionar"
      class="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800"
    >
      🔒 Esta vista es para administradores de cooperativa. Tu sesión no tiene permisos para gestionar publicidades.
    </div>

    <template v-else>
      <section class="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Resumen de publicidades">
        <MetricCard title="Cupo contratado" :value="limite" icon="🎫" description="Fijado por el superadministrador" />
        <MetricCard title="Usados" :value="cupoUsado" icon="⭐" description="Frecuencias destacadas activas" variant="info" />
        <MetricCard title="Disponibles" :value="cupoDisponible" icon="📣" description="Cupos libres para destacar" :variant="cupoDisponible > 0 ? 'info' : 'danger'" />
      </section>

      <div
        v-if="errorCarga"
        class="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
        role="alert"
      >
        ⚠️ {{ errorCarga }}
      </div>

      <div
        v-else-if="cargando"
        class="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm"
        aria-busy="true"
      >
        <div class="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-amber-500"></div>
        <p class="mt-3 text-xs font-bold uppercase tracking-wider text-slate-500">Cargando frecuencias y cupos…</p>
      </div>

      <div
        v-else-if="frecuenciasCooperativa.length === 0"
        class="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm"
      >
        <div class="text-4xl" aria-hidden="true">🚌</div>
        <h2 class="mt-3 text-base font-black text-slate-800">No hay frecuencias registradas</h2>
        <p class="mt-1 text-xs text-slate-500">
          Crea frecuencias para tu cooperativa antes de poder destacarlas en la portada.
        </p>
      </div>

      <section v-else class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="text-sm font-black text-slate-900">Frecuencias de la cooperativa</h2>
            <p class="text-[11px] text-slate-500">
              Usa la estrella para destacar o quitar una frecuencia. El cambio se aplica al cupo contratado.
            </p>
          </div>
          <span
            class="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider"
            :class="limite > 0 ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'"
          >
            {{ limite > 0 ? 'Cupos configurados' : 'Sin cupos asignados' }}
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="min-w-full text-left text-xs">
            <thead class="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th class="px-5 py-3">Destacada</th>
                <th class="px-5 py-3">Ruta</th>
                <th class="px-5 py-3">Salida</th>
                <th class="px-5 py-3">Días</th>
                <th class="px-5 py-3">Tarifa</th>
                <th class="px-5 py-3">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="frecuencia in frecuenciasCooperativa"
                :key="frecuencia.id"
                class="transition hover:bg-amber-50/30"
              >
                <td class="px-5 py-3">
                  <button
                    type="button"
                    class="inline-flex h-9 w-9 items-center justify-center rounded-xl border text-lg transition"
                    :class="esDestacada(frecuencia.id)
                      ? 'border-amber-300 bg-amber-100 text-amber-500 shadow-sm hover:bg-amber-200'
                      : 'border-slate-200 bg-white text-slate-300 hover:border-amber-300 hover:text-amber-400'"
                    :disabled="cargandoToggleId === frecuencia.id"
                    :aria-label="esDestacada(frecuencia.id) ? `Quitar destacada: ${etiquetaFrecuencia(frecuencia)}` : `Destacar: ${etiquetaFrecuencia(frecuencia)}`"
                    :aria-pressed="esDestacada(frecuencia.id)"
                    @click="alternar(frecuencia)"
                  >
                    <span v-if="cargandoToggleId === frecuencia.id" class="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-amber-500"></span>
                    <span v-else>{{ esDestacada(frecuencia.id) ? '★' : '☆' }}</span>
                  </button>
                </td>
                <td class="px-5 py-3">
                  <p class="font-bold text-slate-900">{{ frecuencia.cantonOrigen }} → {{ frecuencia.cantonDestino }}</p>
                  <p class="text-[11px] text-slate-500">{{ frecuencia.esDirecto ? 'Directo' : 'Con paradas' }}</p>
                </td>
                <td class="px-5 py-3 font-semibold text-slate-700">{{ frecuencia.horaSalida }}</td>
                <td class="px-5 py-3 text-slate-600">{{ resumenDias(frecuencia.diasOperacion) }}</td>
                <td class="px-5 py-3 font-semibold text-slate-700">${{ Number(frecuencia.tarifaBase ?? 0).toFixed(2) }}</td>
                <td class="px-5 py-3">
                  <span
                    class="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
                    :class="frecuencia.activa ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'"
                  >
                    {{ frecuencia.activa ? 'Activa' : 'Inactiva' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import MetricCard from '../../Components/MetricCard.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { usePublicidades } from '../../Composables/usePublicidades'
import { useVistaTema } from '../../Composables/useVistaTema'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import type { FrecuenciaOperativa } from '../../../Domain/Entities/Operacion'

const vista = useVistaTema()
const { showError, showSuccess } = useFeedback()
const { authStore, cooperativaId, esSuper, operacion } = useCooperativaActual()
const { sincronizarFrecuencias } = useOperacionRemota()
const {
  loading,
  error,
  limite,
  cupoUsado,
  cupoDisponible,
  esDestacada,
  cargarEstado,
  alternarDestacada,
} = usePublicidades()

const cargando = ref(false)
const errorCarga = ref('')
const cargandoToggleId = ref<number | null>(null)

const puedeGestionar = computed(() => {
  const rol = String(authStore.user?.rol || '').toLowerCase()
  return esSuper.value || rol === 'admin' || rol === 'administrador'
})

const frecuenciasCooperativa = computed(() =>
  operacion.frecuencias
    .filter((frecuencia) => frecuencia.cooperativaId === cooperativaId.value)
    .slice()
    .sort((a, b) => {
      const ruta = `${a.cantonOrigen}-${a.cantonDestino}`.localeCompare(`${b.cantonOrigen}-${b.cantonDestino}`)
      return ruta !== 0 ? ruta : a.horaSalida.localeCompare(b.horaSalida)
    }),
)

function etiquetaFrecuencia(frecuencia: FrecuenciaOperativa): string {
  return `${frecuencia.cantonOrigen} - ${frecuencia.cantonDestino} ${frecuencia.horaSalida}`
}

function resumenDias(dias: string[]): string {
  if (!dias?.length) return 'Sin días'
  if (dias.length === 7) return 'Todos los días'
  if (dias.length <= 3) return dias.join(', ')
  return `${dias.slice(0, 3).join(', ')} +${dias.length - 3}`
}

async function cargar(): Promise<void> {
  cargando.value = true
  errorCarga.value = ''
  try {
    await Promise.allSettled([sincronizarFrecuencias(cooperativaId.value)])
    await cargarEstado(cooperativaId.value)
  } catch (err: any) {
    errorCarga.value = err?.message || error.value || 'No se pudo cargar la publicidad de la cooperativa.'
  } finally {
    cargando.value = false
  }
}

async function alternar(frecuencia: FrecuenciaOperativa): Promise<void> {
  cargandoToggleId.value = frecuencia.id
  const resultado = await alternarDestacada(cooperativaId.value, frecuencia.id)
  cargandoToggleId.value = null

  if (!resultado.ok) {
    showError(resultado.mensaje || error.value || 'No se pudo actualizar la frecuencia destacada.')
    return
  }

  showSuccess(
    resultado.destacada
      ? `La frecuencia ${etiquetaFrecuencia(frecuencia)} ahora está destacada.`
      : `La frecuencia ${etiquetaFrecuencia(frecuencia)} ya no está destacada.`,
  )
}

onMounted(() => {
  void cargar()
})
</script>
