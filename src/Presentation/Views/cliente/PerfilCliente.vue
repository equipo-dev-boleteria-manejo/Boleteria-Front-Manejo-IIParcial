<template>
  <div class="mx-auto max-w-5xl space-y-5 font-sans">
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-12 -top-14 h-48 w-48 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">👤</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Mi cuenta</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Editar mi perfil</h1>
            <p class="mt-1 max-w-xl text-xs leading-relaxed" :class="vista.descripcion">
              Actualiza tu foto de perfil y tu número de teléfono para que podamos contactarte
              si cambia el estado de tu viaje.
            </p>
          </div>
        </div>
        <router-link
          v-if="esCliente"
          to="/cliente/mis-boletos"
          class="shrink-0 rounded-xl px-4 py-2.5 text-center text-xs font-black shadow-sm transition"
          :class="vista.botonSuave"
        >
          Ver mis reservas →
        </router-link>
      </div>
    </section>

    <div class="grid gap-5 lg:grid-cols-[320px_1fr]">
      <!-- Tarjeta de identidad y foto -->
      <section class="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div
          class="mx-auto flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl text-3xl font-black text-white shadow-lg ring-4 ring-white"
          :style="{ background: `linear-gradient(135deg, ${tema.avatarFrom}, ${tema.avatarTo})` }"
        >
          <img v-if="fotoPreview" :src="fotoPreview" alt="Foto de perfil" class="h-full w-full object-cover" />
          <span v-else>{{ inicial }}</span>
        </div>
        <h2 class="mt-4 text-base font-black text-slate-900">{{ nombreCompleto }}</h2>
        <p class="mt-0.5 text-xs text-slate-500">{{ authStore.user?.email }}</p>
        <span
          class="mt-3 inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider"
          :style="{ backgroundColor: tema.chipBg, color: tema.chipText, border: `1px solid ${tema.chipBorder}` }"
        >
          {{ rolLegible }}
        </span>

        <input
          ref="inputFoto"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          class="hidden"
          @change="seleccionarFoto"
        />
        <button
          type="button"
          class="mt-5 w-full rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer"
          :class="vista.botonSuave"
          @click="inputFoto?.click()"
        >
          📷 Cambiar foto de perfil
        </button>
        <button
          v-if="fotoPreview"
          type="button"
          class="mt-2 w-full rounded-xl px-4 py-2 text-[11px] font-bold transition hover:underline cursor-pointer"
          :class="vista.acentoTexto"
          @click="quitarFoto"
        >
          Quitar foto
        </button>
        <p class="mt-3 text-[10px] leading-relaxed text-slate-400">PNG, JPG o WEBP · máximo 2 MB</p>
      </section>

      <!-- Formulario de datos editables -->
      <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-sm font-black uppercase tracking-wider text-slate-800">Datos de contacto</h2>
            <p class="mt-1 text-[11px] text-slate-500">Solo estos datos se pueden editar desde tu cuenta.</p>
          </div>
          <span class="rounded-xl bg-emerald-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700">Guardado local</span>
        </div>

        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Nombres</label>
            <input :value="authStore.user?.nombres || ''" disabled class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-500" />
          </div>
          <div>
            <label class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Apellidos</label>
            <input :value="authStore.user?.apellidos || ''" disabled class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-500" />
          </div>
          <div>
            <label class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Cédula</label>
            <input :value="authStore.user?.cedula || ''" disabled class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-500" />
          </div>
          <div>
            <label for="telefono" class="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Teléfono *</label>
            <input
              id="telefono"
              v-model="telefono"
              type="tel"
              inputmode="numeric"
              maxlength="14"
              placeholder="09XXXXXXXX"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:ring-2"
              :class="vista.foco"
            />
            <p class="mt-1 text-[10px] text-slate-400">Ejemplo: 0991234567 o +593 991234567</p>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p class="text-[11px] text-slate-400">Tus cambios se reflejan de inmediato en el menú.</p>
          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 cursor-pointer"
              @click="restablecer"
            >
              Restablecer
            </button>
            <button
              type="button"
              :disabled="guardando"
              class="rounded-xl px-5 py-2.5 text-xs font-black shadow-md transition disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              :class="vista.boton"
              @click="guardar"
            >
              {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '../../Store/authStore'
import { useNotificacionesStore } from '../../Store/notificacionesStore'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'
import { temaUsuario } from '../../Utils/coloresPerfil'
import { leerFotoPerfil, validarFotoPerfil } from '../../Utils/fotoPerfil'
import { normalizeRole } from '../../Utils/destinoInicio'
import { esSuperAdmin } from '../../../Domain/Constants/SuperAdmin'

const vista = useVistaTema()
const authStore = useAuthStore()
const notificaciones = useNotificacionesStore()
const { showSuccess, showError } = useFeedback()

const esCliente = computed(() => normalizeRole(authStore.user?.rol) === 'cliente')

const telefono = ref('')
const fotoPreview = ref<string | undefined>(undefined)
const inputFoto = ref<HTMLInputElement | null>(null)
const guardando = ref(false)

const tema = computed(() => temaUsuario(authStore.user))
const nombreCompleto = computed(() => authStore.user?.nombre || authStore.user?.nombres || 'Mi cuenta')
const inicial = computed(() => nombreCompleto.value.charAt(0).toUpperCase() || 'U')
const rolLegible = computed(() => {
  // El superadmin se identifica por correo: su rol normal es 'admin'.
  if (esSuperAdmin(authStore.user?.email)) return 'Superadministrador'
  const rol = normalizeRole(authStore.user?.rol)
  if (rol === 'admin') return 'Administrador'
  if (rol === 'encargado') return 'Encargado'
  if (rol === 'oficinista') return 'Oficinista'
  if (rol === 'chofer') return 'Chofer'
  if (rol === 'ayudante') return 'Ayudante'
  return 'Cliente'
})

function restablecer(): void {
  telefono.value = authStore.user?.telefono || ''
  fotoPreview.value = authStore.user?.fotoUrl
}

function normalizarTelefono(valor: string): string {
  const digitos = valor.replace(/\D/g, '')
  if (digitos.startsWith('593') && digitos.length === 12) return `0${digitos.slice(3)}`
  if (digitos.startsWith('9') && digitos.length === 9) return `0${digitos}`
  return digitos
}

function telefonoEsValido(valor: string): boolean {
  return /^0\d{9}$/.test(normalizarTelefono(valor))
}

async function seleccionarFoto(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const archivo = input.files?.[0]
  if (!archivo) return
  const error = validarFotoPerfil(archivo)
  if (error) {
    showError(error)
    input.value = ''
    return
  }
  try {
    fotoPreview.value = await leerFotoPerfil(archivo)
  } catch (err) {
    showError(err instanceof Error ? err.message : 'No se pudo cargar la foto.')
  } finally {
    input.value = ''
  }
}

function quitarFoto(): void {
  fotoPreview.value = undefined
}

function guardar(): void {
  if (!authStore.user) {
    showError('Inicia sesión para editar tu perfil.')
    return
  }
  if (!telefonoEsValido(telefono.value)) {
    showError('Ingresa un teléfono válido de 10 dígitos (ej. 0991234567).')
    return
  }

  guardando.value = true
  try {
    const telefonoNormalizado = normalizarTelefono(telefono.value)
    authStore.actualizarPerfil({ telefono: telefonoNormalizado, fotoUrl: fotoPreview.value })
    notificaciones.cargar(authStore.user)
    notificaciones.crear({
      titulo: 'Perfil actualizado',
      mensaje: 'Guardamos tus cambios de contacto y foto de perfil.',
      tipo: 'perfil',
      ruta: '/cliente/perfil',
    })
    showSuccess('Tu perfil se actualizó correctamente.')
  } catch {
    showError('No se pudo guardar el perfil. Intenta nuevamente.')
  } finally {
    guardando.value = false
  }
}

onMounted(restablecer)
watch(() => authStore.user?.id, restablecer)
</script>
