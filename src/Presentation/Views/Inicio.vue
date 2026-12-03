<template>
  <div class="min-h-screen bg-white font-sans text-slate-900">
    <!-- Barra superior -->
    <header class="sticky top-0 z-30 border-b border-white/10 bg-slate-950/95 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <router-link to="/" class="flex items-center gap-3 text-white" aria-label="Ir al inicio">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-base font-black text-white shadow-lg"
            :style="{ backgroundColor: marca.colorPrimario }"
          >
            <img v-if="marca.logoUrl" :src="marca.logoUrl" alt="Logo de la marca" class="h-full w-full object-cover" />
            <span v-else>{{ marca.nombre.charAt(0).toUpperCase() }}</span>
          </div>
          <div class="leading-tight">
            <p class="text-sm font-black tracking-tight">{{ marca.nombre }}</p>
            <p class="text-[10px] font-semibold text-slate-400">Transporte interprovincial</p>
          </div>
        </router-link>

        <nav class="hidden items-center gap-6 text-xs font-bold text-slate-300 md:flex" aria-label="Navegación principal">
          <a href="#buscador" class="transition-colors hover:text-white">Buscar pasajes</a>
          <a href="#como-funciona" class="transition-colors hover:text-white">Cómo funciona</a>
          <router-link v-if="authStore.isAuthenticated" to="/cliente/mis-boletos" class="transition-colors hover:text-white">
            Mis boletos
          </router-link>
        </nav>

        <div class="flex items-center gap-2">
          <router-link
            v-if="authStore.isAuthenticated"
            :to="destinoPanel"
            class="rounded-xl px-3.5 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110"
            :style="{ backgroundColor: marca.colorPrimario }"
          >
            Ir a mi panel
          </router-link>
          <template v-else>
            <button
              type="button"
              class="rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
              @click="irALogin()"
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              class="rounded-xl px-3.5 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110"
              :style="{ backgroundColor: marca.colorPrimario }"
              @click="irALogin('register')"
            >
              Registrarse
            </button>
          </template>
        </div>
      </div>
    </header>

    <!-- Hero + buscador -->
    <section class="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-900 to-indigo-900 text-white">
      <div class="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" aria-hidden="true" />
      <div class="pointer-events-none absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl" aria-hidden="true" />

      <div class="relative mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <div class="max-w-3xl">
          <div class="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-blue-100 backdrop-blur">
            <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
            Busca y compra tu pasaje en línea
          </div>
          <h1 class="mt-3 text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
            Tu próximo viaje<br />
            <span class="text-blue-300">empieza aquí.</span>
          </h1>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
            Compara frecuencias de las cooperativas del Ecuador, elige tus asientos y paga de forma segura.
            Buscar es público: solo te pediremos iniciar sesión al confirmar tu compra.
          </p>
        </div>

        <!-- Tarjeta de búsqueda -->
        <form
          id="buscador"
          class="mt-7 rounded-3xl border border-white/70 bg-white p-3 text-slate-900 shadow-2xl sm:p-4"
          @submit.prevent="buscar"
        >
          <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Planifica tu viaje</p>
              <h2 class="text-lg font-black tracking-tight sm:text-xl">¿A dónde vamos?</h2>
            </div>
            <span class="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">
              Sin registro para buscar
            </span>
          </div>

          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.9fr_0.7fr_auto] lg:items-end">
            <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
              <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Origen</span>
              <span class="relative mt-0.5 block">
                <select
                  v-model="origen"
                  required
                  class="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-bold outline-none"
                  :class="[origen ? 'text-slate-900' : 'text-slate-400', vista.foco]"
                >
                  <option value="" disabled>Seleccione el origen</option>
                  <optgroup v-for="grupo in gruposCiudades" :key="grupo.nombre" :label="grupo.nombre">
                    <option v-for="ciudad in grupo.cantones" :key="ciudad" :value="ciudad">
                      {{ ciudad }}
                    </option>
                  </optgroup>
                </select>
                <svg class="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </label>

            <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
              <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Destino</span>
              <span class="relative mt-0.5 block">
                <select
                  v-model="destino"
                  required
                  class="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-bold outline-none"
                  :class="[destino ? 'text-slate-900' : 'text-slate-400', vista.foco]"
                >
                  <option value="" disabled>Seleccione el destino</option>
                  <optgroup v-for="grupo in gruposCiudades" :key="grupo.nombre" :label="grupo.nombre">
                    <option v-for="ciudad in grupo.cantones" :key="ciudad" :value="ciudad">
                      {{ ciudad }}
                    </option>
                  </optgroup>
                </select>
                <svg class="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </label>

            <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
              <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Fecha de viaje</span>
              <input
                v-model="fecha"
                type="date"
                :min="hoy"
                required
                class="mt-0.5 w-full bg-transparent text-sm font-bold text-slate-900 outline-none"
                :class="vista.foco"
              />
            </label>

            <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
              <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Pasajeros</span>
              <input
                v-model.number="pasajeros"
                type="number"
                min="1"
                max="10"
                required
                inputmode="numeric"
                class="mt-0.5 w-full bg-transparent text-sm font-bold text-slate-900 outline-none"
                :class="vista.foco"
              />
            </label>

            <button
              type="submit"
              class="h-[48px] rounded-2xl px-6 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
              :style="{ backgroundColor: marca.colorPrimario, boxShadow: `0 12px 28px ${marca.colorPrimario}55` }"
            >
              Buscar pasajes →
            </button>
          </div>

          <p v-if="errorBusqueda" class="mt-3 text-xs font-bold text-rose-600" role="alert">
            {{ errorBusqueda }}
          </p>

          <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <span class="font-bold">Rutas populares:</span>
            <button
              v-for="ruta in rutasPopulares"
              :key="ruta.etiqueta"
              type="button"
              class="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-600 transition hover:border-blue-400 hover:text-blue-700"
              @click="aplicarRutaPopular(ruta)"
            >
              {{ ruta.etiqueta }}
            </button>
          </div>
        </form>
      </div>
    </section>

    <!-- Frecuencias destacadas -->
    <section
      v-if="destacadasPortada.length"
      class="border-b border-amber-100 bg-gradient-to-b from-amber-50/70 to-white py-12"
      aria-label="Frecuencias destacadas"
    >
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.25em] text-amber-600">Publicidad contratada</p>
            <h2 class="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Frecuencias destacadas</h2>
            <p class="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              Rutas promocionadas por las cooperativas. Estas frecuencias se repiten todos los días.
            </p>
          </div>
          <span class="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-amber-800 ring-1 ring-amber-200">
            <span aria-hidden="true">⭐</span>
            Destacadas
          </span>
        </div>

        <div class="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="item in destacadasPortada"
            :key="item.publicidadId"
            class="group overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div class="h-1.5 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500"></div>
            <div class="p-5">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-[10px] font-black uppercase tracking-wider text-amber-600">{{ item.cooperativaNombre }}</p>
                  <h3 class="mt-1 truncate text-base font-black text-slate-900">
                    {{ item.ciudadOrigen }} → {{ item.ciudadDestino }}
                  </h3>
                </div>
                <span class="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700 ring-1 ring-amber-200">
                  ⭐ Destacada
                </span>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div class="rounded-2xl bg-slate-50 px-3 py-2">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Salida</p>
                  <p class="mt-0.5 font-black text-slate-800">{{ formatearHora(item.horaSalida) }}</p>
                </div>
                <div class="rounded-2xl bg-slate-50 px-3 py-2">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tarifa desde</p>
                  <p class="mt-0.5 font-black text-slate-800">${{ formatearPrecio(item.tarifaBase) }}</p>
                </div>
              </div>

              <div class="mt-4 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>{{ item.esDirecto ? 'Servicio directo' : 'Con paradas' }}</span>
                <button
                  type="button"
                  class="font-bold text-blue-700 transition hover:text-blue-900"
                  @click="origen = item.ciudadOrigen; destino = item.ciudadDestino; if (!fecha) fecha = hoy; irAlBuscador()"
                >
                  Buscar esta ruta →
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Beneficios -->
    <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center">
        <p class="text-[10px] font-black uppercase tracking-[0.25em] text-blue-600">Por qué viajar con nosotros</p>
        <h2 class="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Todo tu viaje en un solo lugar</h2>
        <p class="mt-3 text-sm leading-relaxed text-slate-500">
          Disponibilidad real de asientos, tarifas claras y comprobantes digitales para que solo te preocupes por llegar.
        </p>
      </div>

      <div class="mt-10 grid gap-4 md:grid-cols-3">
        <article v-for="beneficio in beneficios" :key="beneficio.titulo" class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
          <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-xl" aria-hidden="true">{{ beneficio.icono }}</div>
          <h3 class="mt-4 text-sm font-black text-slate-900">{{ beneficio.titulo }}</h3>
          <p class="mt-2 text-xs leading-relaxed text-slate-500">{{ beneficio.descripcion }}</p>
        </article>
      </div>
    </section>

    <!-- Cómo funciona -->
    <section id="como-funciona" class="border-y border-slate-200 bg-slate-50/80 py-12">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-[10px] font-black uppercase tracking-[0.25em] text-blue-600">Cómo funciona</p>
          <h2 class="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Tres pasos y listo</h2>
        </div>
        <ol class="mt-10 grid gap-4 md:grid-cols-3">
          <li v-for="(paso, index) in pasos" :key="paso.titulo" class="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <span class="absolute right-5 top-4 text-3xl font-black text-slate-100">0{{ index + 1 }}</span>
            <h3 class="text-sm font-black text-slate-900">{{ paso.titulo }}</h3>
            <p class="mt-2 text-xs leading-relaxed text-slate-500">{{ paso.descripcion }}</p>
          </li>
        </ol>
        <div class="mt-10 text-center">
          <button
            type="button"
            class="rounded-2xl px-7 py-3.5 text-sm font-black text-white shadow-xl transition hover:brightness-110"
            :style="{ backgroundColor: marca.colorPrimario }"
            @click="irAlBuscador"
          >
            Buscar mi pasaje
          </button>
        </div>
      </div>
    </section>

    <!-- Pie -->
    <footer class="bg-slate-950 py-8 text-center text-[11px] text-slate-400">
      <p class="font-bold text-slate-200">{{ marca.nombre }}</p>
      <p class="mt-1">Terminales terrestres del Ecuador · Venta en línea y en ventanilla</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { PROVINCIAS_ECUADOR } from '../../Domain/Data/ecuador'
import { useAuthStore } from '../Store/authStore'
import { useMarca } from '../Composables/useMarca'
import { usePublicidades } from '../Composables/usePublicidades'
import { useVistaTema } from '../Composables/useVistaTema'
import { destinoInicioSesion, normalizeRole } from '../Utils/destinoInicio'

const router = useRouter()
const authStore = useAuthStore()
const marca = useMarca()
const vista = useVistaTema()
const { destacadasPortada, listarDestacadasPortada } = usePublicidades()

/** Con sesión activa, la portada lleva al panel que corresponde a cada rol. */
const destinoPanel = computed(() =>
  destinoInicioSesion(authStore.user?.email, normalizeRole(authStore.user?.rol)),
)

function formatearHora(hora: string): string {
  return String(hora ?? '').slice(0, 5) || '—'
}

function formatearPrecio(valor: number): string {
  return Number(valor ?? 0).toFixed(2)
}

onMounted(() => {
  void listarDestacadasPortada().catch(() => {
    /* La portada no debe fallar si las destacadas no se pueden cargar. */
  })
})

/**
 * La portada es pública: si queda una sesión residual en el navegador, se cierra
 * antes de abrir el formulario para que el guard no devuelva al usuario al panel.
 */
async function irALogin(modo?: 'register'): Promise<void> {
  if (authStore.isAuthenticated) await authStore.logout()
  await router.push({
    path: '/login',
    ...(modo ? { query: { mode: modo } } : {}),
  })
}

const hoy = new Date().toISOString().slice(0, 10)
const origen = ref('')
const destino = ref('')
const fecha = ref('')
const pasajeros = ref(1)
const errorBusqueda = ref('')

const gruposCiudades = computed(() =>
  PROVINCIAS_ECUADOR.map((provincia) => ({
    nombre: provincia.nombre,
    cantones: [...provincia.cantones].sort((a, b) => a.localeCompare(b)),
  })).sort((a, b) => a.nombre.localeCompare(b.nombre)),
)

const rutasPopulares = [
  { etiqueta: 'Quito → Guayaquil', origen: 'Quito', destino: 'Guayaquil' },
  { etiqueta: 'Quito → Cuenca', origen: 'Quito', destino: 'Cuenca' },
  { etiqueta: 'Guayaquil → Ambato', origen: 'Guayaquil', destino: 'Ambato' },
]

const beneficios = [
  {
    icono: '🚌',
    titulo: 'Flota verificada',
    descripcion: 'Conoce la cooperativa, el bus, la marca y los detalles antes de elegir tu asiento.',
  },
  {
    icono: '🎟️',
    titulo: 'Asientos en tiempo real',
    descripcion: 'Solo ves frecuencias con suficientes asientos disponibles en un mismo bus.',
  },
  {
    icono: '🔒',
    titulo: 'Compra segura',
    descripcion: 'Paga con transferencia o tarjeta y recibe tus boletos con código QR.',
  },
]

const pasos = [
  {
    titulo: 'Busca tu ruta',
    descripcion: 'Indica origen, destino, fecha y cuántos pasajeros viajan. No necesitas cuenta.',
  },
  {
    titulo: 'Elige tus asientos',
    descripcion: 'Revisa el detalle del bus, selecciona los asientos y complete los datos de cada pasajero.',
  },
  {
    titulo: 'Inicia sesión y paga',
    descripcion: 'Accede o crea tu cuenta justo antes de confirmar. Recibe tus boletos al instante.',
  },
]

function rutaBusqueda() {
  return {
    path: '/buscar',
    query: {
      origen: origen.value.trim(),
      destino: destino.value.trim(),
      fecha: fecha.value,
      pasajeros: String(Math.max(1, Math.min(10, Number(pasajeros.value) || 1))),
    },
  }
}

function buscar(): void {
  errorBusqueda.value = ''

  if (!origen.value.trim() || !destino.value.trim() || !fecha.value) {
    errorBusqueda.value = 'Completa el origen, el destino y la fecha de viaje.'
    return
  }
  if (origen.value.trim().toLowerCase() === destino.value.trim().toLowerCase()) {
    errorBusqueda.value = 'El origen y el destino deben ser diferentes.'
    return
  }

  void router.push(rutaBusqueda())
}

function aplicarRutaPopular(ruta: { origen: string; destino: string }): void {
  origen.value = ruta.origen
  destino.value = ruta.destino
  if (!fecha.value) fecha.value = hoy
}

function irAlBuscador(): void {
  document.getElementById('buscador')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}
</script>
