<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: editor de distribuciones -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute right-8 top-1/2 hidden -translate-y-1/2 grid-cols-4 gap-1.5 opacity-20 sm:grid" aria-hidden="true">
        <span v-for="n in 16" :key="n" class="h-6 w-6 rounded-md bg-white"></span>
      </div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">🧩</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Diseño de cabinas</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Plantillas de Asientos</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Distribuciones con pasillo central, baño trasero y zona de puerta que se puede mover.
              Pinta gradas con el pincel para marcar la zona elevada: cuentan como asientos vendibles.
            </p>
          </div>
        </div>
        <button type="button" class="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black shadow-sm transition" :class="vista.boton" @click="abrirNueva">
          <span aria-hidden="true">＋</span> Nueva plantilla
        </button>
      </div>
    </section>

    <section class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Listado de plantillas">
      <article v-for="plantilla in plantillas" :key="plantilla.id" class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
        <div class="flex items-center justify-between px-4 py-3" :class="vista.boton">
          <h3 class="truncate text-sm font-black">{{ plantilla.nombre }}</h3>
          <span class="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-black">{{ plantilla.pisos }} piso{{ plantilla.pisos > 1 ? 's' : '' }}</span>
        </div>
        <div class="p-4">
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="rounded-xl bg-slate-50 py-2">
              <p class="text-lg font-black text-slate-900">{{ operacion.totalAsientosPlantilla(plantilla) }}</p>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Asientos</p>
            </div>
            <div class="rounded-xl bg-slate-50 py-2">
              <p class="text-lg font-black text-slate-900">{{ plantilla.filas }}×{{ plantilla.columnas }}</p>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Grilla</p>
            </div>
            <div class="rounded-xl bg-slate-50 py-2">
              <p class="text-lg font-black text-slate-900">{{ busesConPlantilla(plantilla.id) }}</p>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Buses</p>
            </div>
          </div>

          <!-- Miniatura -->
          <div class="mt-3 flex flex-wrap gap-1">
            <span
              v-for="(celda, index) in plantilla.celdas.slice(0, 40)"
              :key="index"
              class="h-3 w-3 rounded-sm"
              :style="{ backgroundColor: colorCelda(celda) }"
              :title="`${celda.tipo}${esAsientoPlantilla(celda) ? ` · ${celda.numero ?? ''}` : ''}`"
            ></span>
            <span v-if="plantilla.celdas.length > 40" class="text-[10px] font-bold text-slate-400">+{{ plantilla.celdas.length - 40 }}</span>
          </div>

          <div class="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" class="rounded-lg px-3 py-1.5 text-[11px] font-black shadow-sm transition" :class="vista.boton" @click="editar(plantilla)">Editar distribución</button>
            <button type="button" class="rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50" @click="eliminar(plantilla.id)">Eliminar</button>
          </div>
        </div>
      </article>
    </section>

    <!-- Modal crear plantilla -->
    <ModalBase v-model="modalNueva" title="Nueva plantilla de asientos" max-width="lg">
      <div class="space-y-3">
        <InputBase v-model="form.nombre" id="plantilla-nombre" label="Nombre de la plantilla" required placeholder="Ej. Bus 50 asientos · 1 piso" />
        <div class="grid grid-cols-3 gap-3">
          <InputBase v-model="form.filas" id="plantilla-filas" label="Filas" type="number" min="1" max="20" />
          <InputBase v-model="form.columnas" id="plantilla-columnas" label="Columnas" type="number" min="2" max="6" />
          <InputBase v-model="form.pisos" id="plantilla-pisos" label="Pisos" type="number" min="1" max="2" />
        </div>
        <p class="rounded-xl border p-3 text-[11px] leading-relaxed" :class="vista.botonSuave">
          La plantilla se genera con pasillo central, asiento frontal único, baño trasero y
          puertas a mitad de cabina. Luego podrás mover la puerta y ajustar cada asiento.
        </p>
        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700">{{ error }}</div>
      </div>
      <template #footer>
        <button type="button" class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" @click="modalNueva = false">Cancelar</button>
        <button type="button" class="rounded-xl px-4 py-2 text-xs font-black shadow-sm transition" :class="vista.boton" @click="crear">Crear y editar</button>
      </template>
    </ModalBase>

    <!-- Editor interactivo -->
    <ModalBase v-model="modalEditor" title="Editor de distribución" max-width="4xl" body-class="overflow-y-auto lg:overflow-hidden">
      <div v-if="editor" class="space-y-3">
        <!-- Cabecera compacta -->
        <div class="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <input v-model="editor.nombre" class="w-full bg-transparent text-sm font-black text-slate-900 focus:outline-none" />
            <p class="text-[11px] text-slate-500">
              {{ operacion.totalAsientosPlantilla(editor) }} asientos útiles · {{ editor.filas }} filas × {{ editor.columnas }} columnas
            </p>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              v-for="piso in editor.pisos"
              :key="piso"
              type="button"
              class="rounded-lg px-2.5 py-1 text-[11px] font-black"
              :class="pisoActivo === piso ? vista.boton : 'border border-slate-300 bg-white text-slate-600'"
              @click="cambiarPiso(piso)"
            >
              Piso {{ piso }}
            </button>
          </div>
        </div>

        <div class="grid gap-3 lg:grid-cols-2 lg:items-start">
          <!-- Columna de herramientas -->
          <div class="min-w-0 space-y-3">
            <!-- Pinceles -->
            <section class="rounded-2xl border border-slate-200 p-2.5">
              <p class="mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">🖌️ Pinceles</p>
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="tipo in operacion.tiposAsiento"
                  :key="`tipo-${tipo.id}`"
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold"
                  :class="pincel.tipo === 'Asiento' && pincel.tipoAsiento === tipo.nombre ? vista.chip : 'border-slate-200 bg-white text-slate-600'"
                  @click="pincel = { tipo: 'Asiento', tipoAsiento: tipo.nombre }"
                >
                  <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: tipo.colorHex }"></span>
                  {{ tipo.nombre }}
                </button>
                <span class="mx-0.5 h-4 w-px bg-slate-200"></span>
                <button
                  v-for="herramienta in herramientas"
                  :key="herramienta.tipo"
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold"
                  :class="pincel.tipo === herramienta.tipo ? vista.chip : 'border-slate-200 bg-white text-slate-600'"
                  @click="pincel = { tipo: herramienta.tipo, tipoAsiento: 'Normal' }"
                >
                  {{ herramienta.icono }} {{ herramienta.label }}
                </button>
              </div>
            </section>

            <!-- Instrucciones -->
            <section class="rounded-2xl border p-2.5" :class="vista.botonSuave">
              <p class="mb-1.5 text-[10px] font-black uppercase tracking-wider" :class="vista.acentoTexto">Instrucciones</p>
              <ol class="list-decimal space-y-0.5 pl-4 text-[11px] leading-snug text-slate-600">
                <li>Elige un pincel y haz clic en una celda para pintarla.</li>
                <li>Usa 🪜 Grada para marcar asientos elevados: también se venden.</li>
                <li>Mueve la puerta con las flechas ← → ↑ ↓.</li>
                <li>Haz clic en un asiento para quitarlo, o pinta otra celda como asiento.</li>
                <li>Pulsa «Renumerar todos los asientos» para ordenar la numeración.</li>
              </ol>
            </section>

            <!-- Movimiento de puerta -->
            <section class="flex flex-wrap items-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 p-2.5">
              <span class="text-[11px] font-black text-amber-800">🚪 Mover puerta:</span>
              <button type="button" class="h-7 w-8 rounded-lg border border-amber-300 bg-white text-sm font-black text-amber-700 hover:bg-amber-100" title="Mover a la izquierda" @click="moverPuerta(0, -1)">←</button>
              <button type="button" class="h-7 w-8 rounded-lg border border-amber-300 bg-white text-sm font-black text-amber-700 hover:bg-amber-100" title="Mover a la derecha" @click="moverPuerta(0, 1)">→</button>
              <button type="button" class="h-7 w-8 rounded-lg border border-amber-300 bg-white text-sm font-black text-amber-700 hover:bg-amber-100" title="Mover hacia el frente" @click="moverPuerta(-1, 0)">↑</button>
              <button type="button" class="h-7 w-8 rounded-lg border border-amber-300 bg-white text-sm font-black text-amber-700 hover:bg-amber-100" title="Mover hacia atrás" @click="moverPuerta(1, 0)">↓</button>
            </section>

            <!-- Celda seleccionada -->
            <section class="rounded-2xl p-2.5" :class="[vista.borde, vista.fondo]">
              <template v-if="celdaSeleccionada">
                <p class="text-[11px] font-black uppercase tracking-wider" :class="vista.acentoTexto">
                  Celda seleccionada · Fila {{ celdaSeleccionada.fila }} · Columna {{ celdaSeleccionada.columna }}
                </p>
                <div v-if="esAsientoPlantilla(celdaSeleccionada)" class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <button type="button" class="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50" @click="quitarAsiento(celdaSeleccionada)">Quitar asiento</button>
                </div>
                <div v-else class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span class="text-[11px] font-semibold text-slate-600">Esta celda es {{ etiquetaCelda(celdaSeleccionada.tipo) }}.</span>
                  <button type="button" class="rounded-lg px-2.5 py-1 text-[11px] font-black shadow-sm transition" :class="vista.boton" @click="convertirEnAsiento(celdaSeleccionada)">Convertir en asiento</button>
                </div>
              </template>
              <p v-else class="text-[11px] font-semibold text-slate-500">
                Selecciona una celda para quitar el asiento o convertirla en asiento. También puedes usar los pinceles.
              </p>
              <button type="button" class="mt-2 w-full rounded-lg border px-3 py-1.5 text-[11px] font-black transition" :class="vista.botonSuave" @click="renumerarAsientosEditor">
                Renumerar todos los asientos
              </button>
            </section>
          </div>

          <!-- Columna de la grilla -->
          <div class="min-w-0 space-y-2">
            <div class="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white p-2.5">
              <div class="mx-auto max-w-sm">
                <div class="mb-1.5 rounded-lg bg-slate-100 px-2 py-1 text-center text-[9px] font-black uppercase tracking-wider text-slate-500">
                  🚌 Frente del bus · Piso {{ pisoActivo }}
                </div>
                <div class="grid gap-1" :style="{ gridTemplateColumns: `repeat(${editor.columnas}, minmax(0, 1fr))` }">
                  <button
                    v-for="celda in celdasPiso"
                    :key="`${celda.piso}-${celda.fila}-${celda.columna}`"
                    :data-test="`celda-${celda.fila}-${celda.columna}`"
                    type="button"
                    class="group relative flex h-7 items-center justify-center rounded-md border text-[10px] font-black transition hover:scale-105 sm:h-8"
                    :class="[claseCelda(celda), esSeleccionada(celda) ? 'ring-2 ring-emerald-400 ring-offset-1' : '']"
                    :style="estiloCelda(celda)"
                    :title="`Fila ${celda.fila}, columna ${celda.columna} · ${etiquetaCelda(celda.tipo)}${esAsientoPlantilla(celda) ? ` ${numeroAsiento(celda)}` : ''}`"
                    @click="onClickCelda(celda)"
                  >
                    <span v-if="esAsientoPlantilla(celda)">{{ numeroAsiento(celda) }}</span>
                    <span v-else-if="celda.tipo === 'Pasillo'">↕</span>
                    <span v-else-if="celda.tipo === 'Bano'">🚻</span>
                    <span v-else-if="celda.tipo === 'Puerta'">🚪</span>
                    <span v-else class="text-slate-300">·</span>
                    <span
                      v-if="esAsientoPlantilla(celda)"
                      :data-test="`quitar-${celda.fila}-${celda.columna}`"
                      class="absolute -right-1 -top-1 hidden h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[8px] font-black text-white group-hover:flex"
                      title="Quitar asiento"
                      @click.stop="quitarAsiento(celda)"
                    >✕</span>
                  </button>
                </div>
                <div class="mt-1.5 rounded-lg bg-slate-100 px-2 py-1 text-center text-[9px] font-black uppercase tracking-wider text-slate-500">
                  Parte trasera
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 px-1 text-[10px] font-semibold text-slate-500">
              <span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-slate-100 ring-1 ring-slate-300"></span> Vacío</span>
              <span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-violet-100 ring-1 ring-violet-400"></span> Grada</span>
              <span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-slate-200 ring-1 ring-slate-400"></span> Pasillo</span>
              <span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-sky-100 ring-1 ring-sky-300"></span> Baño</span>
              <span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-amber-100 ring-1 ring-amber-300"></span> Puerta</span>
            </div>
          </div>
        </div>

        <div v-if="errorEditor" class="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700">{{ errorEditor }}</div>
      </div>
      <template #footer>
        <button type="button" class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" @click="modalEditor = false">Cerrar</button>
        <button type="button" class="rounded-xl px-4 py-2 text-xs font-black shadow-sm transition" :class="vista.boton" @click="guardarEditor">Guardar plantilla</button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import ModalBase from '../../Components/ModalBase.vue'
import InputBase from '../../Components/InputBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useVistaTema } from '../../Composables/useVistaTema'
import { useFeedback } from '../../Composables/useFeedback'
import { usePlantillasAsientos } from '../../Composables/usePlantillasAsientos'
import { esAsientoPlantilla, generarCeldasBase, renumerarAsientos } from '../../Store/operacionStore'
import type { CeldaPlantilla, PlantillaAsiento, TipoCeldaPlantilla } from '../../../Domain/Entities/Operacion'

type Pincel = { tipo: TipoCeldaPlantilla; tipoAsiento: string }

const vista = useVistaTema()
const { operacion, cooperativaId } = useCooperativaActual()
const { showSuccess, showError } = useFeedback()
const {
  cargarPlantillas,
  crearPlantilla: crearPlantillaRemota,
  actualizarPlantilla: actualizarPlantillaRemota,
  eliminarPlantilla: eliminarPlantillaRemota,
} = usePlantillasAsientos()

const plantillas = computed(() => operacion.plantillas.filter((p) => p.cooperativaId === cooperativaId.value))

const herramientas: Array<{ tipo: TipoCeldaPlantilla; label: string; icono: string }> = [
  { tipo: 'Grada', label: 'Grada', icono: '🪜' },
  { tipo: 'Vacio', label: 'Vacío', icono: '⬜' },
  { tipo: 'Pasillo', label: 'Pasillo', icono: '↕️' },
  { tipo: 'Bano', label: 'Baño', icono: '🚻' },
  { tipo: 'Puerta', label: 'Puerta', icono: '🚪' },
]

const pincel = ref<Pincel>({ tipo: 'Asiento', tipoAsiento: 'Normal' })

const modalNueva = ref(false)
const modalEditor = ref(false)
const error = ref('')
const errorEditor = ref('')
const form = reactive({ nombre: '', filas: 13, columnas: 4, pisos: 1 })

const editor = ref<PlantillaAsiento | null>(null)
const pisoActivo = ref(1)
const celdaSeleccionada = ref<CeldaPlantilla | null>(null)

const celdasPiso = computed(() =>
  (editor.value?.celdas ?? []).filter((c) => c.piso === pisoActivo.value),
)

function busesConPlantilla(plantillaId: number): number {
  return operacion.buses.filter((b) => b.plantillaId === plantillaId).length
}

/** El store local es solo caché: Supabase manda y se replica sin compartir referencias. */
function copiaLocal(plantilla: PlantillaAsiento): PlantillaAsiento {
  return { ...plantilla, celdas: plantilla.celdas.map((celda) => ({ ...celda })) }
}

function reemplazarCache(remotas: PlantillaAsiento[]): void {
  const propias = remotas
    .filter((plantilla) => plantilla.cooperativaId === cooperativaId.value)
    .map(copiaLocal)
  const ajenas = operacion.plantillas
    .filter((plantilla) => plantilla.cooperativaId !== cooperativaId.value)
    .map(copiaLocal)
  operacion.plantillas.splice(0, operacion.plantillas.length, ...ajenas, ...propias)
}

function guardarEnCache(plantilla: PlantillaAsiento): void {
  const indice = operacion.plantillas.findIndex(
    (p) =>
      p.cooperativaId === plantilla.cooperativaId &&
      (p.id === plantilla.id || p.nombre === plantilla.nombre),
  )
  if (indice >= 0) operacion.plantillas.splice(indice, 1, copiaLocal(plantilla))
  else operacion.plantillas.push(copiaLocal(plantilla))
}

onMounted(() => {
  void cargarPlantillas(cooperativaId.value)
    .then(reemplazarCache)
    .catch((err: unknown) => {
      showError(err instanceof Error ? err.message : 'No se pudieron cargar las plantillas.')
    })
})

function etiquetaCelda(tipo: TipoCeldaPlantilla): string {
  const nombres: Record<TipoCeldaPlantilla, string> = {
    Asiento: 'Asiento',
    Grada: 'Grada',
    Vacio: 'Vacío',
    Pasillo: 'Pasillo',
    Bano: 'Baño',
    Puerta: 'Puerta',
  }
  return nombres[tipo]
}

function colorTipo(nombre: string): string {
  return operacion.tiposAsiento.find((t) => t.nombre === nombre)?.colorHex ?? '#3498db'
}

function colorCelda(celda: CeldaPlantilla): string {
  if (celda.tipo === 'Asiento') return colorTipo(celda.tipoAsiento)
  if (celda.tipo === 'Grada') return '#8b5cf6'
  if (celda.tipo === 'Bano') return '#bae6fd'
  if (celda.tipo === 'Puerta') return '#fde68a'
  if (celda.tipo === 'Pasillo') return '#cbd5e1'
  return '#e2e8f0'
}

function claseCelda(celda: CeldaPlantilla): string {
  if (celda.tipo === 'Asiento') return 'border-transparent text-white shadow-sm'
  if (celda.tipo === 'Grada') return 'border-violet-300 bg-violet-100 text-violet-700 shadow-sm'
  if (celda.tipo === 'Bano') return 'border-sky-200 bg-sky-50 text-sky-600'
  if (celda.tipo === 'Puerta') return 'border-amber-200 bg-amber-50 text-amber-600'
  if (celda.tipo === 'Pasillo') return 'border-slate-300 bg-slate-200 text-slate-500'
  return 'border-dashed border-slate-300 bg-slate-100 text-slate-300'
}

function estiloCelda(celda: CeldaPlantilla): Record<string, string> {
  return celda.tipo === 'Asiento' ? { backgroundColor: colorTipo(celda.tipoAsiento) } : {}
}

/** Numera los asientos en orden de piso → fila → columna, respetando cambios manuales. */
function numeroAsiento(celda: CeldaPlantilla): number {
  if (!editor.value) return 0
  if (typeof celda.numero === 'number' && celda.numero > 0) return celda.numero
  const asientos = [...editor.value.celdas]
    .filter(esAsientoPlantilla)
    .sort((a, b) => a.piso - b.piso || a.fila - b.fila || a.columna - b.columna)
  return asientos.findIndex((c) => c.piso === celda.piso && c.fila === celda.fila && c.columna === celda.columna) + 1
}

function esSeleccionada(celda: CeldaPlantilla): boolean {
  const sel = celdaSeleccionada.value
  return !!sel && sel.piso === celda.piso && sel.fila === celda.fila && sel.columna === celda.columna
}

function abrirNueva(): void {
  Object.assign(form, { nombre: '', filas: 13, columnas: 4, pisos: 1 })
  error.value = ''
  modalNueva.value = true
}

async function crear(): Promise<void> {
  if (!form.nombre.trim()) {
    error.value = 'El nombre de la plantilla es obligatorio.'
    return
  }
  const filas = Math.max(1, Number(form.filas) || 1)
  const columnas = Math.max(2, Number(form.columnas) || 2)
  const pisos = Math.min(2, Math.max(1, Number(form.pisos) || 1))
  try {
    const plantilla = await crearPlantillaRemota({
      cooperativaId: cooperativaId.value,
      nombre: form.nombre.trim(),
      filas,
      columnas,
      pisos,
      celdas: generarCeldasBase(filas, columnas, pisos),
    })
    guardarEnCache(plantilla)
    modalNueva.value = false
    error.value = ''
    editar(plantilla)
    showSuccess(`Plantilla ${plantilla.nombre} creada. Ajusta su distribución.`)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'No se pudo crear la plantilla.'
    showError(error.value)
  }
}

function editar(plantilla: PlantillaAsiento): void {
  editor.value = JSON.parse(JSON.stringify(plantilla)) as PlantillaAsiento
  renumerarAsientos(editor.value.celdas)
  pisoActivo.value = 1
  celdaSeleccionada.value = null
  errorEditor.value = ''
  modalEditor.value = true
}

function cambiarPiso(piso: number): void {
  pisoActivo.value = piso
  celdaSeleccionada.value = null
}

function celdaEnEditor(celda: CeldaPlantilla): CeldaPlantilla | undefined {
  return editor.value?.celdas.find(
    (c) => c.piso === celda.piso && c.fila === celda.fila && c.columna === celda.columna,
  )
}

function onClickCelda(celda: CeldaPlantilla): void {
  pintar(celda)
  const destino = celdaEnEditor(celda)
  if (destino) {
    celdaSeleccionada.value = destino
  }
}

function pintar(celda: CeldaPlantilla): void {
  if (!editor.value) return
  const destino = celdaEnEditor(celda)
  if (!destino) return
  const esAsiento = esAsientoPlantilla(pincel.value)
  destino.tipo = pincel.value.tipo
  // La grada conserva el tipo de asiento previo (o Normal) y sigue siendo vendible.
  destino.tipoAsiento =
    pincel.value.tipo === 'Asiento'
      ? pincel.value.tipoAsiento
      : esAsiento
        ? destino.tipoAsiento || 'Normal'
        : 'Normal'
  if (!esAsiento) {
    delete destino.numero
    delete destino.numeroManual
  }
  renumerarAsientos(editor.value.celdas)
}

function quitarAsiento(celda: CeldaPlantilla): void {
  if (!editor.value) return
  const destino = celdaEnEditor(celda)
  if (!destino) return
  destino.tipo = 'Vacio'
  destino.tipoAsiento = 'Normal'
  delete destino.numero
  delete destino.numeroManual
  renumerarAsientos(editor.value.celdas)
  errorEditor.value = ''
}

function convertirEnAsiento(celda: CeldaPlantilla): void {
  if (!editor.value) return
  const destino = celdaEnEditor(celda)
  if (!destino) return
  destino.tipo = 'Asiento'
  destino.tipoAsiento = pincel.value.tipo === 'Asiento' ? pincel.value.tipoAsiento : 'Normal'
  renumerarAsientos(editor.value.celdas)
  errorEditor.value = ''
}

function renumerarAsientosEditor(): void {
  if (!editor.value) return
  renumerarAsientos(editor.value.celdas, true)
  errorEditor.value = ''
  showSuccess('Asientos renumerados correctamente.')
}

function moverPuerta(deltaFila: number, deltaColumna: number): void {
  if (!editor.value) return
  const puertas = editor.value.celdas.filter(
    (c) => c.piso === pisoActivo.value && c.tipo === 'Puerta',
  )
  if (!puertas.length) {
    errorEditor.value = 'Este piso no tiene zona de puerta. Pinta una celda con la herramienta Puerta.'
    return
  }

  const destinos = puertas
    .map((c) => ({
      fila: Math.min(editor.value!.filas, Math.max(1, c.fila + deltaFila)),
      columna: Math.min(editor.value!.columnas, Math.max(1, c.columna + deltaColumna)),
    }))
    .filter(
      (pos, index, lista) =>
        lista.findIndex((otro) => otro.fila === pos.fila && otro.columna === pos.columna) === index,
    )

  puertas.forEach((c) => {
    c.tipo = 'Vacio'
    c.tipoAsiento = 'Normal'
    delete c.numero
    delete c.numeroManual
  })
  destinos.forEach((pos) => {
    const celda = editor.value!.celdas.find(
      (c) => c.piso === pisoActivo.value && c.fila === pos.fila && c.columna === pos.columna,
    )
    if (celda) {
      celda.tipo = 'Puerta'
      celda.tipoAsiento = 'Normal'
      delete celda.numero
      delete celda.numeroManual
    }
  })
  renumerarAsientos(editor.value.celdas)
  errorEditor.value = ''
}

async function guardarEditor(): Promise<void> {
  if (!editor.value) return
  renumerarAsientos(editor.value.celdas)
  const asientos = operacion.totalAsientosPlantilla(editor.value)
  if (asientos === 0) {
    errorEditor.value = 'La plantilla debe conservar al menos un asiento.'
    return
  }

  const cambios = {
    nombre: editor.value.nombre.trim() || 'Plantilla sin nombre',
    filas: editor.value.filas,
    columnas: editor.value.columnas,
    pisos: editor.value.pisos,
    celdas: editor.value.celdas,
  }
  try {
    const actualizada = await actualizarPlantillaRemota(editor.value.id, cambios)
    operacion.actualizarPlantilla(editor.value.id, cambios)
    guardarEnCache(actualizada)
    modalEditor.value = false
    showSuccess(`Plantilla actualizada con ${asientos} asientos útiles.`)
  } catch (err: unknown) {
    errorEditor.value = err instanceof Error ? err.message : 'No se pudo guardar la plantilla.'
    showError(errorEditor.value)
  }
}

async function eliminar(id: number): Promise<void> {
  try {
    await eliminarPlantillaRemota(id)
    operacion.eliminarPlantilla(id)
    const indice = operacion.plantillas.findIndex((plantilla) => plantilla.id === id)
    if (indice >= 0) operacion.plantillas.splice(indice, 1)
    showSuccess('Plantilla eliminada.')
  } catch (err: unknown) {
    showError(err instanceof Error ? err.message : 'No se pudo eliminar la plantilla.')
  }
}
</script>
