<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: identidad white-label de la cooperativa -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="absolute -bottom-20 left-24 h-48 w-48 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">
            🎨
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Identidad visual white-label
            </p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Perfil de la Cooperativa</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Personaliza el nombre, la información de contacto, el logo y los colores
              institucionales. El tema se aplica de inmediato en las vistas de Cooperativa,
              Oficinista y Chofer.
            </p>
          </div>
        </div>
        <span class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold ring-1 ring-white/20" :class="vista.descripcion">
          🎨 Colores dinámicos
        </span>
      </div>
    </section>

    <div v-if="!puedeEditar" class="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800">
      🔒 Solo el administrador de la cooperativa o el Superadministrador pueden editar el perfil.
    </div>

    <div v-else class="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,1fr)]">
      <!-- Formulario -->
      <CardBase>
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 class="text-sm font-black text-slate-900">Datos institucionales</h2>
            <p class="text-[11px] text-slate-500">Estos datos se muestran a los clientes en la búsqueda pública.</p>
          </div>
          <div v-if="esSuper" class="w-64">
            <label class="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">Cooperativa a editar</label>
            <select
              v-model.number="coopSeleccionada"
              class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2"
              :class="vista.foco"
            >
              <option v-for="coop in cooperativas" :key="coop.id" :value="coop.id">{{ coop.nombre }}</option>
            </select>
          </div>
        </div>

        <form class="space-y-4" @submit.prevent="guardar">
          <div
            v-if="mensaje"
            class="rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
            :class="mensaje.tipo === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'"
          >
            {{ mensaje.texto }}
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputBase id="perfil-nombre" v-model="form.nombre" label="Nombre de la cooperativa" required placeholder="Cooperativa Demo Boletería" />
            <InputBase id="perfil-ruc" v-model="form.ruc" label="RUC" maxlength="13" placeholder="1791234567001" />
            <InputBase id="perfil-telefono" v-model="form.telefono" label="Teléfono" placeholder="02 555 0101" />
            <InputBase id="perfil-email" v-model="form.email" label="Correo institucional" type="email" placeholder="contacto@cooperativa.ec" />
            <InputBase id="perfil-direccion" v-model="form.direccion" label="Dirección" container-class="sm:col-span-2" placeholder="Av. Amazonas N34-120, Quito" />
            <InputBase
              id="perfil-logo"
              v-model="form.logoUrl"
              label="URL del logo"
              container-class="sm:col-span-2"
              placeholder="https://mi-cooperativa.ec/logo.png"
              helper-text="Pega la URL pública del logo o selecciona un archivo local."
            />
            <label class="block sm:col-span-2">
              <span class="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Subir logo (se guarda como imagen incrustada)
              </span>
              <input
                id="perfil-logo-archivo"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                @change="cargarLogoDesdeArchivo"
              />
            </label>
          </div>

          <fieldset class="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <legend class="px-1 text-[11px] font-black uppercase tracking-wider text-slate-500">
              Redes sociales y sitio web
            </legend>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InputBase id="perfil-facebook" v-model="form.facebook" label="Facebook" placeholder="https://facebook.com/mi-cooperativa" />
              <InputBase id="perfil-instagram" v-model="form.instagram" label="Instagram" placeholder="https://instagram.com/mi-cooperativa" />
              <InputBase id="perfil-x" v-model="form.x" label="X (Twitter)" placeholder="https://x.com/mi-cooperativa" />
              <InputBase id="perfil-web" v-model="form.web" label="Sitio web" placeholder="https://mi-cooperativa.ec" />
            </div>
          </fieldset>

          <fieldset class="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <legend class="px-1 text-[11px] font-black uppercase tracking-wider text-slate-500">
              Soporte al cliente
            </legend>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InputBase id="perfil-soporte-email" v-model="form.soporteEmail" label="Correo de soporte" type="email" placeholder="soporte@cooperativa.ec" />
              <InputBase id="perfil-soporte-telefono" v-model="form.soporteTelefono" label="Teléfono de soporte" placeholder="1800 555 0101" />
            </div>
          </fieldset>

          <div class="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
            <label class="flex items-center gap-3 text-xs font-bold text-slate-600">
              <input v-model="form.colorPrimario" type="color" class="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5" />
              <span>
                <span class="block">Color primario</span>
                <span class="font-mono text-[10px] font-normal text-slate-400">{{ form.colorPrimario }}</span>
              </span>
            </label>
            <label class="flex items-center gap-3 text-xs font-bold text-slate-600">
              <input v-model="form.colorSecundario" type="color" class="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5" />
              <span>
                <span class="block">Color secundario</span>
                <span class="font-mono text-[10px] font-normal text-slate-400">{{ form.colorSecundario }}</span>
              </span>
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <ButtonBase variant="outline" type="button" @click="restablecer">Descartar cambios</ButtonBase>
            <ButtonBase type="submit" :loading="guardando" :class="vista.boton">
              <span aria-hidden="true">💾</span>
              Guardar perfil
            </ButtonBase>
          </div>
        </form>
      </CardBase>

      <!-- Vista previa en vivo -->
      <div class="space-y-4">
        <CardBase title="Vista previa del tema" subtitle="Así verán la identidad tus oficinistas y choferes.">
          <div class="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
            <div class="flex items-center gap-3 p-4 text-white" :style="{ background: `linear-gradient(120deg, ${form.colorPrimario}, ${form.colorSecundario})` }">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/20 text-lg font-black ring-1 ring-white/30">
                <img v-if="form.logoUrl" :src="form.logoUrl" alt="" class="h-full w-full object-cover" />
                <span v-else>{{ (form.nombre || 'C').charAt(0).toUpperCase() }}</span>
              </div>
              <div class="min-w-0">
                <p class="truncate text-sm font-black">{{ form.nombre || 'Nombre de la cooperativa' }}</p>
                <p class="truncate text-[11px] font-semibold text-white/80">{{ form.email || 'contacto@cooperativa.ec' }}</p>
              </div>
            </div>
            <div class="space-y-2 bg-white p-4">
              <div class="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold" :style="{ backgroundColor: `${form.colorPrimario}14`, color: form.colorPrimario }">
                <span>🏠 Panel principal</span>
                <span class="rounded-full px-2 py-0.5 text-[10px] text-white" :style="{ backgroundColor: form.colorPrimario }">Activo</span>
              </div>
              <div class="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-600">
                <span>📞 {{ form.telefono || 'Sin teléfono' }}</span>
                <span>📍 {{ form.direccion ? form.direccion.slice(0, 22) : 'Sin dirección' }}</span>
              </div>
              <div class="h-2 rounded-full" :style="{ background: `linear-gradient(90deg, ${form.colorPrimario}, ${form.colorSecundario})` }"></div>
            </div>
          </div>
        </CardBase>

        <CardBase title="Aplicación del tema" subtitle="Variables CSS globales activas.">
          <div class="space-y-2 text-xs">
            <div class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span class="font-mono text-[11px] text-slate-500">--color-primario</span>
              <span class="flex items-center gap-2 font-bold text-slate-700">
                <span class="h-4 w-4 rounded-full ring-1 ring-slate-300" :style="{ backgroundColor: form.colorPrimario }"></span>
                {{ form.colorPrimario }}
              </span>
            </div>
            <div class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <span class="font-mono text-[11px] text-slate-500">--color-secundario</span>
              <span class="flex items-center gap-2 font-bold text-slate-700">
                <span class="h-4 w-4 rounded-full ring-1 ring-slate-300" :style="{ backgroundColor: form.colorSecundario }"></span>
                {{ form.colorSecundario }}
              </span>
            </div>
            <p class="pt-1 text-[11px] leading-relaxed text-slate-400">
              El tema se aplica automáticamente al guardar. Si cambias de cooperativa como
              Superadministrador, el color de la barra lateral y los acentos se actualizan.
            </p>
          </div>
        </CardBase>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import { useVistaTema } from '../../Composables/useVistaTema'
import { useThemeStore } from '../../Store/themeStore'
import { useFeedback } from '../../Composables/useFeedback'

const vista = useVistaTema()
const { operacion, cooperativaId, esSuper, authStore } = useCooperativaActual()
const themeStore = useThemeStore()
const { showSuccess, showError } = useFeedback()

const cooperativas = computed(() => operacion.cooperativas)
const coopSeleccionada = ref<number>(cooperativaId.value)

const coop = computed(
  () => operacion.obtenerCooperativa(coopSeleccionada.value) ?? operacion.cooperativaPorDefecto ?? null,
)

const puedeEditar = computed(() => {
  const rol = (authStore.user?.rol || '').toLowerCase()
  return esSuper.value || rol === 'admin' || rol === 'administrador'
})

const form = reactive({
  nombre: '',
  ruc: '',
  telefono: '',
  direccion: '',
  email: '',
  logoUrl: '',
  colorPrimario: '#1e40af',
  colorSecundario: '#3b82f6',
  facebook: '',
  instagram: '',
  x: '',
  web: '',
  soporteEmail: '',
  soporteTelefono: '',
})

const guardando = ref(false)
const mensaje = ref<{ tipo: 'error' | 'exito'; texto: string } | null>(null)

function cargarFormulario(): void {
  const actual = coop.value
  if (!actual) return
  Object.assign(form, {
    nombre: actual.nombre,
    ruc: actual.ruc,
    telefono: actual.telefono,
    direccion: actual.direccion,
    email: actual.email,
    logoUrl: actual.logoUrl,
    colorPrimario: actual.colorPrimario,
    colorSecundario: actual.colorSecundario,
  })
  themeStore.activarCooperativa(actual.id)
  Object.assign(form, {
    facebook: themeStore.redes.facebook,
    instagram: themeStore.redes.instagram,
    x: themeStore.redes.x,
    web: themeStore.redes.web,
    soporteEmail: themeStore.soporte.email,
    soporteTelefono: themeStore.soporte.telefono,
  })
}

watch(coop, cargarFormulario, { immediate: true })

/** Convierte el archivo seleccionado en data URL para guardarlo junto al perfil. */
function cargarLogoDesdeArchivo(event: Event): void {
  const input = event.target as HTMLInputElement
  const archivo = input.files?.[0]
  if (!archivo) return
  if (!archivo.type.startsWith('image/')) {
    mensaje.value = { tipo: 'error', texto: 'Selecciona un archivo de imagen válido.' }
    showError('El logo debe ser una imagen (PNG, JPG o SVG).')
    return
  }
  const lector = new FileReader()
  lector.onload = () => {
    if (typeof lector.result === 'string') {
      form.logoUrl = lector.result
      mensaje.value = null
    }
  }
  lector.onerror = () => {
    mensaje.value = { tipo: 'error', texto: 'No se pudo leer el archivo del logo.' }
    showError('No se pudo leer el archivo del logo.')
  }
  lector.readAsDataURL(archivo)
}

function fallarValidacion(texto: string): false {
  mensaje.value = { tipo: 'error', texto }
  showError(texto)
  return false
}

function colorValido(color: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(String(color ?? '').trim())
}

function correoValido(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
}

function validarFormulario(): boolean {
  if (!form.nombre.trim()) {
    return fallarValidacion('El nombre de la cooperativa es obligatorio.')
  }
  const ruc = form.ruc.replace(/\D/g, '')
  if (ruc && !/^\d{13}$/.test(ruc)) {
    return fallarValidacion('El RUC debe tener 13 dígitos.')
  }
  if (form.email.trim() && !correoValido(form.email)) {
    return fallarValidacion('Ingresa un correo institucional válido.')
  }
  if (form.soporteEmail.trim() && !correoValido(form.soporteEmail)) {
    return fallarValidacion('Ingresa un correo de soporte válido.')
  }
  if (!colorValido(form.colorPrimario) || !colorValido(form.colorSecundario)) {
    return fallarValidacion('Selecciona colores hexadecimales válidos para la cooperativa.')
  }
  return true
}

async function guardar(): Promise<void> {
  mensaje.value = null
  if (!coop.value) {
    fallarValidacion('No se encontró la cooperativa activa.')
    return
  }
  if (!validarFormulario()) return

  guardando.value = true
  try {
    // En sesión de cooperativa manda siempre su Id real (puede no estar todavía
    // en el catálogo local mientras termina la sincronización remota).
    const idObjetivo = esSuper.value ? coop.value.id : (cooperativaId.value ?? coop.value.id)
    const identidad = {
      nombre: form.nombre.trim(),
      ruc: form.ruc.replace(/\D/g, ''),
      telefono: form.telefono.trim(),
      direccion: form.direccion.trim(),
      email: form.email.trim(),
      logoUrl: form.logoUrl.trim(),
      colorPrimario: form.colorPrimario,
      colorSecundario: form.colorSecundario,
    }

    // Supabase es la fuente de verdad: si el usuario entra en otro navegador
    // debe ver los mismos colores. El cambio local se aplica de todos modos para
    // que la vista se repinte al instante aunque la red falle.
    const remoto = useOperacionRemota()
    const guardadoRemoto = await remoto.actualizarIdentidadCooperativaRemoto(idObjetivo, identidad)

    operacion.actualizarCooperativa(idObjetivo, identidad)
    themeStore.activarCooperativa(idObjetivo)
    themeStore.guardarDatosContacto(idObjetivo, {
      redes: {
        facebook: form.facebook.trim(),
        instagram: form.instagram.trim(),
        x: form.x.trim(),
        web: form.web.trim(),
      },
      soporte: {
        email: form.soporteEmail.trim(),
        telefono: form.soporteTelefono.trim(),
      },
    })
    themeStore.aplicarTema()

    if (guardadoRemoto) {
      mensaje.value = { tipo: 'exito', texto: 'Perfil e identidad visual actualizados correctamente.' }
      showSuccess('Perfil de la cooperativa actualizado.')
    } else {
      mensaje.value = {
        tipo: 'error',
        texto: `Los colores se aplicaron en esta sesión, pero Supabase no pudo guardarlos: ${remoto.error.value}`,
      }
      showError(mensaje.value.texto)
    }
  } catch (err: unknown) {
    const texto = err instanceof Error ? err.message : 'No se pudo actualizar el perfil.'
    mensaje.value = { tipo: 'error', texto }
    showError(texto)
  } finally {
    guardando.value = false
  }
}

function restablecer(): void {
  cargarFormulario()
  mensaje.value = null
  showSuccess('Cambios descartados. Se restauró el perfil guardado.')
}
</script>
