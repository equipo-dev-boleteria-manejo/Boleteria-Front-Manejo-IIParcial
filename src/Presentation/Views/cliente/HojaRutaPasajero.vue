<template>
  <div class="mx-auto max-w-6xl space-y-5 font-sans">
    <!-- Marca visual: hoja de ruta del pasajero -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            🗺️
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Mi viaje
            </p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Hoja de Ruta del Pasajero</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Consulta con tu cédula el itinerario de los boletos comprados: origen, paradas,
              destino, unidad, asiento y estado de cada pasaje.
            </p>
          </div>
        </div>
        <div class="rounded-2xl bg-white/10 px-4 py-3 text-center ring-1 ring-white/20">
          <p class="text-2xl font-black leading-none">{{ boletos.length }}</p>
          <p class="mt-1 text-[10px] font-bold uppercase tracking-wider" :class="vista.descripcion">
            Boletos listados
          </p>
        </div>
      </div>
    </section>

    <!-- Consulta -->
    <CardBase title="Consultar mi hoja de ruta" subtitle="Usa la cédula registrada al momento de la compra.">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div class="w-full sm:w-80">
          <InputBase
            id="hoja-cedula"
            v-model="cedula"
            label="Cédula del pasajero"
            placeholder="Ej. 0926687856"
            inputmode="numeric"
            maxlength="10"
          />
        </div>
        <ButtonBase :loading="loading" :disabled="loading" :class="vista.boton" @click="buscar">
          <span aria-hidden="true">🔎</span>
          Consultar
        </ButtonBase>
      </div>
      <p v-if="errorCarga" class="mt-3 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700" role="alert">
        {{ errorCarga }}
      </p>
    </CardBase>

    <!-- Resultados -->
    <div v-if="loading && !grupos.length" class="rounded-2xl border bg-white p-10 text-center text-xs font-bold text-slate-500" :class="vista.borde" role="status">
      Consultando tus boletos…
    </div>

    <div
      v-else-if="!grupos.length"
      class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"
    >
      <div class="text-4xl">🗺️</div>
      <h2 class="mt-3 text-sm font-black text-slate-800">No encontramos una hoja de ruta</h2>
      <p class="mx-auto mt-1 max-w-md text-xs text-slate-500">
        Revisa que la cédula sea correcta. Si compraste con otro número, usa ese identificador.
      </p>
    </div>

    <div v-else class="space-y-4">
      <article
        v-for="grupo in grupos"
        :key="grupo.ventaId"
        class="overflow-hidden rounded-3xl border bg-white shadow-sm"
        :class="vista.borde"
      >
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <p class="text-[10px] font-black uppercase tracking-wider" :class="vista.acentoTexto">
              Venta #{{ grupo.ventaId }}
            </p>
            <h2 class="mt-0.5 text-sm font-black text-slate-900">{{ etiquetaRuta(grupo.ruta) }}</h2>
          </div>
          <span
            class="rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider"
            :class="claseEstado(grupo.estado)"
          >
            {{ grupo.estado }}
          </span>
        </header>

        <div class="space-y-3 p-5">
          <section
            v-for="(boleto, indice) in grupo.boletos"
            :key="boleto.id ?? `${grupo.ventaId}-${boleto.asientoId}-${indice}`"
            class="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
          >
            <div class="flex items-start gap-3">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black text-white shadow-sm" :class="vista.boton">
                {{ boleto.asientoId }}
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-black text-slate-900">
                  {{ nombrePasajero(boleto) }}
                </h3>
                <p class="text-[11px] font-semibold text-slate-500">
                  {{ boleto.cedulaPasajero || 'Cédula no registrada' }}
                </p>
              </div>
            </div>

            <!-- Línea de tiempo del itinerario -->
            <div class="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
              <span class="rounded-full border border-slate-200 bg-white px-2.5 py-1">
                📍 {{ grupo.ruta?.origen ?? `Ruta #${grupo.rutaId}` }}
              </span>
              <template v-if="grupo.ruta?.paradas?.length">
                <span
                  v-for="parada in grupo.ruta.paradas"
                  :key="`${grupo.ventaId}-${boleto.asientoId}-${parada.ciudad}`"
                  class="rounded-full bg-white px-2 py-1 text-[10px] text-slate-500 ring-1 ring-slate-200"
                >
                  ⏸️ {{ parada.ciudad }}
                </span>
              </template>
              <span v-else class="rounded-full bg-white px-2 py-1 text-[10px] text-slate-500 ring-1 ring-slate-200">
                Directo
              </span>
              <span class="rounded-full border border-slate-200 bg-white px-2.5 py-1">
                🏁 {{ grupo.ruta?.destino ?? 'Destino por confirmar' }}
              </span>
            </div>

            <dl class="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <dt class="text-[10px] font-black uppercase tracking-wider text-slate-400">Fecha y hora</dt>
                <dd class="font-bold text-slate-800">{{ fechaHora(grupo) }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-black uppercase tracking-wider text-slate-400">Unidad</dt>
                <dd class="font-bold text-slate-800">{{ etiquetaBus(grupo.ruta) }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-black uppercase tracking-wider text-slate-400">Asiento</dt>
                <dd class="font-black" :class="vista.acentoTexto">#{{ boleto.asientoId }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-black uppercase tracking-wider text-slate-400">Tipo de pasajero</dt>
                <dd class="font-bold text-slate-800">{{ boleto.tipoPasajero || 'General' }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-black uppercase tracking-wider text-slate-400">Estado del boleto</dt>
                <dd class="font-bold text-slate-800">{{ boleto.estado || '—' }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-black uppercase tracking-wider text-slate-400">Valor del pasaje</dt>
                <dd class="font-black text-slate-900">${{ Number(boleto.precioFinal ?? 0).toFixed(2) }}</dd>
              </div>
            </dl>

            <p v-if="codigoBoleto(boleto)" class="mt-3 border-t border-slate-200 pt-3 font-mono text-[11px] font-bold text-slate-500">
              Código de abordaje: {{ codigoBoleto(boleto) }}
            </p>
          </section>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import { useAuthStore } from '../../Store/authStore'
import { useFeedback } from '../../Composables/useFeedback'
import { useRutas } from '../../Composables/useRutas'
import { useTickets, type GrupoBoletosResumen } from '../../Composables/useTickets'
import { useVistaTema } from '../../Composables/useVistaTema'
import type { Boleto } from '../../../Domain/Entities/Boleto'
import {
  construirRutasDisponibles,
  type RutaDisponible,
} from '../../Utils/rutasDisponibles'
import {
  MENSAJE_SUPABASE_NO_CONFIGURADO,
  obtenerMensajeError,
  supabaseConfigurado,
} from '../../Utils/configuracion'

interface HojaGrupo extends GrupoBoletosResumen {
  ruta: RutaDisponible | null
}

const vista = useVistaTema()
const authStore = useAuthStore()
const { showError } = useFeedback()
const { boletos, loading, gruposPorVenta, cargarHistorial } = useTickets()
const {
  rutas,
  buses,
  frecuencias,
  cargarRutas,
  cargarBuses,
  cargarFrecuencias,
} = useRutas()

const cedula = ref(authStore.user?.cedula ?? '')
const errorCarga = ref<string | null>(null)

const rutasPorId = computed(() => {
  const mapa = new Map<number, RutaDisponible>()
  construirRutasDisponibles(rutas.value, frecuencias.value, buses.value, {
    incluirNoVendibles: true,
  }).forEach((item) => {
    if (item.ruta.id !== undefined) mapa.set(item.ruta.id, item)
  })
  return mapa
})

const grupos = computed<HojaGrupo[]>(() =>
  gruposPorVenta.value.map((grupo) => ({
    ...grupo,
    ruta: rutasPorId.value.get(grupo.rutaId) ?? null,
  })),
)

function nombrePasajero(boleto: Boleto): string {
  return `${boleto.nombresPasajero ?? ''} ${boleto.apellidosPasajero ?? ''}`.trim() || 'Pasajero registrado'
}

function etiquetaRuta(ruta: RutaDisponible | null): string {
  if (!ruta) return 'Ruta por confirmar'
  return `${ruta.origen} → ${ruta.destino}`
}

function etiquetaBus(ruta: RutaDisponible | null): string {
  if (!ruta?.bus) return 'Unidad por confirmar'
  return `Bus ${ruta.bus.numero} · ${ruta.bus.placa}`
}

function fechaHora(grupo: HojaGrupo): string {
  const fecha = grupo.ruta?.fecha
  if (fecha) {
    const fechaDate = new Date(`${fecha}T00:00:00`)
    if (!Number.isNaN(fechaDate.getTime())) {
      const fechaTexto = fechaDate.toLocaleDateString('es-EC', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
      return [fechaTexto, grupo.ruta?.horaSalida].filter(Boolean).join(' · ')
    }
  }
  return 'Fecha por confirmar'
}

function codigoBoleto(boleto: Boleto): string {
  return boleto.codigoQr ?? boleto.codigoBarras ?? ''
}

function claseEstado(valor: string): string {
  const estado = String(valor ?? '').toLowerCase()
  if (estado.includes('cancel')) return 'border-red-200 bg-red-50 text-red-700'
  if (estado.includes('proceso') || estado.includes('pendiente')) {
    return 'border-amber-200 bg-amber-50 text-amber-700'
  }
  return 'border-emerald-200 bg-emerald-50 text-emerald-700'
}

async function cargarCatalogo(): Promise<void> {
  try {
    await Promise.all([cargarRutas(), cargarFrecuencias(), cargarBuses()])
  } catch {
    /* El catálogo solo enriquece la hoja de ruta; no bloquea los boletos. */
  }
}

async function buscar(): Promise<void> {
  const valor = cedula.value.replace(/\D/g, '').trim()
  cedula.value = valor

  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }
  if (!valor) {
    showError('Ingresa la cédula del pasajero para consultar su hoja de ruta.')
    return
  }

  try {
    await cargarHistorial(valor)
    errorCarga.value = null
  } catch (err: unknown) {
    errorCarga.value = obtenerMensajeError(err, 'No se pudo cargar la hoja de ruta.')
    showError(errorCarga.value)
  }
}

onMounted(async () => {
  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }
  await cargarCatalogo()
  if (cedula.value) await buscar()
})
</script>
