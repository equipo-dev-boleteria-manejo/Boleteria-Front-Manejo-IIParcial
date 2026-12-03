<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual del módulo: registro multi-cooperativa -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="absolute -bottom-16 right-24 h-44 w-44 rounded-full bg-indigo-300/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            🏢
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-300">
              Superadministración global
            </p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Registro de Cooperativas</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed text-indigo-100">
              Alta guiada en dos pasos: primero los datos legales de la cooperativa y luego el
              usuario administrador principal. La cooperativa se crea activa y con su identidad
              visual lista para operar.
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-black text-indigo-800 shadow-md transition hover:bg-indigo-50"
          @click="abrirWizard"
        >
          <span aria-hidden="true">＋</span>
          Nueva cooperativa
        </button>
      </div>
    </section>

    <div
      v-if="!esSuper"
      class="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800"
    >
      🔒 Solo el Superadministrador puede registrar cooperativas. Tu sesión no tiene ese permiso.
    </div>

    <template v-else>
      <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen de cooperativas">
        <MetricCard title="Cooperativas" :value="cooperativas.length" icon="🏢" description="Registradas en la plataforma" />
        <MetricCard title="Activas" :value="activas" icon="✅" description="Operando actualmente" variant="info" />
        <MetricCard title="Inactivas" :value="cooperativas.length - activas" icon="⛔" description="Suspendidas" variant="danger" />
        <MetricCard title="Con logo" :value="conLogo" icon="🖼️" description="Identidad visual cargada" variant="info" />
      </section>

      <section class="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label="Listado de cooperativas">
        <article
          v-for="coop in cooperativas"
          :key="coop.id"
          class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
        >
          <div class="h-2" :style="{ background: `linear-gradient(90deg, ${coop.colorPrimario}, ${coop.colorSecundario})` }"></div>
          <div class="flex items-start gap-4 p-5">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-lg font-black text-white shadow-inner"
              :style="{ backgroundColor: coop.colorPrimario }"
            >
              <img v-if="coop.logoUrl" :src="coop.logoUrl" alt="" class="h-full w-full object-cover" />
              <span v-else>{{ coop.nombre.charAt(0) }}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="truncate text-sm font-black text-slate-900">{{ coop.nombre }}</h3>
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                  :class="coop.estado === 'Activa' ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'"
                >
                  {{ coop.estado }}
                </span>
              </div>
              <p class="mt-0.5 text-xs text-slate-500">RUC {{ coop.ruc }}</p>
              <div class="mt-2 space-y-1 text-[11px] text-slate-500">
                <p>📞 {{ coop.telefono || 'Sin teléfono' }}</p>
                <p>📍 {{ coop.direccion || 'Sin dirección' }}</p>
                <p>✉️ {{ coop.email || 'Sin correo' }}</p>
              </div>
              <div class="mt-3 flex items-center gap-2">
                <span class="h-5 w-5 rounded-full ring-2 ring-white" :style="{ backgroundColor: coop.colorPrimario }" :title="coop.colorPrimario"></span>
                <span class="h-5 w-5 rounded-full ring-2 ring-white" :style="{ backgroundColor: coop.colorSecundario }" :title="coop.colorSecundario"></span>
                <span class="ml-auto text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {{ busesDe(coop.id) }} buses · {{ frecuenciasDe(coop.id) }} frecuencias
                </span>
              </div>
              <div class="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="text-[10px] font-black uppercase tracking-wider text-amber-700">Cupo de publicidades</p>
                    <p class="text-xs font-semibold text-slate-700">
                      {{ limitePublicidades(coop) }} cupo(s) contratados para frecuencias destacadas
                    </p>
                  </div>
                  <button
                    v-if="editandoCupoId !== coop.id"
                    type="button"
                    class="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                    @click="iniciarEdicionCupo(coop)"
                  >
                    Editar cupo
                  </button>
                </div>
                <div v-if="editandoCupoId === coop.id" class="mt-2 flex flex-wrap items-center gap-2">
                  <label class="sr-only" :for="`cupo-publicidad-${coop.id}`">Cupo de publicidades</label>
                  <input
                    :id="`cupo-publicidad-${coop.id}`"
                    v-model.number="cupoTemporal"
                    type="number"
                    min="0"
                    step="1"
                    inputmode="numeric"
                    class="w-28 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                  />
                  <button
                    type="button"
                    class="rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-amber-700 disabled:opacity-60"
                    :disabled="guardandoCupoId === coop.id"
                    @click="guardarCupo(coop)"
                  >
                    {{ guardandoCupoId === coop.id ? 'Guardando…' : 'Guardar cupo' }}
                  </button>
                  <button
                    type="button"
                    class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    :disabled="guardandoCupoId === coop.id"
                    @click="cancelarEdicionCupo"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-2.5">
            <button type="button" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100" @click="alternarEstado(coop)">
              {{ coop.estado === 'Activa' ? 'Suspender' : 'Activar' }}
            </button>
            <button type="button" class="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50" @click="eliminar(coop)">
              Eliminar
            </button>
          </div>
        </article>
      </section>
    </template>

    <!-- Wizard de dos pasos -->
    <ModalBase
      v-model="wizardAbierto"
      :title="paso === 1 ? 'Paso 1 · Datos de la cooperativa' : 'Paso 2 · Usuario administrador'"
      max-width="2xl"
      :close-on-click-outside="false"
    >
      <div class="space-y-4">
        <!-- Indicador de pasos -->
        <ol class="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider">
          <li class="flex items-center gap-2" :class="paso === 1 ? 'text-indigo-700' : 'text-slate-400'">
            <span class="flex h-6 w-6 items-center justify-center rounded-full" :class="paso === 1 ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'">1</span>
            Cooperativa
          </li>
          <li class="h-px flex-1 bg-slate-200"></li>
          <li class="flex items-center gap-2" :class="paso === 2 ? 'text-indigo-700' : 'text-slate-400'">
            <span class="flex h-6 w-6 items-center justify-center rounded-full" :class="paso === 2 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'">2</span>
            Administrador
          </li>
        </ol>

        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          ⚠️ {{ error }}
        </div>

        <div v-if="paso === 1" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <InputBase v-model="form.ruc" id="coop-ruc" label="RUC" maxlength="13" required placeholder="1791234567001" helper-text="13 dígitos del SRI." />
          <InputBase v-model="form.nombre" id="coop-nombre" label="Nombre de la cooperativa" required placeholder="Cooperativa Demo Boletería" />
          <InputBase v-model="form.telefono" id="coop-telefono" label="Teléfono" placeholder="02 555 0101" />
          <InputBase v-model="form.email" id="coop-email" label="Correo institucional" type="email" placeholder="contacto@cooperativa.ec" />
          <InputBase v-model="form.direccion" id="coop-direccion" label="Dirección" container-class="sm:col-span-2" placeholder="Av. Amazonas N34-120, Quito" />
          <div class="sm:col-span-2 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <label class="flex items-center gap-2 text-xs font-bold text-slate-600">
              Color primario
              <input v-model="form.colorPrimario" type="color" class="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
            </label>
            <label class="flex items-center gap-2 text-xs font-bold text-slate-600">
              Color secundario
              <input v-model="form.colorSecundario" type="color" class="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
            </label>
          </div>
        </div>

        <div v-else class="space-y-3">
          <div class="rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-800">
            Se registrará <strong>{{ form.nombre }}</strong> en Supabase y se creará al usuario
            administrador con la contraseña indicada. Podrá iniciar sesión de inmediato con ese
            correo y esa contraseña.
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputBase v-model="admin.nombres" id="coop-admin-nombres" label="Nombres" required placeholder="María Fernanda" />
            <InputBase v-model="admin.apellidos" id="coop-admin-apellidos" label="Apellidos" required placeholder="Gómez Silva" />
            <InputBase v-model="admin.cedula" id="coop-admin-cedula" label="Cédula" maxlength="10" required placeholder="1710034065" />
            <InputBase v-model="admin.email" id="coop-admin-email" label="Correo electrónico" type="email" required placeholder="admin@cooperativa.ec" />
            <InputBase
              v-model="password"
              id="coop-admin-password"
              label="Crear contraseña"
              :type="showPassword ? 'text' : 'password'"
              :error="errorPassword"
              required
              autocomplete="new-password"
              placeholder="••••••••"
              @blur="validatePassword"
            >
              <template #suffix>
                <button
                  type="button"
                  tabindex="-1"
                  class="cursor-pointer select-none text-xs font-bold text-indigo-700 hover:opacity-80"
                  @click.stop.prevent="showPassword = !showPassword"
                >
                  {{ showPassword ? 'Ocultar' : 'Ver' }}
                </button>
              </template>
            </InputBase>
            <InputBase
              v-model="confirmPassword"
              id="coop-admin-confirm"
              label="Confirmar contraseña"
              :type="showConfirmPassword ? 'text' : 'password'"
              :error="errorConfirmPassword"
              required
              autocomplete="new-password"
              placeholder="••••••••"
              @blur="validateConfirmPassword"
            >
              <template #suffix>
                <button
                  type="button"
                  tabindex="-1"
                  class="cursor-pointer select-none text-xs font-bold text-indigo-700 hover:opacity-80"
                  @click.stop.prevent="showConfirmPassword = !showConfirmPassword"
                >
                  {{ showConfirmPassword ? 'Ocultar' : 'Ver' }}
                </button>
              </template>
            </InputBase>
          </div>
          <div class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:col-span-2">
            <div class="flex items-center justify-between text-[11px] font-bold text-slate-600">
              <span>Seguridad de la contraseña</span>
              <span class="font-black text-indigo-700">{{ completedRequirements }}/4</span>
            </div>
            <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                class="h-full bg-indigo-600 transition-all duration-300"
                :style="{ width: `${(completedRequirements / 4) * 100}%` }"
              ></div>
            </div>
            <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px]">
              <span
                v-for="req in passwordRequirements"
                :key="req.label"
                class="flex items-center gap-1 font-semibold"
                :class="req.isValid ? 'text-emerald-700' : 'text-slate-400'"
              >
                <span>{{ req.isValid ? '✓' : '•' }}</span>
                <span>{{ req.label }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" @click="cerrarWizard">
          Cancelar
        </button>
        <button
          v-if="paso === 2"
          type="button"
          class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          @click="paso = 1"
        >
          ← Atrás
        </button>
        <button
          v-if="paso === 1"
          type="button"
          class="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700"
          @click="siguiente"
        >
          Siguiente →
        </button>
        <button
          v-else
          type="button"
          class="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="registrando"
          @click="finalizar"
        >
          {{ registrando ? 'Registrando…' : 'Finalizar registro' }}
        </button>
      </template>
    </ModalBase>

    <!-- Baja segura de cooperativa -->
    <ModalBase
      v-model="bajaAbierta"
      title="Baja de cooperativa"
      max-width="xl"
      :close-on-click-outside="!eliminandoBaja"
    >
      <div class="space-y-3">
        <div v-if="verificandoBaja" class="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-xs font-bold text-indigo-700">
          Consultando dependencias en Supabase…
        </div>

        <div v-if="errorBaja" class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          ⚠️ {{ errorBaja }}
        </div>

        <template v-if="cooperativaEnBaja">
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p class="text-sm font-black text-slate-900">{{ cooperativaEnBaja.nombre }}</p>
            <p class="text-[11px] text-slate-500">RUC {{ cooperativaEnBaja.ruc }}</p>
          </div>

          <template v-if="resumenBaja">
            <p class="text-xs font-bold text-slate-700">Elementos asociados encontrados:</p>
            <ul class="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <li
                v-for="item in [
                  { etiqueta: 'Buses', valor: resumenBaja.buses, bloquea: true },
                  { etiqueta: 'Grupos operativos', valor: resumenBaja.grupos, bloquea: true },
                  { etiqueta: 'Frecuencias', valor: resumenBaja.frecuencias, bloquea: true },
                  { etiqueta: 'Hojas de ruta', valor: resumenBaja.hojasRuta, bloquea: true },
                  { etiqueta: 'Usuarios', valor: resumenBaja.usuarios, bloquea: false },
                ]"
                :key="item.etiqueta"
                class="rounded-xl border px-3 py-2"
                :class="item.valor > 0
                  ? item.bloquea
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-500'"
              >
                <span class="block text-lg font-black">{{ item.valor }}</span>
                <span class="text-[10px] font-bold uppercase tracking-wider">{{ item.etiqueta }}</span>
              </li>
            </ul>

            <div
              v-if="bloqueosBaja.length > 0"
              class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              <p class="font-black">No se puede eliminar esta cooperativa</p>
              <p class="mt-1">Tiene dependencias activas: {{ bloqueosBaja.join(', ') }}.</p>
              <p class="mt-1 font-semibold">
                Primero retira o reasigna esos elementos; la baja solo se permite cuando no haya
                buses ni operación asociada.
              </p>
            </div>
            <div
              v-else
              class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"
            >
              ✅ No hay buses ni dependencias operativas. Puedes eliminar la cooperativa.
              <span v-if="resumenBaja.usuarios > 0">
                Los {{ resumenBaja.usuarios }} usuario(s) asociado(s) quedarán sin cooperativa.
              </span>
            </div>
          </template>
        </template>
      </div>

      <template #footer>
        <button
          type="button"
          class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          :disabled="eliminandoBaja"
          @click="cerrarBaja"
        >
          {{ bloqueosBaja.length > 0 ? 'Entendido' : 'Cancelar' }}
        </button>
        <button
          v-if="bloqueosBaja.length === 0 && resumenBaja && !verificandoBaja"
          type="button"
          class="rounded-xl bg-red-600 px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="eliminandoBaja"
          @click="confirmarBaja"
        >
          {{ eliminandoBaja ? 'Eliminando…' : 'Eliminar definitivamente' }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import ModalBase from '../../Components/ModalBase.vue'
import InputBase from '../../Components/InputBase.vue'
import MetricCard from '../../Components/MetricCard.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useFeedback } from '../../Composables/useFeedback'
import { usePasswordValidation } from '../../Composables/usePasswordValidation'
import { useRegistroCooperativa } from '../../Composables/useRegistroCooperativa'
import { useVistaTema } from '../../Composables/useVistaTema'
import {
  useOperacionRemota,
  type ResumenDependenciasCooperativa,
} from '../../Composables/useOperacionRemota'
import { SupabasePublicidadesRepository } from '../../../Infrastructure/Repositories/SupabasePublicidadesRepository'
import type { CooperativaOperativa } from '../../../Domain/Entities/Operacion'

const { operacion, esSuper } = useCooperativaActual()
const vista = useVistaTema()
const { showSuccess, showError, confirm: confirmar } = useFeedback()
const {
  error: errorRemoto,
  consultarDependenciasCooperativa,
  dependenciasBloqueantes,
  eliminarCooperativaRemota,
} = useOperacionRemota()

const {
  password,
  confirmPassword,
  showPassword,
  showConfirmPassword,
  errorPassword,
  errorConfirmPassword,
  passwordRequirements,
  completedRequirements,
  validatePassword,
  validateConfirmPassword,
  validateAll,
  resetPasswordFields,
} = usePasswordValidation()

const {
  registrando,
  error: errorRegistro,
  registrarCooperativa,
  descartarPendiente,
} = useRegistroCooperativa()

const cooperativas = computed(() => {
  // La sincronización remota puede espejar la demo con otro Id; mostramos una
  // sola tarjeta por RUC para que el superadmin vea únicamente la cooperativa real.
  const rucsVistos = new Set<string>()
  return operacion.cooperativas.filter((coop) => {
    const ruc = (coop.ruc ?? '').replace(/\D/g, '')
    const clave = ruc || `id-${coop.id}`
    if (rucsVistos.has(clave)) return false
    rucsVistos.add(clave)
    return true
  })
})
const activas = computed(() => cooperativas.value.filter((c) => c.estado === 'Activa').length)
const conLogo = computed(() => cooperativas.value.filter((c) => Boolean(c.logoUrl)).length)

function busesDe(cooperativaId: number): number {
  return operacion.buses.filter((b) => b.cooperativaId === cooperativaId).length
}

function frecuenciasDe(cooperativaId: number): number {
  return operacion.frecuencias.filter((f) => f.cooperativaId === cooperativaId).length
}

const publicidadesRepo = new SupabasePublicidadesRepository()
const editandoCupoId = ref<number | null>(null)
const cupoTemporal = ref(0)
const guardandoCupoId = ref<number | null>(null)

function limitePublicidades(coop: CooperativaOperativa): number {
  return Math.max(0, Math.floor(coop.limitePublicidades ?? 0))
}

function iniciarEdicionCupo(coop: CooperativaOperativa): void {
  editandoCupoId.value = coop.id
  cupoTemporal.value = limitePublicidades(coop)
}

function cancelarEdicionCupo(): void {
  editandoCupoId.value = null
  cupoTemporal.value = 0
}

async function guardarCupo(coop: CooperativaOperativa): Promise<void> {
  const valor = Math.max(0, Math.floor(Number(cupoTemporal.value) || 0))
  guardandoCupoId.value = coop.id
  try {
    await publicidadesRepo.actualizarLimite(coop.id, valor)
    operacion.actualizarCooperativa(coop.id, { limitePublicidades: valor })
    editandoCupoId.value = null
    showSuccess(`Cupo de publicidades de ${coop.nombre} actualizado a ${valor}.`)
  } catch (err: any) {
    showError(err?.message || 'No se pudo actualizar el cupo de publicidades.')
  } finally {
    guardandoCupoId.value = null
  }
}

async function cargarLimitesPublicidades(): Promise<void> {
  if (!esSuper.value) return
  const resultados = await Promise.allSettled(
    cooperativas.value.map(async (coop) => {
      const limite = await publicidadesRepo.obtenerLimite(coop.id)
      operacion.actualizarCooperativa(coop.id, { limitePublicidades: limite })
    }),
  )
  const fallo = resultados.find((resultado) => resultado.status === 'rejected')
  if (fallo && fallo.status === 'rejected') {
    console.warn('No se pudieron cargar algunos cupos de publicidad:', fallo.reason)
  }
}

onMounted(() => {
  void cargarLimitesPublicidades()
})

const wizardAbierto = ref(false)
const paso = ref<1 | 2>(1)
const error = ref('')

// Baja segura: primero se muestra qué tiene asociado, se bloquea si hay
// dependencias operativas y solo después se pide confirmación.
const bajaAbierta = ref(false)
const cooperativaEnBaja = ref<CooperativaOperativa | null>(null)
const resumenBaja = ref<ResumenDependenciasCooperativa | null>(null)
const verificandoBaja = ref(false)
const eliminandoBaja = ref(false)
const errorBaja = ref('')

const bloqueosBaja = computed(() =>
  resumenBaja.value ? dependenciasBloqueantes(resumenBaja.value) : [],
)

const form = reactive({
  ruc: '',
  nombre: '',
  telefono: '',
  direccion: '',
  email: '',
  colorPrimario: '#1e40af',
  colorSecundario: '#3b82f6',
})

const admin = reactive({
  nombres: '',
  apellidos: '',
  cedula: '',
  email: '',
})

function limpiar(): void {
  Object.assign(form, {
    ruc: '',
    nombre: '',
    telefono: '',
    direccion: '',
    email: '',
    colorPrimario: '#1e40af',
    colorSecundario: '#3b82f6',
  })
  Object.assign(admin, { nombres: '', apellidos: '', cedula: '', email: '' })
  resetPasswordFields()
  descartarPendiente()
  paso.value = 1
  error.value = ''
}

function abrirWizard(): void {
  limpiar()
  wizardAbierto.value = true
}

function cerrarWizard(): void {
  wizardAbierto.value = false
}

function siguiente(): void {
  if (form.ruc.replace(/\D/g, '').length !== 13) {
    error.value = 'El RUC debe tener 13 dígitos.'
    return
  }
  if (!form.nombre.trim()) {
    error.value = 'El nombre de la cooperativa es obligatorio.'
    return
  }
  error.value = ''
  paso.value = 2
}

async function finalizar(): Promise<void> {
  if (!admin.nombres.trim() || !admin.apellidos.trim()) {
    error.value = 'Nombres y apellidos del administrador son obligatorios.'
    return
  }
  if (admin.cedula.replace(/\D/g, '').length !== 10) {
    error.value = 'La cédula del administrador debe tener 10 dígitos.'
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin.email)) {
    error.value = 'El correo del administrador no es válido.'
    return
  }
  if (!validateAll()) {
    error.value = 'Revisa la contraseña del administrador y su confirmación.'
    return
  }

  const coop = await registrarCooperativa(
    {
      nombre: form.nombre,
      ruc: form.ruc,
      telefono: form.telefono,
      direccion: form.direccion,
      email: form.email,
      colorPrimario: form.colorPrimario,
      colorSecundario: form.colorSecundario,
    },
    {
      nombres: admin.nombres,
      apellidos: admin.apellidos,
      cedula: admin.cedula,
      email: admin.email,
      password: password.value,
    },
  )

  if (!coop) {
    error.value = errorRegistro.value || 'No se pudo completar el registro.'
    showError(error.value)
    return
  }

  showSuccess(
    `Cooperativa ${coop.nombre} y usuario administrador ${admin.email.trim()} registrados. ` +
    'Ya puede iniciar sesión con la contraseña creada.',
  )
  wizardAbierto.value = false
  limpiar()
}

function alternarEstado(coop: CooperativaOperativa): void {
  operacion.actualizarCooperativa(coop.id, {
    estado: coop.estado === 'Activa' ? 'Inactiva' : 'Activa',
  })
  showSuccess(`Cooperativa ${coop.nombre} ${coop.estado === 'Activa' ? 'suspendida' : 'activada'}.`)
}

async function eliminar(coop: CooperativaOperativa): Promise<void> {
  if (cooperativas.value.length <= 1) {
    showError('No se puede eliminar: debe existir al menos una cooperativa registrada.')
    return
  }

  cooperativaEnBaja.value = coop
  resumenBaja.value = null
  errorBaja.value = ''
  bajaAbierta.value = true
  verificandoBaja.value = true

  const resumen = await consultarDependenciasCooperativa(coop.id)
  verificandoBaja.value = false

  if (!resumen) {
    errorBaja.value = errorRemoto.value || 'No se pudieron consultar las dependencias en Supabase.'
    showError(errorBaja.value)
    return
  }
  resumenBaja.value = resumen
}

function cerrarBaja(): void {
  bajaAbierta.value = false
  cooperativaEnBaja.value = null
  resumenBaja.value = null
  errorBaja.value = ''
}

async function confirmarBaja(): Promise<void> {
  const coop = cooperativaEnBaja.value
  if (!coop || bloqueosBaja.value.length > 0) return

  const usuarios = resumenBaja.value?.usuarios ?? 0
  const detalle = usuarios
    ? `\n\nNota: ${usuarios} usuario(s) quedará(n) sin cooperativa asignada.`
    : ''

  const aceptado = await confirmar({
    title: 'Eliminar cooperativa',
    message:
      `Esta acción borrará "${coop.nombre}" de Supabase y del catálogo local. ` +
      'No se puede deshacer.' + detalle,
    confirmText: 'Eliminar definitivamente',
    cancelText: 'Cancelar',
    type: 'warning',
  })
  if (!aceptado) return

  eliminandoBaja.value = true
  const ok = await eliminarCooperativaRemota(coop.id)
  eliminandoBaja.value = false

  if (!ok) {
    errorBaja.value = errorRemoto.value || 'No se pudo eliminar la cooperativa en Supabase.'
    showError(errorBaja.value)
    return
  }

  operacion.eliminarCooperativa(coop.id)
  cerrarBaja()
  showSuccess(`Cooperativa ${coop.nombre} eliminada de Supabase y del sistema.`)
}
</script>
