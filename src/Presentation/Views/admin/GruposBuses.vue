<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: grupos operativos -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-8 -bottom-10 h-40 w-40 rounded-full bg-white/15" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl ring-1 ring-white/30">🚏</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Categorías operativas</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Grupos de Buses</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Cada bus y cada frecuencia pertenece a un único grupo. Los grupos definen qué
              unidades pueden cubrir una hoja de ruta y garantizan que no se mezcle flota.
            </p>
          </div>
        </div>
        <button type="button" class="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black shadow-sm transition" :class="vista.boton" @click="abrirNuevo">
          <span aria-hidden="true">＋</span> Nuevo grupo
        </button>
      </div>
    </section>

    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen de grupos">
      <MetricCard title="Grupos" :value="grupos.length" icon="🚏" description="Categorías operativas" />
      <MetricCard title="Buses asignados" :value="busesAsignados" icon="🚌" description="Con grupo definido" variant="success" />
      <MetricCard title="Frecuencias" :value="frecuenciasAsignadas" icon="🕒" description="Con grupo definido" variant="info" />
      <MetricCard title="Sin grupo" :value="busesSinGrupo + frecuenciasSinGrupo" icon="⚠️" description="Pendientes de clasificar" variant="warning" />
    </section>

    <div
      v-if="cargando"
      class="grid grid-cols-1 gap-4 xl:grid-cols-2"
      role="status"
      aria-label="Cargando grupos de buses"
    >
      <div v-for="n in 4" :key="`skeleton-${n}`" class="animate-pulse rounded-2xl border border-slate-200 bg-slate-100 p-5">
        <div class="h-4 w-1/3 rounded bg-slate-200"></div>
        <div class="mt-4 h-12 rounded-xl bg-slate-200"></div>
      </div>
    </div>

    <div
      v-if="!cargando && !grupos.length"
      class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
    >
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-2xl" aria-hidden="true">🚏</div>
      <h2 class="mt-4 text-base font-black text-slate-800">Aún no hay grupos operativos</h2>
      <p class="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
        Crea el primer grupo de esta cooperativa para organizar sus buses y frecuencias.
      </p>
      <button type="button" class="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black shadow-sm transition" :class="vista.boton" @click="abrirNuevo">
        <span aria-hidden="true">＋</span> Crear el primer grupo
      </button>
    </div>

    <div v-else-if="!cargando" class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <CardBase
        v-for="grupo in grupos"
        :key="grupo.id"
        padding="none"
        class="overflow-hidden"
      >
        <div class="h-1.5" :style="{ backgroundColor: grupo.color }"></div>
        <div class="p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg text-white shadow-sm" :style="{ backgroundColor: grupo.color }">🚌</div>
              <div>
                <input
                  v-model="grupo.nombre"
                  class="w-full bg-transparent text-sm font-black text-slate-900 focus:outline-none"
                  @change="guardarGrupo(grupo)"
                />
                <p class="mt-0.5 text-[11px] text-slate-500">{{ grupo.descripcion }}</p>
              </div>
            </div>
            <span class="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider" :class="grupo.estado === 'Activo' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'">
              {{ grupo.estado }}
            </span>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2 text-center">
            <div class="rounded-xl bg-slate-50 px-3 py-2">
              <p class="text-lg font-black text-slate-900">{{ busesDelGrupo(grupo.id).length }}</p>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Buses</p>
            </div>
            <div class="rounded-xl bg-slate-50 px-3 py-2">
              <p class="text-lg font-black text-slate-900">{{ frecuenciasDelGrupo(grupo.id).length }}</p>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Frecuencias</p>
            </div>
          </div>

          <div
            v-if="faltanBuses(grupo.id)"
            class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800"
          >
            ⚠️ Para {{ frecuenciasDelGrupo(grupo.id).filter((f) => f.activa).length }} frecuencias activas se necesitan
            {{ frecuenciasDelGrupo(grupo.id).filter((f) => f.activa).length + 2 }} buses (2 de descanso).
            Faltan {{ faltanBuses(grupo.id) }}.
          </div>

          <div class="mt-4 space-y-2">
            <p class="text-[10px] font-black uppercase tracking-wider text-slate-400">Asignar bus al grupo</p>
            <select
              class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2"
              :class="vista.foco"
              @change="asignarBus(grupo.id, $event)"
            >
              <option value="">Selecciona un bus…</option>
              <option v-for="bus in busesDisponibles" :key="bus.id" :value="bus.id">
                Bus {{ bus.numero }} · {{ bus.placa }}
              </option>
            </select>

            <p class="pt-1 text-[10px] font-black uppercase tracking-wider text-slate-400">Asignar frecuencia al grupo</p>
            <select
              class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2"
              :class="vista.foco"
              @change="asignarFrecuencia(grupo.id, $event)"
            >
              <option value="">Selecciona una frecuencia…</option>
              <option v-for="frecuencia in frecuenciasDisponibles" :key="frecuencia.id" :value="frecuencia.id">
                {{ operacion.etiquetaFrecuencia(frecuencia) }} ({{ grupoDe(frecuencia.grupoId) }})
              </option>
            </select>
          </div>

          <div class="mt-3 flex flex-wrap gap-1.5">
            <span
              v-for="bus in busesDelGrupo(grupo.id)"
              :key="bus.id"
              class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600"
            >
              🚌 {{ bus.numero }}
              <button type="button" class="text-red-400 hover:text-red-600" :aria-label="`Quitar bus ${bus.numero} del grupo`" @click="quitarBus(bus.id)">✕</button>
            </span>
          </div>

          <div class="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" class="rounded-lg px-3 py-1.5 text-[11px] font-black shadow-sm transition" :class="vista.boton" @click="guardarGrupo(grupo)">Guardar</button>
            <button type="button" class="rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50" @click="eliminar(grupo.id)">Eliminar</button>
          </div>
        </div>
      </CardBase>
    </div>

    <ModalBase v-model="modalAbierto" title="Nuevo grupo operativo" max-width="lg">
      <div class="space-y-3">
        <InputBase v-model="form.nombre" id="grupo-nombre" label="Nombre del grupo" required placeholder="Ej. Flota Interprovincial" />
        <InputBase v-model="form.descripcion" id="grupo-descripcion" label="Descripción" placeholder="Uso y características de las unidades" />
        <div class="flex items-center gap-3">
          <label class="text-xs font-bold text-slate-600">Color identificador</label>
          <input v-model="form.color" type="color" class="h-9 w-14 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
        </div>
        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700">{{ error }}</div>
      </div>
      <template #footer>
        <button type="button" class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" @click="modalAbierto = false">Cancelar</button>
        <button type="button" class="rounded-xl px-4 py-2 text-xs font-black shadow-sm transition" :class="vista.boton" @click="crear">Crear grupo</button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import MetricCard from '../../Components/MetricCard.vue'
import ModalBase from '../../Components/ModalBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import { useVistaTema } from '../../Composables/useVistaTema'
import { useFeedback } from '../../Composables/useFeedback'
import type { GrupoBus } from '../../../Domain/Entities/Operacion'

const vista = useVistaTema()
const { operacion, cooperativaId } = useCooperativaActual()
const remoto = useOperacionRemota()
const { showSuccess, showError } = useFeedback()

// La sincronización remota reemplaza en el store solo los datos de esta
// cooperativa, por lo que estas listas siempre reflejan buses/grupos reales.
const grupos = computed(() => operacion.gruposDe(cooperativaId.value))
const busesDisponibles = computed(() =>
  operacion.buses.filter((b) => b.cooperativaId === cooperativaId.value),
)
const frecuenciasDisponibles = computed(() =>
  operacion.frecuencias.filter((f) => f.cooperativaId === cooperativaId.value),
)
const busesAsignados = computed(() => busesDisponibles.value.filter((b) => b.grupoId).length)
const frecuenciasAsignadas = computed(() => frecuenciasDisponibles.value.filter((f) => f.grupoId).length)
const busesSinGrupo = computed(() => busesDisponibles.value.filter((b) => !b.grupoId).length)
const frecuenciasSinGrupo = computed(() => frecuenciasDisponibles.value.filter((f) => !f.grupoId).length)

function busesDelGrupo(grupoId: number) {
  return busesDisponibles.value.filter((b) => b.grupoId === grupoId)
}

function frecuenciasDelGrupo(grupoId: number) {
  return frecuenciasDisponibles.value.filter((f) => f.grupoId === grupoId)
}

function grupoDe(grupoId: number | null): string {
  if (!grupoId) return 'Sin grupo'
  return grupos.value.find((g) => g.id === grupoId)?.nombre ?? 'Sin grupo'
}

function faltanBuses(grupoId: number): number {
  const activas = frecuenciasDelGrupo(grupoId).filter((f) => f.activa).length
  const activos = busesDelGrupo(grupoId).filter((b) => b.estado === 'Activo').length
  return Math.max(0, activas + 2 - activos)
}

function colorValido(color: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(String(color ?? '').trim())
}

function validarGrupo(nombre: string, color: string, idExcluido?: number): string | null {
  const normalizado = String(nombre ?? '').trim().toLowerCase()
  if (!normalizado) return 'El nombre del grupo es obligatorio.'
  if (
    grupos.value.some(
      (grupo) =>
        grupo.id !== idExcluido && grupo.nombre.trim().toLowerCase() === normalizado,
    )
  ) {
    return 'Ya existe un grupo con ese nombre.'
  }
  if (!colorValido(color)) return 'Selecciona un color hexadecimal válido para el grupo.'
  return null
}

const modalAbierto = ref(false)
const cargando = ref(false)
const error = ref('')
const form = reactive({ nombre: '', descripcion: '', color: '#f59e0b' })

onMounted(async () => {
  cargando.value = true
  try {
    await remoto.sincronizarCooperativa(cooperativaId.value)
    await remoto.sincronizarGruposYBuses(cooperativaId.value)
  } finally {
    cargando.value = false
  }
})

function abrirNuevo(): void {
  Object.assign(form, { nombre: '', descripcion: '', color: '#f59e0b' })
  error.value = ''
  modalAbierto.value = true
}

async function crear(): Promise<void> {
  const nombre = form.nombre.trim()
  const mensajeError = validarGrupo(nombre, form.color)
  if (mensajeError) {
    error.value = mensajeError
    showError(mensajeError)
    return
  }
  const datos = {
    cooperativaId: cooperativaId.value,
    nombre,
    descripcion: form.descripcion.trim(),
    color: form.color,
  }
  // Alta optimista para reactividad inmediata; la sincronización posterior
  // sustituye este ID temporal por el ID real de Supabase.
  const local = operacion.crearGrupo(datos)
  modalAbierto.value = false
  showSuccess(`Grupo ${datos.nombre} creado correctamente.`)

  const creado = await remoto.crearGrupoRemoto(cooperativaId.value, datos)
  if (!creado) {
    operacion.eliminarGrupo(local.id)
    showError(remoto.error.value || 'No se pudo crear el grupo en Supabase.')
    return
  }
  await remoto.sincronizarGruposYBuses(cooperativaId.value)
}

async function guardarGrupo(grupo: GrupoBus): Promise<void> {
  const mensajeError = validarGrupo(grupo.nombre, grupo.color, grupo.id)
  if (mensajeError) {
    showError(mensajeError)
    return
  }
  const cambios = {
    nombre: grupo.nombre.trim(),
    descripcion: grupo.descripcion,
    color: grupo.color,
    estado: grupo.estado,
  }
  operacion.actualizarGrupo(grupo.id, cambios)

  const guardado = await remoto.actualizarGrupoRemoto(grupo.id, cambios, cooperativaId.value)
  if (!guardado) {
    showError(remoto.error.value || 'No se pudo actualizar el grupo en Supabase.')
    return
  }
  showSuccess(`Grupo ${grupo.nombre} actualizado.`)
}

async function asignarBus(grupoId: number, event: Event): Promise<void> {
  const busId = Number((event.target as HTMLSelectElement).value)
  if (!busId) return
  ;(event.target as HTMLSelectElement).value = ''

  operacion.asignarBusAGrupo(busId, grupoId)
  const guardado = await remoto.asignarBusAGrupoRemoto(busId, grupoId, cooperativaId.value)
  if (!guardado) {
    showError(remoto.error.value || 'No se pudo asignar el bus en Supabase.')
    return
  }
  showSuccess('Bus asignado al grupo operativo.')
}

async function quitarBus(busId: number): Promise<void> {
  operacion.asignarBusAGrupo(busId, null)
  const guardado = await remoto.asignarBusAGrupoRemoto(busId, null, cooperativaId.value)
  if (!guardado) {
    showError(remoto.error.value || 'No se pudo quitar el bus del grupo en Supabase.')
    return
  }
  showSuccess('Bus quitado del grupo operativo.')
}

async function asignarFrecuencia(grupoId: number, event: Event): Promise<void> {
  const frecuenciaId = Number((event.target as HTMLSelectElement).value)
  if (!frecuenciaId) return
  ;(event.target as HTMLSelectElement).value = ''

  operacion.asignarFrecuenciaAGrupo(frecuenciaId, grupoId)
  const guardado = await remoto.asignarFrecuenciaAGrupoRemoto(
    frecuenciaId,
    grupoId,
    cooperativaId.value,
  )
  if (!guardado) {
    showError(remoto.error.value || 'No se pudo asignar la frecuencia en Supabase.')
    return
  }
  showSuccess('Frecuencia asignada al grupo operativo.')
}

async function eliminar(grupoId: number): Promise<void> {
  if (busesDelGrupo(grupoId).length || frecuenciasDelGrupo(grupoId).length) {
    showError('No se puede eliminar un grupo con buses o frecuencias asignadas.')
    return
  }

  const eliminado = await remoto.eliminarGrupoRemoto(grupoId, cooperativaId.value)
  if (!eliminado) {
    showError(remoto.error.value || 'No se pudo eliminar el grupo en Supabase.')
    return
  }
  operacion.eliminarGrupo(grupoId)
  showSuccess('Grupo eliminado.')
}
</script>
