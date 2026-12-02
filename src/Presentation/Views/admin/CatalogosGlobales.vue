<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: catálogos maestros globales -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute right-6 top-6 grid grid-cols-3 gap-1.5 opacity-30" aria-hidden="true">
        <span v-for="n in 9" :key="n" class="h-2.5 w-2.5 rounded-sm bg-indigo-300"></span>
      </div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-2xl ring-1 ring-white/20">🗂️</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-300">Catálogos maestros globales</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">{{ titulo }}</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed text-indigo-100">
              {{ descripcion }}
            </p>
          </div>
        </div>
        <span class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-indigo-100 ring-1 ring-white/20">
          🔒 Solo Superadministrador
        </span>
      </div>
    </section>

    <div
      v-if="!esSuper"
      class="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800"
    >
      🔒 Los catálogos globales solo pueden ser modificados por el Superadministrador.
    </div>

    <template v-else>
      <div v-if="cargando" class="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs font-bold text-slate-500" role="status">
        Cargando catálogos globales…
      </div>
      <div v-else-if="errorCatalogos" class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800">
        ⚠️ {{ errorCatalogos }}
      </div>
      <template v-else>
      <nav v-if="tabsVisibles.length > 1" class="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm" aria-label="Secciones de catálogos">
        <button
          v-for="tab in tabsVisibles"
          :key="tab.id"
          type="button"
          class="flex-1 rounded-xl px-4 py-2.5 text-xs font-black transition"
          :class="tabActiva === tab.id ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'text-slate-500 hover:bg-slate-100'"
          @click="tabActiva = tab.id"
        >
          {{ tab.icono }} {{ tab.label }}
        </button>
      </nav>

      <!-- Marcas de chasis / carrocería -->
      <CardBase v-if="tabActiva === 'chasis' || tabActiva === 'carroceria'" :title="tabActiva === 'chasis' ? 'Marcas de chasis' : 'Marcas de carrocería'" :subtitle="'Usadas en el formulario de registro de buses.'">
        <div class="flex flex-col gap-2 sm:flex-row">
          <input
            v-model="nuevaMarca"
            :id="`input-marca-${tabActiva}`"
            type="text"
            class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            :placeholder="tabActiva === 'chasis' ? 'Ej. Mercedes-Benz' : 'Ej. Marcopolo'"
            @keyup.enter="agregarMarca"
          />
          <button type="button" class="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-black text-white hover:bg-indigo-700" @click="agregarMarca">
            Agregar marca
          </button>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="marca in marcasActuales"
            :key="marca.id"
            class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
          >
            <input
              v-model="marca.nombre"
              class="min-w-0 flex-1 bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
              @change="guardarMarca(marca)"
            />
            <span class="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">{{ marca.estado }}</span>
            <button type="button" class="text-xs font-bold text-red-500 hover:text-red-700" :aria-label="`Eliminar marca ${marca.nombre}`" @click="quitarMarca(marca.id)">✕</button>
          </div>
        </div>
      </CardBase>

      <!-- Provincias y cantones -->
      <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        <CardBase title="Provincias" :subtitle="`${provincias.length} provincias del Ecuador`">
          <form class="mb-3 flex flex-col gap-2" @submit.prevent="guardarProvincia">
            <input
              v-if="provinciaEnEdicion"
              v-model="provinciaEnEdicion.nombre"
              id="input-provincia-edicion"
              type="text"
              class="w-full rounded-xl border border-indigo-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              aria-label="Nombre de la provincia"
            />
            <input
              v-else
              v-model="nuevaProvincia"
              id="input-nueva-provincia"
              type="text"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              placeholder="Ej. Los Ríos"
              aria-label="Nueva provincia"
            />
            <div class="flex gap-2">
              <button type="submit" class="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-black text-white hover:bg-indigo-700">
                {{ provinciaEnEdicion ? 'Guardar provincia' : 'Agregar provincia' }}
              </button>
              <button
                v-if="provinciaEnEdicion"
                type="button"
                class="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                @click="cancelarEdicionProvincia"
              >
                Cancelar
              </button>
            </div>
          </form>

          <div class="max-h-[420px] space-y-1 overflow-y-auto pr-1">
            <div
              v-for="provincia in provincias"
              :key="provincia.id"
              class="flex items-center gap-1 rounded-xl px-2 py-1 transition"
              :class="provinciaSeleccionada === provincia.id ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
            >
              <button
                type="button"
                class="min-w-0 flex-1 truncate px-1 py-1 text-left text-xs font-bold"
                @click="provinciaSeleccionada = provincia.id"
              >
                {{ provincia.nombre }}
              </button>
              <span class="rounded-full px-1.5 py-0.5 text-[10px]" :class="provinciaSeleccionada === provincia.id ? 'bg-white/20' : 'bg-slate-100 text-slate-500'">
                {{ cantones.filter((c) => c.provinciaId === provincia.id).length }}
              </span>
              <button type="button" class="text-[11px] font-bold hover:underline" :aria-label="`Editar provincia ${provincia.nombre}`" @click="editarProvincia(provincia)">✎</button>
              <button type="button" class="text-[11px] font-bold text-red-500 hover:text-red-700" :aria-label="`Eliminar provincia ${provincia.nombre}`" @click="quitarProvincia(provincia.id)">✕</button>
            </div>
          </div>
        </CardBase>

        <CardBase :title="`Cantones de ${nombreProvincia}`" subtitle="Disponibles en los ComboBox de origen y destino.">
          <div class="flex flex-col gap-2 sm:flex-row">
            <input
              v-model="nuevoCanton"
              id="input-nuevo-canton"
              type="text"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              placeholder="Ej. Santo Domingo"
              @keyup.enter="agregarCanton"
            />
            <button type="button" class="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-black text-white hover:bg-indigo-700" @click="agregarCanton">
              Agregar cantón
            </button>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="canton in cantonesActuales"
              :key="canton.id"
              class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
            >
              <input
                v-if="cantonEnEdicion?.id === canton.id"
                v-model="cantonEnEdicion.nombre"
                class="min-w-0 flex-1 rounded-lg border border-indigo-300 px-2 py-1 text-xs focus:outline-none"
                :aria-label="`Editar cantón ${canton.nombre}`"
                @keyup.enter="guardarCanton"
              />
              <span v-else class="truncate">{{ canton.nombre }}</span>
              <button
                v-if="cantonEnEdicion?.id === canton.id"
                type="button"
                class="text-[11px] font-bold text-indigo-600 hover:underline"
                @click="guardarCanton"
              >
                Guardar
              </button>
              <button v-else type="button" class="text-[11px] font-bold text-slate-400 hover:text-indigo-600" :aria-label="`Editar cantón ${canton.nombre}`" @click="editarCanton(canton)">✎</button>
              <button type="button" class="text-red-400 hover:text-red-600" :aria-label="`Eliminar cantón ${canton.nombre}`" @click="quitarCanton(canton.id)">✕</button>
            </div>
          </div>

          <p class="mt-3 text-[11px] leading-relaxed text-slate-500">
            Los cambios se guardan en el catálogo global y quedan disponibles al crear o editar frecuencias.
          </p>
        </CardBase>
      </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import CardBase from '../../Components/CardBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'
import {
  useCatalogosGlobales,
  type TipoMarcaCatalogo,
} from '../../Composables/useCatalogosGlobales'
import type { MarcaCatalogo } from '../../../Domain/Entities/Operacion'

/** Cada ruta del menú del superadmin muestra solo su sección del catálogo. */
const props = defineProps<{ vista?: 'marcas' | 'ubicaciones' }>()

const { esSuper } = useCooperativaActual()
const { showSuccess, showError, confirm } = useFeedback()
const vista = useVistaTema()
const {
  cargando,
  error: errorCatalogos,
  provincias,
  cantones,
  marcasChasis,
  marcasCarroceria,
  cargarCatalogos,
  crearMarca: crearMarcaRemota,
  actualizarMarca: actualizarMarcaRemota,
  eliminarMarca: eliminarMarcaRemota,
  crearProvincia: crearProvinciaRemota,
  actualizarProvincia: actualizarProvinciaRemota,
  eliminarProvincia: eliminarProvinciaRemota,
  crearCanton: crearCantonRemoto,
  actualizarCanton: actualizarCantonRemoto,
  eliminarCanton: eliminarCantonRemoto,
} = useCatalogosGlobales()

const tabs = [
  { id: 'chasis', label: 'Marcas de chasis', icono: '⚙️' },
  { id: 'carroceria', label: 'Marcas de carrocería', icono: '🚌' },
  { id: 'ubicaciones', label: 'Provincias y cantones', icono: '📍' },
] as const

type TabId = (typeof tabs)[number]['id']

const tabsVisibles = computed(() =>
  props.vista === 'marcas'
    ? tabs.filter((tab) => tab.id !== 'ubicaciones')
    : props.vista === 'ubicaciones'
      ? tabs.filter((tab) => tab.id === 'ubicaciones')
      : tabs,
)

const titulo = computed(() =>
  props.vista === 'marcas'
    ? 'Marcas de Buses'
    : props.vista === 'ubicaciones'
      ? 'Provincias y Ciudades'
      : 'Marcas y Ubicaciones',
)

const descripcion = computed(() =>
  props.vista === 'marcas'
    ? 'Administra las marcas de chasis y carrocería que luego aparecerán en el registro de buses de las cooperativas.'
    : props.vista === 'ubicaciones'
      ? 'Administra provincias y cantones del Ecuador, usados como origen y destino al crear frecuencias.'
      : 'Datos compartidos por todas las cooperativas: marcas de chasis y carrocería para la flota, y provincias/cantones del Ecuador para los ComboBox de frecuencias.',
)

const tabActiva = ref<TabId>(props.vista === 'ubicaciones' ? 'ubicaciones' : 'chasis')

watch(
  () => props.vista,
  (vista) => {
    if (vista === 'ubicaciones') tabActiva.value = 'ubicaciones'
    else if (vista === 'marcas' && tabActiva.value === 'ubicaciones') tabActiva.value = 'chasis'
  },
)

const nuevaMarca = ref('')
const nuevoCanton = ref('')
const nuevaProvincia = ref('')
const provinciaEnEdicion = ref<{ id: string; nombre: string } | null>(null)
const cantonEnEdicion = ref<{ id: number; nombre: string } | null>(null)
const provinciaSeleccionada = ref('')

onMounted(async () => {
  const ok = await cargarCatalogos()
  if (ok && !provinciaSeleccionada.value) {
    provinciaSeleccionada.value = provincias.value[0]?.id ?? ''
  }
})

function tipoMarcaActiva(): TipoMarcaCatalogo {
  return tabActiva.value === 'chasis' ? 'chasis' : 'carroceria'
}

const marcasActuales = computed<MarcaCatalogo[]>(() =>
  tabActiva.value === 'chasis' ? marcasChasis.value : marcasCarroceria.value,
)

const nombreProvincia = computed(
  () => provincias.value.find((p) => p.id === provinciaSeleccionada.value)?.nombre ?? '',
)

const cantonesActuales = computed(() =>
  cantones.value.filter((c) => c.provinciaId === provinciaSeleccionada.value),
)

function falloOperacion(): void {
  showError(errorCatalogos.value || 'No se pudo completar la operación en Supabase.')
}

async function agregarMarca(): Promise<void> {
  const nombre = nuevaMarca.value.trim()
  if (!nombre) {
    showError('Ingresa el nombre de la marca.')
    return
  }
  if (marcasActuales.value.some((m) => m.nombre.toLowerCase() === nombre.toLowerCase())) {
    showError('Esa marca ya existe en el catálogo.')
    return
  }
  const creada = await crearMarcaRemota(tipoMarcaActiva(), nombre)
  if (!creada) {
    falloOperacion()
    return
  }
  nuevaMarca.value = ''
  showSuccess(`Marca ${nombre} agregada al catálogo global.`)
}

async function guardarMarca(marca: MarcaCatalogo): Promise<void> {
  const nombre = marca.nombre.trim()
  if (!nombre) {
    showError('El nombre de la marca es obligatorio.')
    return
  }
  if (
    marcasActuales.value.some(
      (item) => item.id !== marca.id && item.nombre.toLowerCase() === nombre.toLowerCase(),
    )
  ) {
    showError('Esa marca ya existe en el catálogo.')
    return
  }
  const guardada = await actualizarMarcaRemota(tipoMarcaActiva(), marca.id, nombre)
  if (guardada === null) {
    falloOperacion()
    return
  }
  showSuccess(`Marca ${nombre} actualizada.`)
}

async function quitarMarca(id: number): Promise<void> {
  const marca = marcasActuales.value.find((m) => m.id === id)
  const aceptado = await confirm({
    title: 'Eliminar marca',
    message: `¿Eliminar la marca ${marca?.nombre ?? ''} del catálogo global?`,
    type: 'warning',
    confirmText: 'Eliminar',
    cancelText: 'Cancelar',
  })
  if (!aceptado) return
  const eliminada = await eliminarMarcaRemota(tipoMarcaActiva(), id)
  if (eliminada === null) {
    falloOperacion()
    return
  }
  showSuccess('Marca eliminada del catálogo global.')
}

async function agregarCanton(): Promise<void> {
  const nombre = nuevoCanton.value.trim()
  if (!nombre) {
    showError('Ingresa el nombre del cantón.')
    return
  }
  if (!provinciaSeleccionada.value) {
    showError('Selecciona una provincia antes de agregar un cantón.')
    return
  }
  if (cantonesActuales.value.some((c) => c.nombre.toLowerCase() === nombre.toLowerCase())) {
    showError('Ese cantón ya existe en la provincia seleccionada.')
    return
  }
  const creado = await crearCantonRemoto(provinciaSeleccionada.value, nombre)
  if (!creado) {
    falloOperacion()
    return
  }
  nuevoCanton.value = ''
  showSuccess(`Cantón ${nombre} agregado a ${nombreProvincia.value}.`)
}

async function quitarCanton(id: number): Promise<void> {
  const canton = cantones.value.find((c) => c.id === id)
  const aceptado = await confirm({
    title: 'Eliminar cantón',
    message: `¿Eliminar el cantón ${canton?.nombre ?? ''} del catálogo global?`,
    type: 'warning',
    confirmText: 'Eliminar',
    cancelText: 'Cancelar',
  })
  if (!aceptado) return
  const eliminado = await eliminarCantonRemoto(id)
  if (eliminado === null) {
    falloOperacion()
    return
  }
  showSuccess('Cantón eliminado del catálogo.')
}

async function guardarProvincia(): Promise<void> {
  const nombre = (provinciaEnEdicion.value?.nombre ?? nuevaProvincia.value).trim()
  if (!nombre) {
    showError('El nombre de la provincia es obligatorio.')
    return
  }
  if (
    provincias.value.some(
      (p) => p.nombre.toLowerCase() === nombre.toLowerCase() && p.id !== provinciaEnEdicion.value?.id,
    )
  ) {
    showError('Esa provincia ya existe en el catálogo.')
    return
  }
  if (provinciaEnEdicion.value) {
    const guardada = await actualizarProvinciaRemota(provinciaEnEdicion.value.id, nombre)
    if (guardada === null) {
      falloOperacion()
      return
    }
    provinciaEnEdicion.value = null
    showSuccess('Provincia actualizada en el catálogo global.')
    return
  }
  const creada = await crearProvinciaRemota(nombre)
  if (!creada) {
    falloOperacion()
    return
  }
  provinciaSeleccionada.value = creada.id
  nuevaProvincia.value = ''
  showSuccess(`Provincia ${nombre} agregada al catálogo global.`)
}

function editarProvincia(provincia: { id: string; nombre: string }): void {
  provinciaEnEdicion.value = { id: provincia.id, nombre: provincia.nombre }
  nuevaProvincia.value = ''
}

function cancelarEdicionProvincia(): void {
  provinciaEnEdicion.value = null
}

async function quitarProvincia(id: string): Promise<void> {
  const provincia = provincias.value.find((p) => p.id === id)
  const cantidad = cantones.value.filter((c) => c.provinciaId === id).length
  const detalle = cantidad ? ` Se eliminarán también ${cantidad} cantón(es).` : ''
  const aceptado = await confirm({
    title: 'Eliminar provincia',
    message: `¿Eliminar la provincia ${provincia?.nombre ?? ''} del catálogo global?${detalle}`,
    type: 'warning',
    confirmText: 'Eliminar',
    cancelText: 'Cancelar',
  })
  if (!aceptado) return
  const eliminadas = await eliminarProvinciaRemota(id)
  if (eliminadas === null) {
    falloOperacion()
    return
  }
  if (provinciaSeleccionada.value === id) {
    provinciaSeleccionada.value = provincias.value[0]?.id ?? ''
  }
  provinciaEnEdicion.value = null
  showSuccess(`Provincia eliminada junto con ${eliminadas} cantón(es).`)
}

function editarCanton(canton: { id: number; nombre: string }): void {
  cantonEnEdicion.value = { id: canton.id, nombre: canton.nombre }
}

async function guardarCanton(): Promise<void> {
  const edicion = cantonEnEdicion.value
  if (!edicion) return
  const nombre = edicion.nombre.trim()
  if (!nombre) {
    showError('El nombre del cantón es obligatorio.')
    return
  }
  if (
    cantonesActuales.value.some(
      (c) => c.id !== edicion.id && c.nombre.toLowerCase() === nombre.toLowerCase(),
    )
  ) {
    showError('Ese cantón ya existe en la provincia seleccionada.')
    return
  }
  const guardado = await actualizarCantonRemoto(edicion.id, nombre)
  if (guardado === null) {
    falloOperacion()
    return
  }
  cantonEnEdicion.value = null
  showSuccess('Cantón actualizado en el catálogo global.')
}
</script>
