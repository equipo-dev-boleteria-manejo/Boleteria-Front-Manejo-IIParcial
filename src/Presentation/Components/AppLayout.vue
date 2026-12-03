<template>
  <div class="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-800">
    <!-- Backdrop para móviles -->
    <div
      v-if="mobileOpen"
      class="fixed inset-0 z-30 bg-black/60 transition-opacity md:hidden"
      @click="mobileOpen = false"
      aria-label="Cerrar menú lateral"
    />

    <!-- Sidebar Principal -->
    <aside
      class="sidebar-panel fixed inset-y-0 left-0 z-40 flex h-full flex-col text-white shadow-2xl transition-all duration-300 ease-in-out md:static no-print"
      :class="[
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        expanded ? 'w-72' : 'w-20'
      ]"
      :style="estilosSidebar"
      aria-label="Navegación principal del sistema"
    >
      <div class="h-1 w-full shrink-0" :style="{ backgroundColor: tema.acento }" aria-hidden="true"></div>
      <!-- Cabecera de la Barra Lateral -->
      <div class="border-b border-slate-800 p-4" :class="!expanded ? 'px-3 text-center' : ''">
        <div class="flex items-center gap-3" :class="!expanded ? 'justify-center' : 'justify-between'">
          <div class="flex items-center gap-3 overflow-hidden">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl font-black text-lg shadow-md ring-1 ring-white/20"
              :style="{ backgroundColor: tema.acento, color: tema.acentoTexto, boxShadow: `0 8px 22px ${tema.glow}` }"
            >
              <img v-if="marca.logoUrl" :src="marca.logoUrl" alt="Logo de la marca" class="h-full w-full object-cover" />
              <span v-else>{{ marca.nombre.charAt(0).toUpperCase() }}</span>
            </div>
            <div v-if="expanded" class="min-w-0 transition-opacity duration-200">
              <h1 class="truncate text-base font-black tracking-tight text-white leading-tight">
                {{ marca.nombre }}
              </h1>
              <p class="truncate text-[11px] font-semibold" :style="{ color: tema.chipText }">
                Cooperativas Ecuador
              </p>
            </div>
          </div>

          <!-- Botón de Colapso (Desktop) -->
          <button
            v-if="expanded"
            type="button"
            @click="expanded = !expanded"
            class="hidden rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors md:flex items-center justify-center"
            title="Colapsar menú"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

        <!-- Botón para expandir cuando está colapsado -->
        <button
          v-if="!expanded"
          type="button"
          @click="expanded = true"
          class="hidden mt-3 mx-auto rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors md:flex items-center justify-center"
          title="Expandir menú"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>

        <!-- Tarjeta de Usuario Activo en Sidebar (abre el menú de perfil) -->
        <div v-if="expanded && authStore.isAuthenticated" ref="perfilSidebarRef" class="relative mt-4">
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition hover:brightness-110 cursor-pointer"
            :style="{ backgroundColor: tema.chipBg, borderColor: tema.chipBorder }"
            :aria-expanded="menuAbierto === 'perfil-sidebar'"
            aria-haspopup="menu"
            aria-label="Abrir opciones de perfil"
            @click="alternarMenu('perfil-sidebar')"
          >
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-sm text-white ring-2 ring-white/25"
              :style="estiloAvatar"
            >
              <img v-if="fotoPerfil" :src="fotoPerfil" alt="Foto de perfil" class="h-full w-full object-cover" />
              <span v-else>{{ userInitial }}</span>
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-bold text-white">{{ displayName }}</span>
              <span
                class="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider"
                :style="{ backgroundColor: tema.acento, color: tema.acentoTexto }"
              >
                {{ currentRoleName }}
              </span>
            </span>
            <svg class="h-4 w-4 shrink-0 text-white/70" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <PerfilDropdown
            v-if="menuAbierto === 'perfil-sidebar'"
            :nombre="displayName"
            :email="authStore.user?.email || ''"
            :opciones="opcionesPerfil"
            class="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50"
            @seleccionado="cerrarMenus"
          />
        </div>

        <div
          v-else-if="expanded"
          class="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 p-3"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 font-bold text-sm ring-1 ring-white/20">
            👤
          </div>
          <p class="truncate text-xs font-bold text-slate-200">Invitado</p>
        </div>
      </div>

      <!-- Menú de Navegación -->
      <nav class="flex-1 space-y-1.5 overflow-y-auto px-3 py-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <router-link
          v-for="item in visibleItems"
          :key="item.to"
          :to="item.to"
          custom
          v-slot="{ href, navigate, isActive }"
        >
          <div class="group relative">
            <a
              :href="href"
              @click="navigate"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer"
              :class="[
                isActive
                  ? 'text-white font-bold shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80',
                !expanded ? 'justify-center px-0' : ''
              ]"
              :style="isActive ? { backgroundColor: tema.acento, color: tema.acentoTexto } : undefined"
            >
              <!-- Icono SVG -->
              <span class="shrink-0 text-slate-300 group-hover:text-white" :class="isActive ? 'text-white' : ''">
                <component :is="item.iconComponent" class="h-5 w-5" />
              </span>

              <span v-if="expanded" class="truncate">
                {{ item.label }}
              </span>
            </a>

            <!-- Tooltip flotante al estar colapsado (estilo IHC-Grupo2) -->
            <div
              v-if="!expanded"
              class="pointer-events-none absolute left-[calc(100%+0.75rem)] top-1/2 z-50 hidden w-48 -translate-y-1/2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-left shadow-2xl group-hover:block"
              role="tooltip"
            >
              <p class="text-xs font-bold text-white">{{ item.label }}</p>
              <p class="text-[10px] text-slate-400 mt-0.5">{{ item.desc }}</p>
            </div>
          </div>
        </router-link>
      </nav>

      <!-- Pie de Sesión -->
      <div class="border-t border-slate-800 p-3">
        <button
          v-if="authStore.isAuthenticated"
          type="button"
          @click="logout"
          class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:text-white hover:bg-rose-500/20 transition-all cursor-pointer"
          :class="!expanded ? 'justify-center px-0' : ''"
          :title="!expanded ? 'Cerrar Sesión' : ''"
        >
          <svg class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span v-if="expanded">Cerrar Sesión</span>
        </button>
        <router-link
          v-else
          to="/login"
          class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-blue-400 hover:text-white hover:bg-blue-600 transition-all"
          :class="!expanded ? 'justify-center px-0' : ''"
        >
          <svg class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
          </svg>
          <span v-if="expanded">Iniciar Sesión</span>
        </router-link>
      </div>
    </aside>

    <!-- Contenedor Principal -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <!-- Encabezado Superior -->
      <header class="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between shrink-0 shadow-xs z-20">
        <div class="flex items-center gap-3">
          <!-- Botón menú hamburguesa (móvil) -->
          <button
            type="button"
            @click="mobileOpen = true"
            class="md:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Abrir navegación"
          >
            <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
              Transporte Interprovincial del Ecuador
            </p>
            <h2 class="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-1 leading-tight">
              {{ currentTitle }}
            </h2>
          </div>
        </div>

        <!-- Información de Usuario, notificaciones y fecha -->
        <div class="flex items-center gap-2 sm:gap-3">
          <span class="hidden md:inline-block text-xs font-semibold text-slate-500 capitalize bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full">
            📅 {{ todayLabel }}
          </span>

          <template v-if="authStore.isAuthenticated">
            <!-- Campana de notificaciones -->
            <div ref="notificacionesRef" class="relative">
              <button
                type="button"
                class="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                :aria-expanded="menuAbierto === 'notificaciones'"
                aria-haspopup="dialog"
                aria-label="Ver notificaciones"
                @click="alternarMenu('notificaciones')"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span
                  v-if="notificaciones.totalNoLeidas"
                  class="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white ring-2 ring-white"
                >
                  {{ notificaciones.totalNoLeidas > 9 ? '9+' : notificaciones.totalNoLeidas }}
                </span>
              </button>

              <div
                v-if="menuAbierto === 'notificaciones'"
                class="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-2xl"
                role="dialog"
                aria-label="Centro de notificaciones"
                @click.stop
              >
                <div class="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                  <div>
                    <p class="text-xs font-black text-slate-900">Notificaciones</p>
                    <p class="text-[10px] font-semibold text-slate-500">{{ notificaciones.totalNoLeidas }} sin leer</p>
                  </div>
                  <button
                    type="button"
                    :disabled="!notificaciones.totalNoLeidas"
                    class="rounded-lg px-2 py-1 text-[10px] font-bold text-amber-700 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    @click="notificaciones.marcarTodas()"
                  >
                    Marcar todas
                  </button>
                </div>
                <div v-if="notificaciones.items.length" class="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  <button
                    v-for="notificacion in notificaciones.items.slice(0, 5)"
                    :key="notificacion.id"
                    type="button"
                    class="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 cursor-pointer"
                    @click="abrirNotificacion(notificacion)"
                  >
                    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base">
                      {{ iconosNotificacion[notificacion.tipo] || '🔔' }}
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="flex items-center gap-2">
                        <span class="truncate text-xs font-bold" :class="notificacion.leida ? 'text-slate-500' : 'text-slate-900'">{{ notificacion.titulo }}</span>
                        <span v-if="!notificacion.leida" class="h-2 w-2 shrink-0 rounded-full bg-amber-500"></span>
                      </span>
                      <span class="mt-0.5 block truncate text-[11px] text-slate-500">{{ notificacion.mensaje }}</span>
                      <span class="mt-1 block text-[10px] font-semibold text-slate-400">{{ formatearFechaNotificacion(notificacion.fecha) }}</span>
                    </span>
                  </button>
                </div>
                <div v-else class="px-5 py-10 text-center">
                  <p class="text-2xl">📭</p>
                  <p class="mt-2 text-xs font-bold text-slate-600">Sin notificaciones</p>
                  <p class="mt-1 text-[10px] text-slate-400">Los avisos aparecerán aquí.</p>
                </div>
                <router-link
                  to="/cliente/notificaciones"
                  class="block border-t border-slate-100 bg-slate-50/80 px-4 py-3 text-center text-[11px] font-black text-amber-700 transition hover:bg-amber-50"
                  @click="cerrarMenus"
                >
                  Ver todas las notificaciones →
                </router-link>
              </div>
            </div>

            <!-- Perfil en la barra superior -->
            <div ref="perfilHeaderRef" class="relative border-l border-slate-200 pl-2 sm:pl-3">
              <button
                type="button"
                class="flex items-center gap-2 rounded-xl p-1 transition hover:bg-slate-100 cursor-pointer"
                :aria-expanded="menuAbierto === 'perfil-header'"
                aria-haspopup="menu"
                aria-label="Abrir opciones de perfil"
                @click="alternarMenu('perfil-header')"
              >
                <span
                  class="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-white text-xs font-bold shadow-xs ring-2 ring-white"
                  :style="estiloAvatar"
                >
                  <img v-if="fotoPerfil" :src="fotoPerfil" alt="Foto de perfil" class="h-full w-full object-cover" />
                  <span v-else>{{ userInitial }}</span>
                </span>
                <span class="hidden text-left sm:block">
                  <span class="block text-xs font-bold leading-tight text-slate-900">{{ userShortName }}</span>
                  <span class="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">{{ currentRoleName }}</span>
                </span>
                <svg class="hidden h-4 w-4 text-slate-400 sm:block" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <PerfilDropdown
                v-if="menuAbierto === 'perfil-header'"
                :nombre="displayName"
                :email="authStore.user?.email || ''"
                :opciones="opcionesPerfil"
                class="absolute right-0 top-[calc(100%+0.75rem)] z-50"
                @seleccionado="cerrarMenus"
              />
            </div>
          </template>
        </div>
      </header>

      <!-- Área de Contenido Principal -->
      <main class="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6 bg-slate-50/70">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted, onBeforeUnmount, watch, type Component } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../Store/authStore'
import { useUiStore } from '../Store/uiStore'
import { useThemeStore } from '../Store/themeStore'
import { useNotificacionesStore, formatearFechaNotificacion } from '../Store/notificacionesStore'
import PerfilDropdown, { type OpcionPerfil } from './PerfilDropdown.vue'
import { useMarca } from '../Composables/useMarca'
import { useOperacionRemota } from '../Composables/useOperacionRemota'
import { claveTemaUsuario, paletaCooperativa, temaUsuario } from '../Utils/coloresPerfil'
import { normalizeRole } from '../Utils/destinoInicio'
import { esSuperAdmin } from '../../Domain/Constants/SuperAdmin'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const uiStore = useUiStore()
const themeStore = useThemeStore()
const marca = useMarca()
const notificaciones = useNotificacionesStore()

const haySupabaseConfigurado = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
    (import.meta.env.VITE_SUPABASE_ANON_KEY ||
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      import.meta.env.VITE_SUPABASE_KEY),
)

/** Aplica al arranque la identidad remota de la cooperativa de la sesión. */
function cargarIdentidadCooperativa(cooperativaId: number | null | undefined): void {
  if (esSuper.value) {
    themeStore.aplicarTema()
    return
  }
  const id = typeof cooperativaId === 'number' && cooperativaId > 0 ? cooperativaId : null
  if (!id) {
    themeStore.aplicarTema()
    return
  }
  themeStore.activarCooperativa(id)
  themeStore.aplicarTema()
  if (!haySupabaseConfigurado) return
  // No bloquea el render: si Supabase no responde se conserva el catálogo local.
  void useOperacionRemota()
    .sincronizarIdentidadCooperativa(id)
    .catch(() => {})
}

onMounted(() => {
  cargarIdentidadCooperativa(authStore.user?.cooperativaId)
  notificaciones.cargar(authStore.user)
  if (typeof document !== 'undefined') {
    document.addEventListener('click', manejarClicFuera)
    document.addEventListener('keydown', manejarTecla)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', manejarClicFuera)
    document.removeEventListener('keydown', manejarTecla)
  }
})

watch(
  () => authStore.user?.cooperativaId,
  (cooperativaId) => cargarIdentidadCooperativa(cooperativaId),
)

watch(
  () => authStore.user?.id,
  () => notificaciones.cargar(authStore.user),
)

const expanded = ref(true)
const menuAbierto = ref<'perfil-sidebar' | 'perfil-header' | 'notificaciones' | null>(null)
const perfilSidebarRef = ref<HTMLElement | null>(null)
const perfilHeaderRef = ref<HTMLElement | null>(null)
const notificacionesRef = ref<HTMLElement | null>(null)
const mobileOpen = ref(false)

// Componentes SVG reutilizables para el menú
const IconDashboard = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' }),
    ]),
}

const IconTickets = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z' }),
    ]),
}

const IconMyTickets = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' }),
    ]),
}

const IconCashier = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' }),
    ]),
}

const IconApprove = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' }),
    ]),
}

const IconQR = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z' }),
    ]),
}

const IconTripSheet = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' }),
    ]),
}

const IconFrequencies = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' }),
    ]),
}

const IconBuses = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M8 7h8m-8 4h8m-9 8h10M5 3h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm2 14a1 1 0 100 2 1 1 0 000-2zm10 0a1 1 0 100 2 1 1 0 000-2z' }),
    ]),
}

const IconUsers = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' }),
    ]),
}

const IconReports = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' }),
    ]),
}

const IconBuilding = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 9h.01M15 9h.01' }),
    ]),
}

const IconPalette = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M7 3a9 9 0 100 18c1.4 0 2.5-1.1 2.5-2.5 0-.7-.3-1.3-.8-1.8-.4-.4-.7-1-.7-1.7 0-1.4 1.1-2.5 2.5-2.5H15a6 6 0 006-6C21 4.8 16.5 3 11 3H7z' }),
      h('circle', { cx: '7.5', cy: '10.5', r: '1' }),
      h('circle', { cx: '11', cy: '7', r: '1' }),
      h('circle', { cx: '15', cy: '8', r: '1' }),
    ]),
}

const IconCatalog = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M4 6h16M4 12h16M4 18h10' }),
    ]),
}

const IconMap = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M9 20l-5-2V5l5 2m0 13l6-3V4L9 7m0 13V7m6 10l4-2V4l-4 2' }),
    ]),
}

const IconSeat = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M6 19v-6a2 2 0 012-2h3a2 2 0 012 2v6M6 19H4m14 0v-8a2 2 0 00-2-2h-1m3 10h2M8 11V7a2 2 0 012-2h2a2 2 0 012 2v4' }),
    ]),
}

const IconGroup = {
  render: () =>
    h('svg', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', viewBox: '0 0 24 24' }, [
      h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M12 7a3 3 0 11-6 0 3 3 0 016 0z' }),
    ]),
}

interface NavItem {
  to: string
  label: string
  desc: string
  iconComponent: Component
  roles?: string[]
  superadmin?: boolean
  /** No visible para el Superadministrador base. */
  excluirSuperadmin?: boolean
  /** Visible también para visitantes sin sesión. */
  public?: boolean
  /** Solo visible para el Superadministrador base (sección 1 del sistema). */
  soloSuperadmin?: boolean
  /** También visible en el menú del Superadministrador (ej. Dashboard). */
  incluirEnSuperadmin?: boolean
}

const ADMIN = ['admin', 'administrador']
const OFICINISTA = ['oficinista', 'encargado']
const CHOFER = ['chofer', 'ayudante']
const CLIENTE = ['cliente', 'usuario final']

// El administrador de cooperativa tiene un menú propio de configuración; el
// resto de operaciones diarias pertenecen a oficinistas y choferes.
const OTROS = [...OFICINISTA, ...CHOFER, ...CLIENTE]

const navItems: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    desc: 'Métricas, resumen operativo y KPIs de transporte.',
    iconComponent: IconDashboard,
    roles: OTROS,
    incluirEnSuperadmin: true,
  },
  {
    to: '/admin/cooperativas',
    label: 'Cooperativas',
    desc: 'Crear en 2 pasos y listar cooperativas.',
    iconComponent: IconBuilding,
    roles: ADMIN,
    superadmin: true,
    soloSuperadmin: true,
  },
  {
    to: '/admin/marcas',
    label: 'Marcas de Buses',
    desc: 'CRUD de marcas de chasis y carrocería.',
    iconComponent: IconBuses,
    roles: ADMIN,
    superadmin: true,
    soloSuperadmin: true,
  },
  {
    to: '/admin/ubicaciones',
    label: 'Provincias y Ciudades',
    desc: 'CRUD de ubicaciones para origen/destino.',
    iconComponent: IconMap,
    roles: ADMIN,
    superadmin: true,
    soloSuperadmin: true,
  },
  {
    to: '/admin/perfil',
    label: 'Perfil de Cooperativa',
    desc: 'Logo, colores institucionales primario/secundario y datos.',
    iconComponent: IconPalette,
    roles: ADMIN,
  },
  {
    to: '/admin/tipos-asiento',
    label: 'Tipos de Asiento',
    desc: 'Normal 0%, VIP +%, Ejecutivo +%, etc.',
    iconComponent: IconSeat,
    roles: ADMIN,
  },
  {
    to: '/admin/plantillas',
    label: 'Plantillas de Asientos',
    desc: 'Editor visual de distribuciones y recálculo de números.',
    iconComponent: IconSeat,
    roles: ADMIN,
  },
  {
    to: '/admin/grupos',
    label: 'Grupos de Buses',
    desc: 'Urbano, Interprovincial y Cantonal.',
    iconComponent: IconGroup,
    roles: ADMIN,
  },
  {
    to: '/admin/buses',
    label: 'Flota y Buses',
    desc: 'Registro con ComboBox de chasis, carrocería y grupo.',
    iconComponent: IconBuses,
    roles: ADMIN,
  },
  {
    to: '/admin/frecuencias',
    label: 'Frecuencias',
    desc: 'Origen/destino provincia-cantón, costo base y paradas.',
    iconComponent: IconFrequencies,
    roles: ADMIN,
  },
  {
    to: '/admin/publicidad',
    label: 'Publicidad de Frecuencias',
    desc: 'Destaca frecuencias propias hasta el cupo contratado.',
    iconComponent: IconFrequencies,
    roles: ADMIN,
    excluirSuperadmin: true,
  },
  {
    to: '/admin/hoja-ruta-automatizada',
    label: 'Hojas de Ruta',
    desc: 'Generador automático en matriz, rotación diagonal N+2 y publicación.',
    iconComponent: IconTripSheet,
    roles: [...ADMIN, ...OFICINISTA],
  },
  {
    to: '/admin/rutas',
    label: 'Rutas y Choferes',
    desc: 'Programa los viajes del día y asigna el chofer de cada ruta.',
    iconComponent: IconMap,
    roles: ADMIN,
  },
  {
    to: '/admin/usuarios',
    label: 'Gestión de Usuarios',
    desc: 'El superadmin crea administradores; el admin crea oficinistas y choferes.',
    iconComponent: IconUsers,
    roles: ADMIN,
    incluirEnSuperadmin: true,
  },
  {
    to: '/cliente/comprar-boleto',
    label: 'Comprar boleto',
    desc: 'Busca frecuencias, elige asientos y paga con tus datos.',
    iconComponent: IconTickets,
    roles: CLIENTE,
  },
  {
    to: '/cliente/mis-boletos',
    label: 'Mis Boletos',
    desc: 'Historial de compras y comprobantes de viaje.',
    iconComponent: IconMyTickets,
    roles: CLIENTE,
  },
  {
    to: '/cliente/hoja-ruta',
    label: 'Mi Hoja de Ruta',
    desc: 'Fechas, horarios, buses y estado de tus boletos.',
    iconComponent: IconTripSheet,
    roles: CLIENTE,
  },
  {
    to: '/oficinista/venta-boletos',
    label: 'Venta en Ventanilla',
    desc: 'Emisión inmediata de pasajes en terminal.',
    iconComponent: IconCashier,
    roles: OFICINISTA,
  },
  {
    to: '/oficinista/historial-ventas',
    label: 'Historial de Ventas',
    desc: 'Busca ventas por cédula, fecha, estado o código de boleto.',
    iconComponent: IconCashier,
    roles: OFICINISTA,
  },
  {
    to: '/oficinista/aprobar-pagos',
    label: 'Aprobar Transferencias',
    desc: 'Validación contable de pagos y depósitos bancarios.',
    iconComponent: IconApprove,
    roles: OFICINISTA,
  },
  {
    to: '/chofer/mis-rutas',
    label: 'Mis Rutas',
    desc: 'Frecuencias asignadas a mi bus e inicio de ruta.',
    iconComponent: IconBuses,
    roles: CHOFER,
  },
  {
    to: '/chofer/historial-viajes',
    label: 'Historial de Viajes',
    desc: 'Viajes iniciados y finalizados con fecha, bus y frecuencia.',
    iconComponent: IconTripSheet,
    roles: CHOFER,
  },
  {
    to: '/chofer/validar-qr',
    label: 'Control de Abordaje',
    desc: 'Lectura de códigos QR y control de pasajeros.',
    iconComponent: IconQR,
    roles: CHOFER,
  },
  {
    to: '/reportes',
    label: 'Auditoría y Reportes',
    desc: 'Trazabilidad de operaciones y gestión de cambios CCB.',
    iconComponent: IconReports,
    roles: ADMIN,
    incluirEnSuperadmin: true,
  },
]

const currentRole = computed(() => normalizeRole(authStore.role))
const esSuper = computed(() => esSuperAdmin(authStore.user?.email))

const currentRoleName = computed(() => {
  if (esSuper.value) return 'Superadministrador'
  const r = currentRole.value
  if (r === 'admin') return 'Administrador'
  if (r === 'encargado') return 'Encargado'
  if (r === 'oficinista') return 'Oficinista'
  if (r === 'chofer') return 'Chofer'
  if (r === 'ayudante') return 'Ayudante'
  return 'Cliente'
})

const displayName = computed(() => {
  const u = authStore.user
  return u?.nombre || u?.email || 'Usuario'
})

const userShortName = computed(() => {
  const u = authStore.user
  if (u?.nombres) return u.nombres.split(' ')[0]
  if (u?.nombre) return u.nombre.split(' ')[0]
  if (u?.email) return u.email.split('@')[0]
  return 'Invitado'
})

const userInitial = computed(() => {
  const name = userShortName.value
  return name.charAt(0).toUpperCase()
})

/** La cooperativa manda en el menú; el resto de roles usa su paleta por cuenta. */
const tema = computed(() =>
  themeStore.usaIdentidadCooperativa
    ? paletaCooperativa(themeStore.colorPrimario, themeStore.colorSecundario)
    : temaUsuario(authStore.user),
)

const estilosSidebar = computed(() => ({
  '--sidebar-from': tema.value.sidebarFrom,
  '--sidebar-to': tema.value.sidebarTo,
  '--sidebar-glow': tema.value.glow,
  '--sidebar-accent': tema.value.acento,
}))

const estiloAvatar = computed(() => ({
  background: `linear-gradient(135deg, ${tema.value.avatarFrom}, ${tema.value.avatarTo})`,
}))

const fotoPerfil = computed(() => authStore.user?.fotoUrl || '')

const iconosNotificacion: Record<string, string> = {
  compra: '🎟️',
  pago: '💳',
  perfil: '👤',
  sistema: 'ℹ️',
  recordatorio: '⏰',
}

const editarPerfil: OpcionPerfil = {
  to: '/cliente/perfil',
  etiqueta: 'Editar mi perfil',
  descripcion: 'Foto y teléfono',
  icono: '✏️',
}
const verNotificaciones: OpcionPerfil = {
  to: '/cliente/notificaciones',
  etiqueta: 'Notificaciones',
  descripcion: 'Avisos de tu cuenta',
  icono: '🔔',
}

/** Cada rol ve solo los accesos de cuenta coherentes con su operación. */
const opcionesPorRol: Record<string, OpcionPerfil[]> = {
  cliente: [
    editarPerfil,
    { to: '/cliente/mis-boletos', etiqueta: 'Tus reservas', descripcion: 'Boletos y comprobantes', icono: '🎫' },
    { to: '/cliente/hoja-ruta', etiqueta: 'Mi hoja de ruta', descripcion: 'Itinerario de tus viajes', icono: '🗺️' },
    { to: '/cliente/metodos-pago', etiqueta: 'Métodos de pago', descripcion: 'Tus tarjetas guardadas', icono: '💳' },
    verNotificaciones,
  ],
  chofer: [
    editarPerfil,
    { to: '/chofer/mis-rutas', etiqueta: 'Mis rutas', descripcion: 'Frecuencias asignadas', icono: '🧭' },
    { to: '/chofer/historial-viajes', etiqueta: 'Historial de viajes', descripcion: 'Viajes realizados', icono: '🛣️' },
    { to: '/chofer/validar-qr', etiqueta: 'Control de abordaje', descripcion: 'Validación de QR', icono: '📱' },
    verNotificaciones,
  ],
  oficinista: [
    editarPerfil,
    { to: '/oficinista/venta-boletos', etiqueta: 'Venta en Ventanilla', descripcion: 'Emisión de boletos', icono: '🎟️' },
    { to: '/oficinista/historial-ventas', etiqueta: 'Historial de Ventas', descripcion: 'Buscar ventas emitidas', icono: '🧾' },
    { to: '/oficinista/aprobar-pagos', etiqueta: 'Aprobar Transferencias', descripcion: 'Validación de pagos', icono: '✅' },
    verNotificaciones,
  ],
  // Encargado y ayudante son roles operativos: no tienen Perfil propio.
  encargado: [
    { to: '/oficinista/venta-boletos', etiqueta: 'Venta en Ventanilla', descripcion: 'Emisión de boletos', icono: '🎟️' },
    { to: '/oficinista/historial-ventas', etiqueta: 'Historial de Ventas', descripcion: 'Buscar ventas emitidas', icono: '🧾' },
    { to: '/oficinista/aprobar-pagos', etiqueta: 'Aprobar Transferencias', descripcion: 'Validación de pagos', icono: '✅' },
    verNotificaciones,
  ],
  ayudante: [
    { to: '/chofer/mis-rutas', etiqueta: 'Mis rutas', descripcion: 'Frecuencias asignadas', icono: '🧭' },
    { to: '/chofer/historial-viajes', etiqueta: 'Historial de viajes', descripcion: 'Viajes realizados', icono: '🛣️' },
    { to: '/chofer/validar-qr', etiqueta: 'Control de abordaje', descripcion: 'Validación de QR', icono: '📱' },
    verNotificaciones,
  ],
  admin: [
    editarPerfil,
    { to: '/admin/perfil', etiqueta: 'Perfil de Cooperativa', descripcion: 'Marca y contacto', icono: '🏢' },
    { to: '/admin/usuarios', etiqueta: 'Gestión de Usuarios', descripcion: 'Equipo operativo', icono: '👥' },
    verNotificaciones,
  ],
  superadmin: [
    { to: '/admin/cooperativas', etiqueta: 'Cooperativas', descripcion: 'Gestión global', icono: '🏢' },
    { to: '/admin/marcas', etiqueta: 'Marcas de Buses', descripcion: 'Catálogo global', icono: '🚌' },
    verNotificaciones,
  ],
}

const opcionesPerfil = computed<OpcionPerfil[]>(() => {
  const clave = esSuper.value ? 'superadmin' : currentRole.value
  return opcionesPorRol[clave] ?? opcionesPorRol[claveTemaUsuario(authStore.user)] ?? opcionesPorRol.cliente
})

function cerrarMenus(): void {
  menuAbierto.value = null
}

function alternarMenu(menu: NonNullable<typeof menuAbierto.value>): void {
  menuAbierto.value = menuAbierto.value === menu ? null : menu
}

function abrirNotificacion(notificacion: { id: string; leida: boolean; ruta?: string }): void {
  notificaciones.marcarLeida(notificacion.id)
  cerrarMenus()
  if (notificacion.ruta) {
    void router.push(notificacion.ruta)
  } else {
    void router.push('/cliente/notificaciones')
  }
}

function manejarClicFuera(event: MouseEvent): void {
  if (!menuAbierto.value) return
  const objetivo = event.target as Node | null
  if (!objetivo) return
  const contenedores = [perfilSidebarRef.value, perfilHeaderRef.value, notificacionesRef.value]
  if (contenedores.some((contenedor) => contenedor?.contains(objetivo))) return
  cerrarMenus()
}

function manejarTecla(event: KeyboardEvent): void {
  if (event.key === 'Escape') cerrarMenus()
}

const visibleItems = computed(() => {
  const role = currentRole.value
  if (!authStore.isAuthenticated) {
    return navItems.filter((item) => item.public && !item.soloSuperadmin)
  }

  // El Superadministrador base solo ve Dashboard, Perfil, Cooperativas y catálogos globales.
  if (esSuper.value) {
    return navItems.filter((item) => item.soloSuperadmin || item.incluirEnSuperadmin)
  }

  return navItems.filter((item) => {
    if (item.soloSuperadmin) return false
    if (!item.roles) return true
    return item.roles.map(normalizeRole).includes(role)
  })
})

/** Rutas de cuenta que no están en el menú lateral pero tienen cabecera propia. */
const titulosCuenta: Record<string, string> = {
  '/cliente/perfil': 'Mi Perfil',
  '/cliente/notificaciones': 'Notificaciones',
  '/cliente/metodos-pago': 'Métodos de Pago',
}

const currentTitle = computed(() => {
  const match = navItems.find((item) => item.to === route.path)
  return match?.label || titulosCuenta[route.path] || 'Panel de Gestión'
})

const todayLabel = computed(() =>
  new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
)

async function logout() {
  const confirmed = await uiStore.showConfirm({
    title: 'Cerrar Sesión',
    message: '¿Estás seguro de que deseas salir del sistema de boletería?',
    type: 'warning',
    confirmText: 'Cerrar Sesión',
    cancelText: 'Permanecer',
  })

  if (!confirmed) return

  await authStore.logout()
  // Cerrar sesión devuelve siempre a la portada pública.
  await router.push('/')
}
</script>

<style scoped>
/* El gradiente se calcula por usuario en coloresPerfil.ts y se inyecta por CSS vars. */
.sidebar-panel {
  background:
    radial-gradient(circle at 8% 0%, var(--sidebar-glow), transparent 45%),
    linear-gradient(165deg, var(--sidebar-from), var(--sidebar-to));
  border-right: 1px solid rgb(255 255 255 / 0.06);
}
</style>
