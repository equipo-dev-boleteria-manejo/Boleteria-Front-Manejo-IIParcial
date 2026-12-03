<template>
  <div class="mx-auto max-w-5xl space-y-5 font-sans">
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            🔔
            <span v-if="notificaciones.totalNoLeidas" class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-black" :class="vista.acentoTexto">
              {{ notificaciones.totalNoLeidas }}
            </span>
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Mi cuenta</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Notificaciones</h1>
            <p class="mt-1 max-w-xl text-xs leading-relaxed" :class="vista.descripcion">
              Revisa los avisos de tus compras, pagos y cambios en tu perfil. Márcalos como leídos
              cuando los hayas revisado.
            </p>
          </div>
        </div>
        <div class="flex shrink-0 gap-2">
          <button
            type="button"
            :disabled="!notificaciones.totalNoLeidas"
            class="rounded-xl px-4 py-2.5 text-xs font-black shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            :class="vista.botonSuave"
            @click="marcarTodas"
          >
            Marcar todas como leídas
          </button>
          <button
            type="button"
            :disabled="!notificaciones.total"
            class="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-black text-white ring-1 ring-white/30 transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            @click="limpiarTodo"
          >
            Vaciar
          </button>
        </div>
      </div>
    </section>

    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
      <div class="flex gap-2">
        <button
          v-for="filtro in filtros"
          :key="filtro.valor"
          type="button"
          class="rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer"
          :class="filtroActual === filtro.valor ? vista.boton : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          @click="filtroActual = filtro.valor"
        >
          {{ filtro.etiqueta }}
          <span v-if="filtro.valor === 'no-leidas' && notificaciones.totalNoLeidas" class="ml-1 rounded-full bg-white/25 px-1.5 text-[10px]">
            {{ notificaciones.totalNoLeidas }}
          </span>
        </button>
      </div>
      <p class="text-[11px] font-semibold text-slate-400">
        {{ notificaciones.total }} aviso(s) en total
      </p>
    </div>

    <section v-if="listaFiltrada.length" class="space-y-3" aria-label="Lista de notificaciones">
      <article
        v-for="notificacion in listaFiltrada"
        :key="notificacion.id"
        class="flex gap-4 rounded-2xl border bg-white p-4 shadow-sm transition"
        :class="notificacion.leida ? 'border-slate-200 opacity-75' : vista.borde"
      >
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl"
          :class="estilosTipo[notificacion.tipo]?.icono || estilosTipo.sistema.icono"
        >
          {{ iconosTipo[notificacion.tipo] || '🔔' }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-sm font-black" :class="notificacion.leida ? 'text-slate-600' : 'text-slate-900'">
              {{ notificacion.titulo }}
            </h2>
            <span v-if="!notificacion.leida" class="rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider" :class="[vista.fondo, vista.acentoTexto]">Nueva</span>
          </div>
          <p class="mt-1 text-xs leading-relaxed text-slate-600">{{ notificacion.mensaje }}</p>
          <div class="mt-2 flex flex-wrap items-center gap-3">
            <span class="text-[10px] font-semibold text-slate-400">{{ formatearFechaNotificacion(notificacion.fecha) }}</span>
            <router-link v-if="notificacion.ruta" :to="notificacion.ruta" class="text-[11px] font-bold hover:underline" :class="vista.acentoTexto" @click="marcarLeida(notificacion.id)">
              Ver detalle →
            </router-link>
            <button
              v-if="!notificacion.leida"
              type="button"
              class="text-[11px] font-bold transition hover:underline cursor-pointer"
              :class="vista.acentoTexto"
              @click="marcarLeida(notificacion.id)"
            >
              Marcar como leída
            </button>
          </div>
        </div>
        <button
          type="button"
          class="h-8 w-8 shrink-0 rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          aria-label="Eliminar notificación"
          @click="notificaciones.eliminar(notificacion.id)"
        >
          ✕
        </button>
      </article>
    </section>

    <section v-else class="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
      <p class="text-4xl">📭</p>
      <h2 class="mt-3 text-base font-black text-slate-700">No hay notificaciones aquí</h2>
      <p class="mt-1 text-xs text-slate-500">
        {{ filtroActual === 'no-leidas' ? 'Ya revisaste todos tus avisos.' : 'Cuando compres boletos o actualices tu perfil, aparecerán aquí.' }}
      </p>
      <router-link
        v-if="esCliente"
        to="/cliente/comprar-boleto"
        class="mt-5 inline-block rounded-xl px-4 py-2.5 text-xs font-black shadow-md transition"
        :class="vista.boton"
      >
        Comprar boleto
      </router-link>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../../Store/authStore'
import { useNotificacionesStore, formatearFechaNotificacion } from '../../Store/notificacionesStore'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'
import { normalizeRole } from '../../Utils/destinoInicio'
import type { Notificacion } from '../../Store/notificacionesStore'

const vista = useVistaTema()
const authStore = useAuthStore()
const notificaciones = useNotificacionesStore()
const { showSuccess, confirm } = useFeedback()

const esCliente = computed(() => normalizeRole(authStore.user?.rol) === 'cliente')

const filtroActual = ref<'todas' | 'no-leidas'>('todas')
const filtros = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'no-leidas', etiqueta: 'No leídas' },
] as const

const iconosTipo: Record<string, string> = {
  compra: '🎟️',
  pago: '💳',
  perfil: '👤',
  sistema: 'ℹ️',
  recordatorio: '⏰',
}

const estilosTipo: Record<string, { icono: string }> = {
  compra: { icono: 'bg-emerald-50 text-emerald-700' },
  pago: { icono: 'bg-indigo-50 text-indigo-700' },
  perfil: { icono: 'bg-rose-50 text-rose-700' },
  sistema: { icono: 'bg-sky-50 text-sky-700' },
  recordatorio: { icono: 'bg-amber-50 text-amber-700' },
}

const listaFiltrada = computed(() =>
  filtroActual.value === 'no-leidas'
    ? notificaciones.noLeidas
    : notificaciones.items,
)

function marcarLeida(id: string): void {
  notificaciones.marcarLeida(id)
}

function marcarTodas(): void {
  notificaciones.marcarTodas()
  showSuccess('Todas las notificaciones están marcadas como leídas.')
}

async function limpiarTodo(): Promise<void> {
  const aceptado = await confirm({
    title: 'Vaciar notificaciones',
    message: '¿Eliminar todas las notificaciones de tu cuenta? Esta acción no se puede deshacer.',
    type: 'warning',
    confirmText: 'Vaciar',
  })
  if (!aceptado) return
  notificaciones.limpiar()
  showSuccess('Notificaciones eliminadas.')
}

onMounted(() => notificaciones.cargar(authStore.user))
</script>
