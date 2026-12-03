<template>
  <div class="mx-auto max-w-6xl space-y-5 font-sans">
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">💳</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Mi cuenta</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Métodos de pago</h1>
            <p class="mt-1 max-w-xl text-xs leading-relaxed" :class="vista.descripcion">
              Administra las tarjetas que usas para tus compras. Solo se guarda el alias y los
              últimos cuatro dígitos; nunca el número completo.
            </p>
          </div>
        </div>
        <div class="rounded-2xl bg-white/10 px-4 py-3 text-center ring-1 ring-white/20">
          <p class="text-2xl font-black leading-none">{{ metodos.total }}</p>
          <p class="mt-1 text-[10px] font-bold uppercase tracking-wider" :class="vista.descripcion">Tarjetas guardadas</p>
        </div>
      </div>
    </section>

    <div class="grid gap-5 lg:grid-cols-[1fr_340px]">
      <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-sm font-black uppercase tracking-wider text-slate-800">Tus tarjetas</h2>
        <div v-if="!metodos.items.length" class="mt-5 rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <p class="text-3xl">💳</p>
          <p class="mt-2 text-sm font-bold text-slate-600">Aún no tienes métodos guardados</p>
          <p class="mt-1 text-xs text-slate-400">Agrega una tarjeta desde el formulario de la derecha.</p>
        </div>

        <div v-else class="mt-5 grid gap-3 sm:grid-cols-2">
          <article
            v-for="metodo in metodos.items"
            :key="metodo.id"
            class="relative overflow-hidden rounded-2xl border p-4 shadow-sm transition"
            :class="metodo.principal ? [vista.borde, vista.fondo] : 'border-slate-200 bg-white'"
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="text-sm font-black text-slate-900">{{ metodo.marca }}</p>
                <p class="text-xs font-semibold text-slate-500">{{ metodo.alias }}</p>
              </div>
              <span v-if="metodo.principal" class="rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-wider" :class="vista.boton">Principal</span>
            </div>
            <p class="mt-5 font-mono text-lg font-black tracking-[0.2em] text-slate-800">•••• {{ metodo.ultimos4 }}</p>
            <div class="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
              <span class="text-[11px] font-semibold text-slate-500">Vence {{ metodo.vencimiento }}</span>
              <div class="flex gap-2">
                <button
                  v-if="!metodo.principal"
                  type="button"
                  class="rounded-lg px-2 py-1 text-[10px] font-bold transition hover:bg-slate-100 cursor-pointer"
                  :class="vista.acentoTexto"
                  @click="hacerPrincipal(metodo.id)"
                >
                  Usar como principal
                </button>
                <button
                  type="button"
                  class="rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600 transition hover:bg-rose-100 cursor-pointer"
                  @click="eliminar(metodo)"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <aside class="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-sm font-black uppercase tracking-wider text-slate-800">Agregar tarjeta</h2>
        <form class="mt-5 space-y-4" @submit.prevent="agregar">
          <div>
            <label for="alias" class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Alias</label>
            <input id="alias" v-model="formulario.alias" type="text" placeholder="Ej. Visa personal" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2" :class="vista.foco" />
          </div>
          <div>
            <label for="marca" class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Marca</label>
            <select id="marca" v-model="formulario.marca" class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2" :class="vista.foco">
              <option>Visa</option>
              <option>Mastercard</option>
              <option>American Express</option>
              <option>Discover</option>
            </select>
          </div>
          <div>
            <label for="ultimos4" class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Últimos 4 dígitos</label>
            <input id="ultimos4" v-model="formulario.ultimos4" type="text" inputmode="numeric" maxlength="4" placeholder="4242" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:ring-2" :class="vista.foco" />
          </div>
          <div>
            <label for="vencimiento" class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Vencimiento</label>
            <input id="vencimiento" v-model="formulario.vencimiento" type="text" maxlength="5" placeholder="MM/AA" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2" :class="vista.foco" />
          </div>
          <button type="submit" class="w-full rounded-xl px-4 py-2.5 text-xs font-black shadow-md transition cursor-pointer" :class="vista.boton">
            Guardar tarjeta
          </button>
          <p class="text-[10px] leading-relaxed text-slate-400">No ingreses el número completo de tu tarjeta.</p>
        </form>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { useAuthStore } from '../../Store/authStore'
import { useMetodosPagoStore, type MetodoPago } from '../../Store/metodosPagoStore'
import { useNotificacionesStore } from '../../Store/notificacionesStore'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'

const vista = useVistaTema()
const authStore = useAuthStore()
const metodos = useMetodosPagoStore()
const notificaciones = useNotificacionesStore()
const { showSuccess, showError, confirm } = useFeedback()

const formulario = reactive({ alias: '', marca: 'Visa', ultimos4: '', vencimiento: '' })

function vencimientoVigente(valor: string): boolean {
  const [mes, anio] = valor.split('/').map(Number)
  if (!mes || !anio) return false
  const finDeMes = new Date(2000 + anio, mes, 0, 23, 59, 59)
  return finDeMes.getTime() >= Date.now()
}

function agregar(): void {
  const ultimos4 = formulario.ultimos4.replace(/\D/g, '')
  const vencimiento = formulario.vencimiento.trim()
  if (!formulario.alias.trim()) {
    showError('Ingresa un alias para la tarjeta.')
    return
  }
  if (!/^\d{4}$/.test(ultimos4)) {
    showError('Los últimos 4 dígitos deben ser numéricos.')
    return
  }
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(vencimiento)) {
    showError('El vencimiento debe tener formato MM/AA.')
    return
  }
  if (!vencimientoVigente(vencimiento)) {
    showError('La tarjeta ya venció. Ingresa un vencimiento vigente.')
    return
  }

  metodos.agregar({ alias: formulario.alias.trim(), marca: formulario.marca, ultimos4, vencimiento })
  notificaciones.cargar(authStore.user)
  notificaciones.crear({
    titulo: 'Método de pago agregado',
    mensaje: `${formulario.marca} terminada en ${ultimos4} guardada correctamente.`,
    tipo: 'pago',
    ruta: '/cliente/metodos-pago',
  })
  formulario.alias = ''
  formulario.ultimos4 = ''
  formulario.vencimiento = ''
  showSuccess('Tarjeta guardada correctamente.')
}

function hacerPrincipal(id: string): void {
  metodos.hacerPrincipal(id)
  showSuccess('Tarjeta principal actualizada.')
}

async function eliminar(metodo: MetodoPago): Promise<void> {
  const aceptado = await confirm({
    title: 'Eliminar método de pago',
    message: `¿Quitar ${metodo.marca} terminada en ${metodo.ultimos4} de tus métodos guardados?`,
    type: 'warning',
    confirmText: 'Eliminar',
  })
  if (!aceptado) return
  metodos.eliminar(metodo.id)
  showSuccess('Método de pago eliminado.')
}

onMounted(() => metodos.cargar(authStore.user))
</script>
