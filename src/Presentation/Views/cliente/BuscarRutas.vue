<template>
  <div class="space-y-4 max-w-7xl mx-auto font-sans">
    <!-- Encabezado compacto: la búsqueda pública comparte estilo con el index -->
    <section v-if="!ocultarCabecera" class="relative overflow-hidden rounded-3xl p-4 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl ring-1 ring-white/30">
            🔎
          </div>
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Búsqueda pública · sin registro
            </p>
            <h1 class="mt-0.5 text-lg font-black tracking-tight sm:text-xl">Encuentra tu próximo viaje</h1>
            <p class="mt-1 max-w-2xl text-[11px] leading-relaxed" :class="vista.descripcion">
              Solo salidas con la cantidad exacta de asientos libres en un mismo bus. Inicia sesión únicamente al confirmar.
            </p>
          </div>
        </div>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <span class="rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold ring-1 ring-white/20" :class="vista.descripcion">
            {{ cooperativaNombre }}
          </span>
          <router-link
            v-if="!authStore.isAuthenticated"
            :to="{ path: '/login', query: consultaLogin() }"
            class="rounded-xl px-3.5 py-2 text-[11px] font-black shadow-sm transition"
            :class="vista.botonSuave"
            @click="guardarBorradorCompra"
          >
            Iniciar sesión
          </router-link>
          <span v-else class="rounded-xl bg-white/15 px-3 py-2 text-[11px] font-bold text-white">
            👤 {{ authStore.user?.nombres || authStore.user?.nombre || 'Mi cuenta' }}
          </span>
        </div>
      </div>
    </section>
    <!-- Buscador compacto, idéntico en espíritu al de la portada -->
    <form
      class="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
      @submit.prevent="buscar"
    >
      <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-[10px] font-black uppercase tracking-[0.18em]" :class="vista.acentoTexto">Planifica tu viaje</p>
          <h2 class="text-sm font-black tracking-tight text-slate-900 sm:text-base">¿A dónde vamos?</h2>
        </div>
        <span class="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">
          Sin registro para buscar
        </span>
      </div>

      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.9fr_0.7fr_auto] lg:items-end">
        <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Origen</span>
          <span class="relative mt-0.5 block">
            <select v-model="filtroOrigen" required class="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-bold text-slate-900 outline-none" :class="vista.foco">
              <option value="" disabled>Seleccione el origen</option>
              <optgroup v-for="grupo in gruposCiudades" :key="grupo.nombre" :label="grupo.nombre">
                <option v-for="ciudad in grupo.cantones" :key="ciudad" :value="ciudad">{{ ciudad }}</option>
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
            <select v-model="filtroDestino" required class="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-bold text-slate-900 outline-none" :class="vista.foco">
              <option value="" disabled>Seleccione el destino</option>
              <optgroup v-for="grupo in gruposCiudades" :key="grupo.nombre" :label="grupo.nombre">
                <option v-for="ciudad in grupo.cantones" :key="ciudad" :value="ciudad">{{ ciudad }}</option>
              </optgroup>
            </select>
            <svg class="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </span>
        </label>

        <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Fecha de viaje</span>
          <input v-model="filtroFecha" type="date" :min="hoy" required class="mt-0.5 w-full bg-transparent text-sm font-bold text-slate-900 outline-none" :class="vista.foco" />
        </label>

        <label class="block rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 transition focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-100">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Pasajeros</span>
          <input v-model.number="cantidadPasajeros" type="number" min="1" max="10" required inputmode="numeric" class="mt-0.5 w-full bg-transparent text-sm font-bold text-slate-900 outline-none" :class="vista.foco" />
        </label>

        <div class="flex items-center gap-2">
          <ButtonBase type="submit" :loading="cargando" :disabled="cargando" class="h-[48px] lg:px-6" :class="vista.boton">
            <span aria-hidden="true">🔎</span>
            Buscar pasajes
          </ButtonBase>
          <ButtonBase type="button" variant="outline" :disabled="cargando" class="h-[48px]" :class="vista.botonSuave" @click="limpiarFiltros">
            Limpiar
          </ButtonBase>
        </div>
      </div>

      <p v-if="errorBusqueda" class="mt-2.5 text-xs font-bold text-rose-600" role="alert">{{ errorBusqueda }}</p>
    </form>

    <!-- Filtros opcionales: no son obligatorios y funcionan sin iniciar sesión. -->
    <section
      v-if="busquedaIniciada && !cargando && !rutaSeleccionada && rutasDisponibles.length"
      class="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
      aria-label="Filtros opcionales de búsqueda"
    >
      <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-[10px] font-black uppercase tracking-[0.18em]" :class="vista.acentoTexto">Filtros opcionales</p>
          <span
            v-if="hayFiltrosOpcionales"
            class="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700 ring-1 ring-amber-200"
          >
            🏷️ Filtros activos
            <span class="font-bold normal-case tracking-normal">{{ filtrosActivosTexto }}</span>
          </span>
        </div>
        <button
          v-if="hayFiltrosOpcionales"
          type="button"
          class="rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
          @click="limpiarFiltrosOpcionales"
        >
          Limpiar filtros
        </button>
      </div>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Cooperativa</span>
          <select v-model="filtroCooperativa" class="mt-0.5 w-full cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none" :class="vista.foco">
            <option value="">Todas</option>
            <option v-for="nombre in cooperativasDisponibles" :key="nombre" :value="nombre">{{ nombre }}</option>
          </select>
        </label>
        <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Tipo de asiento</span>
          <select v-model="filtroTipoAsiento" class="mt-0.5 w-full cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none" :class="vista.foco">
            <option value="">Todos</option>
            <option v-for="nombre in tiposAsientoDisponibles" :key="nombre" :value="nombre">{{ nombre }}</option>
          </select>
        </label>
        <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Marca chasis</span>
          <select v-model="filtroMarcaChasis" class="mt-0.5 w-full cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none" :class="vista.foco">
            <option value="">Todas</option>
            <option v-for="nombre in marcasChasisDisponibles" :key="nombre" :value="nombre">{{ nombre }}</option>
          </select>
        </label>
        <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Marca carrocería</span>
          <select v-model="filtroMarcaCarroceria" class="mt-0.5 w-full cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none" :class="vista.foco">
            <option value="">Todas</option>
            <option v-for="nombre in marcasCarroceriaDisponibles" :key="nombre" :value="nombre">{{ nombre }}</option>
          </select>
        </label>
        <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Tipo de viaje</span>
          <select v-model="filtroTipoViaje" class="mt-0.5 w-full cursor-pointer bg-transparent text-xs font-bold text-slate-800 outline-none" :class="vista.foco">
            <option value="">Todos</option>
            <option value="Directo">Directo</option>
            <option value="Con paradas">Con paradas</option>
          </select>
        </label>
      </div>
    </section>

    <template v-if="!rutaSeleccionada">
      <div
        v-if="cargando"
        class="rounded-2xl bg-white border border-slate-200 p-10 text-center shadow-sm space-y-3"
        aria-busy="true"
      >
        <div class="animate-spin h-8 w-8 mx-auto" :class="vista.acentoTexto">
          <svg class="w-full h-full" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <p class="text-xs font-bold text-slate-500 uppercase tracking-wider">Buscando salidas disponibles…</p>
      </div>

      <div
        v-else-if="!busquedaIniciada"
        class="rounded-2xl bg-white border border-slate-200 p-10 text-center shadow-sm space-y-3"
      >
        <div class="text-4xl text-slate-300" aria-hidden="true">🧭</div>
        <h3 class="text-base font-black text-slate-800">Completa los cuatro campos para buscar</h3>
        <p class="text-xs text-slate-500 max-w-sm mx-auto">
          Origen, destino, fecha de viaje y cantidad de pasajeros son obligatorios. No necesitas una cuenta para consultar.
        </p>
      </div>

      <div
        v-else-if="!rutasFiltradas.length"
        class="rounded-2xl bg-white border border-slate-200 p-10 text-center shadow-sm space-y-3"
      >
        <div class="text-4xl text-slate-300">{{ hojaEnBorrador ? '🗓️' : '🗺️' }}</div>
        <h3 class="text-base font-black text-slate-800">
          {{ hojaEnBorrador ? 'La hoja de ruta aún está en borrador' : 'No hay salidas para esos datos' }}
        </h3>
        <p class="text-xs text-slate-500 max-w-sm mx-auto">
          {{
            hojaEnBorrador
              ? 'La venta se habilita cuando la cooperativa guarda o publica la hoja de esa fecha.'
              : 'Solo mostramos buses con la cantidad exacta de asientos libres y con hoja de ruta publicada.'
          }}
        </p>
      </div>

      <div v-else class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 px-1">
          <p class="text-xs font-bold text-slate-600">
            {{ rutasFiltradas.length }} {{ rutasFiltradas.length === 1 ? 'salida disponible' : 'salidas disponibles' }}
            <span class="font-normal text-slate-400">· {{ cantidadNormalizada }} {{ cantidadNormalizada === 1 ? 'pasajero' : 'pasajeros' }}</span>
          </p>
          <span class="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">
            Hojas guardadas o publicadas
          </span>
        </div>

        <article
          v-for="ruta in rutasFiltradas"
          :key="ruta.ruta.id"
          class="rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md"
          :class="vista.borde"
        >
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex items-start gap-3">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl" :class="vista.fondo" aria-hidden="true">🚌</div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-lg font-black leading-none text-slate-900">{{ formatearHora(ruta.horaSalida) }}</span>
                  <span class="h-px w-7 bg-slate-300" aria-hidden="true"></span>
                  <span class="text-lg font-black leading-none text-slate-900">{{ horaLlegadaTexto(ruta) }}</span>
                </div>
                <p class="mt-1.5 truncate text-sm font-black text-slate-900">{{ ruta.origen }} → {{ ruta.destino }}</p>
                <p class="mt-0.5 truncate text-[11px] font-semibold text-slate-500">
                  {{ formatearFechaRuta(ruta.fecha) }} · {{ cooperativaDe(ruta)?.nombre || 'Sin cooperativa asignada' }}
                </p>
              </div>
            </div>

            <div class="shrink-0 text-left sm:text-right">
              <p class="text-[10px] font-black uppercase tracking-wider text-slate-400">Tarifa referencial</p>
              <p class="text-xl font-black leading-tight text-slate-900">desde ${{ formatearPrecio(tarifaReferencia(ruta)) }}</p>
              <p class="mt-0.5 text-[11px] font-semibold text-slate-600">{{ detalleTarifas(ruta) }}</p>
              <p class="mt-0.5 text-[11px] font-bold text-emerald-700">{{ asientosLibres(ruta) }} asientos libres (exactos)</p>
            </div>
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                v-if="esFrecuenciaDestacada(ruta)"
                class="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700 ring-1 ring-amber-200"
              >
                ⭐ Destacada
              </span>
              <span class="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                {{ ruta.esDirecta ? 'Directo' : 'Con paradas' }}
              </span>
              <span class="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                Bus {{ ruta.bus?.numero || '—' }}
              </span>
              <span class="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                {{ (ruta.bus?.pisos && ruta.bus.pisos > 1) || (ruta.totalAsientos && ruta.totalAsientos > 30) ? '2 pisos' : '1 piso' }}
              </span>
              <span class="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider" :class="claseEstadoRuta(ruta.estado)">
                {{ ruta.estado }}
              </span>
            </div>
            <div class="flex items-center gap-2">
              <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="verDetalle(ruta)">
                <span aria-hidden="true">👁️</span>
                Ver más
              </ButtonBase>
              <ButtonBase size="sm" :class="vista.boton" @click="seleccionarRuta(ruta)">
                <span aria-hidden="true">🎟️</span>
                Seleccionar
              </ButtonBase>
            </div>
          </div>
        </article>
      </div>
    </template>

    <template v-else>
      <CardBase padding="sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-start gap-3">
            <ButtonBase variant="outline" size="sm" :class="vista.botonSuave" @click="volverAlListado">
              <span aria-hidden="true">←</span>
              Volver
            </ButtonBase>
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {{ rutaSeleccionada.frecuencia?.identificadorFrecuencia || `Ruta #${rutaSeleccionada.ruta.id}` }}
              </p>
              <h2 class="text-lg font-black leading-tight text-slate-900">
                {{ rutaSeleccionada.origen }} → {{ rutaSeleccionada.destino }}
              </h2>
              <p class="text-xs font-semibold text-slate-500">
                {{ formatearFechaRuta(rutaSeleccionada.fecha) }} ·
                {{ formatearHora(rutaSeleccionada.horaSalida) }} → {{ horaLlegadaTexto(rutaSeleccionada) }} ·
                Bus {{ rutaSeleccionada.bus?.numero || 'No asignado' }}
                <span class="ml-1.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold" :class="vista.chip">
                  🚌 {{ (rutaSeleccionada.bus?.pisos && rutaSeleccionada.bus.pisos > 1) || (rutaSeleccionada.totalAsientos && rutaSeleccionada.totalAsientos > 30) ? 'Bus de 2 Pisos (VIP y Estándar)' : 'Bus de 1 Piso' }}
                </span>
              </p>
            </div>
          </div>

          <span
            class="rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider"
            :class="claseEstadoRuta(rutaSeleccionada.estado)"
          >
            {{ rutaSeleccionada.estado }}
          </span>
        </div>
      </CardBase>

      <!-- Venta por tramos: puntos existentes en la frecuencia (origen, paradas con venta y destino). -->
      <CardBase
        title="Subir en / Bajar en"
        subtitle="El precio del tramo es proporcional a la posición de las paradas sobre la tarifa base"
      >
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Subir en</span>
            <select v-model="subirEn" class="mt-0.5 w-full cursor-pointer bg-transparent text-sm font-bold text-slate-800 outline-none" :class="vista.foco">
              <option v-for="punto in puntosTramo(rutaSeleccionada)" :key="`subir-${punto.ciudad}`" :value="punto.ciudad">
                {{ punto.ciudad }}
              </option>
            </select>
          </label>
          <label class="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span class="block text-[10px] font-black uppercase tracking-wider text-slate-500">Bajar en</span>
            <select v-model="bajarEn" class="mt-0.5 w-full cursor-pointer bg-transparent text-sm font-bold text-slate-800 outline-none" :class="vista.foco">
              <option v-for="punto in puntosTramo(rutaSeleccionada)" :key="`bajar-${punto.ciudad}`" :value="punto.ciudad">
                {{ punto.ciudad }}
              </option>
            </select>
          </label>
        </div>
        <p v-if="tramoInvalido" class="mt-2 text-xs font-bold text-rose-600" role="alert">
          El punto de subida debe ir antes que el de bajada. Se aplica la tarifa completa.
        </p>
        <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2" :class="[vista.borde, vista.fondo]">
          <span class="text-[11px] font-semibold text-slate-600">
            Tarifa del tramo · {{ subirEn || 'Origen' }} → {{ bajarEn || 'Destino' }}
          </span>
          <span class="text-base font-black" :class="vista.acentoTexto">${{ formatearPrecio(precioTramo(rutaSeleccionada)) }}</span>
        </div>
        <p v-if="!puntosTramo(rutaSeleccionada).some((punto) => punto.esParada)" class="mt-2 text-[11px] text-slate-500">
          Cálculo por tramos pendiente: la frecuencia no registra paradas intermedias con venta, por ahora se cobra la tarifa completa.
        </p>
        <p v-else class="mt-2 text-[11px] text-slate-500">
          Los costos por parada aún no están disponibles en la API; se usa la posición de las paradas sobre la tarifa base.
        </p>
      </CardBase>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
        <div class="space-y-6">
          <CardBase title="Mapa de asientos" subtitle="Los asientos ocupados ya tienen un boleto emitido o pendiente">
            <div
              v-if="errorMapa"
              class="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <span aria-hidden="true">⚠️</span>
              <span>{{ errorMapa }}</span>
            </div>

            <SelectorAsientos
              :asientos="asientosMapa"
              :ocupados="asientosOcupados"
              :seleccionados="asientosSeleccionados"
              :precios-por-tipo="preciosPorTipo"
              :loading="cargandoMapa"
              @toggle="alternarAsiento"
            />
          </CardBase>

          <CardBase
            v-if="cantidadSeleccionada"
            title="Datos de los pasajeros"
            subtitle="Un pasajero distinto por cada asiento seleccionado"
          >
            <div
              v-if="hayCedulasDuplicadas"
              class="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800"
            >
              <span aria-hidden="true">⚠️</span>
              <span>
                La cédula {{ cedulasDuplicadas.join(', ') }} está repetida. Cada asiento debe tener un pasajero diferente.
              </span>
            </div>

            <FormularioPasajeros
              :pasajeros="pasajerosCalculados"
              @actualizar="manejarActualizar"
            />

            <div class="mt-4 space-y-2 rounded-xl border p-3" :class="[vista.borde, vista.fondo]">
              <p class="text-[10px] font-black uppercase tracking-wider" :class="vista.acentoTexto">
                Datos de la cuenta
              </p>
              <label
                v-for="pasajero in pasajerosCalculados"
                :key="`cuenta-${pasajero.asientoId}`"
                class="flex items-start gap-2.5 rounded-lg bg-white/80 px-3 py-2 text-xs"
              >
                <input
                  type="checkbox"
                  class="mt-0.5 h-4 w-4 rounded border-slate-300"
                  :class="[vista.acentoTexto, vista.foco]"
                  :checked="usarCuenta[pasajero.asientoId] === true"
                  :disabled="!datosCuentaDisponibles"
                  @change="aplicarDatosCuenta(pasajero.asientoId, ($event.target as HTMLInputElement).checked)"
                />
                <span>
                  <span class="block font-bold text-slate-700">
                    Usar mis datos de cuenta para el asiento #{{ pasajero.asientoNumero }}
                  </span>
                  <span class="mt-0.5 block text-[11px] text-slate-500">
                    {{ datosCuentaDisponibles
                      ? 'Completa nombres, apellidos y cédula con los datos de tu perfil.'
                      : 'Inicia sesión para reutilizar los datos de tu cuenta.' }}
                  </span>
                </span>
              </label>
              <p class="text-[11px] text-slate-500">
                También puedes buscar a un pasajero por su cédula: al escribir los 10 dígitos se
                autocompletan sus datos si ya viajó con la cooperativa.
              </p>
            </div>
          </CardBase>
        </div>

        <div id="resumen-pago-compra" class="space-y-6">
          <CardBase title="Resumen y pago" class="xl:sticky xl:top-24">
            <div class="space-y-4">
              <div class="rounded-xl bg-slate-50 p-3.5 text-xs">
                <div class="flex items-center justify-between gap-3">
                  <span class="font-semibold text-slate-500">Asientos seleccionados</span>
                  <span class="font-black text-slate-900">{{ cantidadSeleccionada }}</span>
                </div>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <span
                    v-for="pasajero in pasajerosCalculados"
                    :key="pasajero.asientoId"
                    class="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200"
                  >
                    #{{ pasajero.asientoNumero }}
                    <span class="font-normal text-slate-400">{{ pasajero.tipoPasajero }}</span>
                  </span>
                  <span v-if="!cantidadSeleccionada" class="text-[11px] text-slate-400">
                    Selecciona uno o más asientos en el mapa.
                  </span>
                </div>
              </div>

              <div class="space-y-2 text-sm">
                <div class="flex items-center justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span class="font-semibold text-slate-700">${{ formatearPrecio(totalBase) }}</span>
                </div>
                <div v-if="ahorro > 0" class="flex items-center justify-between text-emerald-700">
                  <span>Descuentos</span>
                  <span class="font-semibold">-${{ formatearPrecio(ahorro) }}</span>
                </div>
                <div class="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span class="font-bold text-slate-900">Total</span>
                  <span class="text-lg font-black text-slate-900">${{ formatearPrecio(totalConDescuentos) }}</span>
                </div>
              </div>

              <div>
                <p class="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Método de pago
                </p>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="metodo in metodosPago"
                    :key="metodo"
                    type="button"
                    class="rounded-xl border px-3 py-2.5 text-xs font-bold transition"
                    :class="
                      metodoPago === metodo
                        ? [vista.chip, 'ring-1']
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    "
                    @click="metodoPago = metodo"
                  >
                    <span aria-hidden="true">{{ metodo === 'Transferencia' ? '🏦' : '💳' }}</span>
                    {{ metodo }}
                  </button>
                </div>
              </div>

              <div v-if="metodoPago === 'Transferencia'" class="space-y-3">
                <div class="rounded-xl border border-slate-300 bg-white p-3">
                  <span class="block text-xs font-bold text-slate-700">Comprobante de transferencia</span>
                  <span class="mt-1 block text-[11px] text-slate-500">
                    PNG, JPG, WEBP o PDF de hasta 5 MB. Los boletos quedarán en
                    «Proceso de validación» hasta que un oficinista apruebe el pago.
                  </span>
                  <input
                    id="comprobante-transferencia"
                    ref="archivoInput"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    class="hidden"
                    @change="onArchivoChange"
                  />
                  <label
                    for="comprobante-transferencia"
                    class="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold"
                    :class="vista.boton"
                  >
                    <span aria-hidden="true">📎</span>
                    Adjuntar comprobante
                  </label>
                </div>

                <div
                  v-if="comprobante"
                  class="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
                >
                  <span class="truncate">{{ comprobante.name }}</span>
                  <button type="button" class="font-bold text-emerald-800 hover:underline" @click="limpiarComprobante">
                    Quitar
                  </button>
                </div>
              </div>

              <StripePaymentForm
                v-else
                ref="stripeForm"
                :amount="totalConDescuentos"
                :disabled="enviando"
                :show-submit-button="false"
                @error="errorStripe = $event"
              />

              <ButtonBase
                full-width
                size="lg"
                :loading="enviando"
                :disabled="!puedeConfirmar"
                :class="vista.boton"
                @click="confirmar"
              >
                <span v-if="metodoPago === 'Tarjeta'" aria-hidden="true">💳</span>
                <span v-else aria-hidden="true">🎟️</span>
                {{ metodoPago === 'Tarjeta' ? `Pagar $${formatearPrecio(totalConDescuentos)}` : 'Registrar compra' }}
              </ButtonBase>

              <p class="text-[11px] leading-relaxed text-slate-400">
                La disponibilidad de los asientos se verifica nuevamente al confirmar la compra.
              </p>
            </div>
          </CardBase>
        </div>
      </div>
    </template>

    <!-- Detalle ampliado de la ruta y del bus -->
    <ModalBase v-model="mostrarDetalle" title="Detalle del viaje y del bus" max-width="2xl">
      <div v-if="rutaDetalle" class="space-y-4">
        <div class="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <div class="flex h-44 items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300">
            <img
              v-if="rutaDetalle.bus?.fotoUrl"
              :src="rutaDetalle.bus.fotoUrl"
              alt="Foto del bus"
              class="h-full w-full object-cover"
            />
            <span v-else class="text-5xl opacity-60" aria-hidden="true">🚌</span>
          </div>
          <div class="p-4">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-base font-black text-slate-900">
                  {{ rutaDetalle.origen }} → {{ rutaDetalle.destino }}
                </h3>
                <p class="text-xs font-semibold text-slate-500">
                  {{ formatearFechaRuta(rutaDetalle.fecha) }} · {{ formatearHora(rutaDetalle.horaSalida) }}
                </p>
              </div>
              <span class="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider" :class="claseEstadoRuta(rutaDetalle.estado)">
                {{ rutaDetalle.estado }}
              </span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cooperativa</p>
            <p class="mt-0.5 font-bold text-slate-800">{{ cooperativaDe(rutaDetalle)?.nombre || 'Sin cooperativa asignada' }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bus</p>
            <p class="mt-0.5 font-bold text-slate-800">{{ rutaDetalle.bus?.numero || 'No asignado' }} · {{ rutaDetalle.bus?.placa || 'Sin placa' }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Marca chasis</p>
            <p class="mt-0.5 font-bold text-slate-800">{{ rutaDetalle.bus?.marcaChasis || 'No registrada' }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Carrocería</p>
            <p class="mt-0.5 font-bold text-slate-800">{{ rutaDetalle.bus?.marcaCarroceria || 'No registrada' }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Año</p>
            <p class="mt-0.5 font-bold text-slate-800">{{ rutaDetalle.bus?.anio || 'No registrado' }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Asientos libres</p>
            <p class="mt-0.5 font-bold text-slate-800">{{ asientosLibres(rutaDetalle) }} de {{ rutaDetalle.totalAsientos || 0 }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 px-3 py-2">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Salida / llegada</p>
            <p class="mt-0.5 font-bold text-slate-800">
              {{ formatearHora(rutaDetalle.horaSalida) }} → {{ horaLlegadaTexto(rutaDetalle) }}
            </p>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <p class="text-[10px] font-black uppercase tracking-wider text-slate-400">Paradas de la frecuencia</p>
          <ol v-if="paradasOrdenadas(rutaDetalle).length" class="mt-2 space-y-1 text-xs font-semibold text-slate-700">
            <li v-for="parada in paradasOrdenadas(rutaDetalle)" :key="`${parada.orden}-${parada.ciudad}`">
              {{ parada.orden }}. {{ parada.ciudad }} · +{{ parada.minutosDesdeOrigen }} min
              <span v-if="parada.permiteVenta === false" class="text-slate-400">(sin venta)</span>
            </li>
          </ol>
          <p v-else class="mt-1 text-xs text-slate-500">
            Esta frecuencia es directa o no tiene paradas registradas. El cálculo por tramos queda pendiente hasta que se registren paradas.
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3" :class="[vista.borde, vista.fondo]">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider" :class="vista.acentoTexto">Tarifa base por pasajero</p>
            <p class="text-lg font-black" :class="vista.acentoTexto">${{ formatearPrecio(tarifaReferencia(rutaDetalle)) }}</p>
          </div>
          <div class="text-right text-[11px] font-semibold text-slate-700">
            <p>{{ rutaDetalle.esDirecta ? 'Servicio directo' : 'Servicio con paradas intermedias' }}</p>
            <p :class="vista.acentoTexto">{{ rutaDetalle.estructura === 'DosPisos' ? 'Bus de 2 pisos' : 'Bus de 1 piso' }}</p>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <ButtonBase variant="outline" :class="vista.botonSuave" @click="mostrarDetalle = false">Cerrar</ButtonBase>
          <ButtonBase :disabled="!rutaDetalle.bus" :class="vista.boton" @click="seleccionarDesdeDetalle">
            <span aria-hidden="true">🎟️</span>
            Seleccionar esta ruta
          </ButtonBase>
        </div>
      </div>
    </ModalBase>

    <ComprobanteBoletoModal
      v-model="mostrarComprobante"
      :boletos="comprobanteBoletos"
      :contexto="comprobanteContexto"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CardBase from '../../Components/CardBase.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import ModalBase from '../../Components/ModalBase.vue'
import SelectorAsientos from '../../Components/SelectorAsientos.vue'
import FormularioPasajeros from '../../Components/FormularioPasajeros.vue'
import StripePaymentForm from '../../Components/StripePaymentForm.vue'
import ComprobanteBoletoModal from '../../Components/ComprobanteBoletoModal.vue'
import { useAuthStore } from '../../Store/authStore'
import { useNotificacionesStore } from '../../Store/notificacionesStore'
import { useOperacionStore } from '../../Store/operacionStore'
import { useOperacionRemota } from '../../Composables/useOperacionRemota'
import { useMarca } from '../../Composables/useMarca'
import { useRutas } from '../../Composables/useRutas'
import { useSeleccionCompra } from '../../Composables/useSeleccionCompra'
import { useCompraOnline } from '../../Composables/useCompraOnline'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'
import { usePublicidades } from '../../Composables/usePublicidades'
import { consultaLoginDesdeBusqueda } from '../../Utils/destinoInicio'
import {
  asientosLibresPorRuta,
  construirRutasDisponibles,
  formatearFechaRuta,
  formatearHora,
  formatearHoraLlegada,
  frecuenciaOperativaDeRuta,
  tieneAsientosSuficientes,
  type RutaDisponible,
} from '../../Utils/rutasDisponibles'
import {
  MENSAJE_SUPABASE_NO_CONFIGURADO,
  obtenerMensajeError,
  supabaseConfigurado,
} from '../../Utils/configuracion'
import type { Boleto } from '../../../Domain/Entities/Boleto'
import { PROVINCIAS_ECUADOR } from '../../../Domain/Data/ecuador'
import { EstadoBoleto } from '../../../Domain/Constants/EstadosSistema'
import { ObtenerAsientosLibresPorRuta } from '../../../Application/UseCases/ObtenerAsientosLibresPorRuta'

withDefaults(
  defineProps<{
    ocultarCabecera?: boolean
  }>(),
  { ocultarCabecera: false },
)

type MetodoPagoOnline = 'Transferencia' | 'Tarjeta'

interface PuntoTramo {
  ciudad: string
  orden: number
  minutos: number
  permiteVenta: boolean
  esParada: boolean
}

interface ContextoComprobanteVista {
  origen: string
  destino: string
  fecha: string
  horaSalida: string
  metodoPago: string
  estado: string
  total: number
  ventaId?: number
  mensaje: string
}

const vista = useVistaTema()
const { destacadasPortada, listarDestacadasPortada } = usePublicidades()
const authStore = useAuthStore()
const notificaciones = useNotificacionesStore()
const operacion = useOperacionStore()
const { sincronizarHojasRutaPublicas } = useOperacionRemota()
const marca = useMarca()
const route = useRoute()
const router = useRouter()
const { showError, showSuccess } = useFeedback()
const {
  rutas,
  buses,
  frecuencias,
  cargarRutas,
  cargarBuses,
  cargarFrecuencias,
} = useRutas()
const {
  asientosMapa,
  asientosOcupados,
  asientosSeleccionados,
  preciosPorTipo,
  tarifaBase,
  loading: cargandoMapa,
  error: errorMapa,
  cantidadSeleccionada,
  totalBase,
  totalConDescuentos,
  ahorro,
  pasajerosCalculados,
  pasajerosValidos,
  cedulasDuplicadas,
  hayCedulasDuplicadas,
  maxSeleccion,
  cargarMapa,
  alternarAsiento,
  actualizarDatos,
  limpiarSeleccion,
  pasajerosParaConfirmar,
} = useSeleccionCompra()
const { comprar: procesarCompraOnline, loading: enviando } = useCompraOnline()
const obtenerAsientosLibres = new ObtenerAsientosLibresPorRuta()

const hoy = new Date().toISOString().slice(0, 10)
const filtroOrigen = ref('')
const filtroDestino = ref('')
const filtroFecha = ref('')
const cantidadPasajeros = ref<number | string>(1)
// Filtros opcionales (PDF): se combinan con origen/destino/fecha/pasajeros.
const filtroCooperativa = ref('')
const filtroTipoAsiento = ref('')
const filtroMarcaChasis = ref('')
const filtroMarcaCarroceria = ref('')
const filtroTipoViaje = ref<'' | 'Directo' | 'Con paradas'>('')
// Tramo elegido para la venta por paradas.
const subirEn = ref('')
const bajarEn = ref('')
const cargando = ref(false)
const errorBusqueda = ref('')
const busquedaIniciada = ref(false)
const ocupadosPorRuta = ref<Record<number, number>>({})
const rutaSeleccionada = ref<RutaDisponible | null>(null)
const rutaDetalle = ref<RutaDisponible | null>(null)
const mostrarDetalle = ref(false)
const usarCuenta = ref<Record<number, boolean>>({})
const metodoPago = ref<MetodoPagoOnline>('Transferencia')
const comprobante = ref<File | null>(null)
const archivoInput = ref<HTMLInputElement | null>(null)
const stripeForm = ref<{ pagar: (monto?: number) => Promise<string>; reiniciar: () => void } | null>(null)
const errorStripe = ref<string | null>(null)
const mostrarComprobante = ref(false)
const comprobanteBoletos = ref<Boleto[]>([])
const comprobanteContexto = ref<ContextoComprobanteVista | null>(null)

const metodosPago: MetodoPagoOnline[] = ['Transferencia', 'Tarjeta']

const cantidadNormalizada = computed(() => Math.max(1, Math.min(10, Number(cantidadPasajeros.value) || 1)))

const cooperativaNombre = computed(() => marca.nombre)

const destacadasKeys = computed(() => {
  return new Set(
    destacadasPortada.value.map((item) => `${item.cooperativaId}:${item.frecuenciaId}`),
  )
})

function esFrecuenciaDestacada(item: RutaDisponible): boolean {
  const frecuenciaId = Number(item.frecuencia?.id ?? 0)
  const cooperativaId = Number(item.bus?.cooperativaId ?? 0)
  if (!frecuenciaId || !cooperativaId) return false
  return destacadasKeys.value.has(`${cooperativaId}:${frecuenciaId}`)
}

const cooperativasDisponibles = computed(() => {
  const nombres = new Set<string>()
  rutasDisponibles.value.forEach((item) => {
    const nombre = cooperativaDe(item)?.nombre?.trim()
    if (nombre) nombres.add(nombre)
  })
  operacion.cooperativas.forEach((cooperativa) => {
    const usada = rutasDisponibles.value.some(
      (item) => item.bus?.cooperativaId === cooperativa.id,
    )
    if (usada && cooperativa.nombre?.trim()) nombres.add(cooperativa.nombre.trim())
  })
  return [...nombres].sort((a, b) => a.localeCompare(b))
})

const tiposAsientoDisponibles = computed(() => {
  const nombres = new Set<string>(Object.keys(preciosPorTipo.value ?? {}))
  operacion.tiposAsiento.forEach((tipo) => {
    if (tipo.estado !== false) nombres.add(tipo.nombre)
  })
  return [...nombres].sort((a, b) => a.localeCompare(b))
})

const marcasChasisDisponibles = computed(() =>
  valoresUnicos(rutasDisponibles.value.map((item) => item.bus?.marcaChasis)),
)

const marcasCarroceriaDisponibles = computed(() =>
  valoresUnicos(rutasDisponibles.value.map((item) => item.bus?.marcaCarroceria)),
)

const hayFiltrosOpcionales = computed(
  () =>
    Boolean(
      filtroCooperativa.value ||
        filtroTipoAsiento.value ||
        filtroMarcaChasis.value ||
        filtroMarcaCarroceria.value ||
        filtroTipoViaje.value,
    ),
)

const filtrosActivosTexto = computed(() => {
  const activos: string[] = []
  if (filtroCooperativa.value) activos.push(filtroCooperativa.value)
  if (filtroTipoAsiento.value) activos.push(filtroTipoAsiento.value)
  if (filtroMarcaChasis.value) activos.push(filtroMarcaChasis.value)
  if (filtroMarcaCarroceria.value) activos.push(filtroMarcaCarroceria.value)
  if (filtroTipoViaje.value) activos.push(filtroTipoViaje.value)
  return activos.join(' · ')
})

const tramoInvalido = computed(() => {
  const item = rutaSeleccionada.value
  if (!item || !subirEn.value || !bajarEn.value) return false
  const puntos = puntosTramo(item)
  const indiceSubida = puntos.findIndex((punto) => punto.ciudad === subirEn.value)
  const indiceBajada = puntos.findIndex((punto) => punto.ciudad === bajarEn.value)
  return indiceSubida === -1 || indiceBajada === -1 || indiceSubida >= indiceBajada
})

const datosCuentaDisponibles = computed(() => {
  const user = authStore.user
  if (!user) return false
  return Boolean(user.cedula || user.nombres || user.nombre)
})

const rutasDisponibles = computed(() =>
  construirRutasDisponibles(rutas.value, frecuencias.value, buses.value),
)

// Los mismos combos reales de provincias/cantones usados en la portada.
const gruposCiudades = computed(() =>
  PROVINCIAS_ECUADOR.map((provincia) => ({
    nombre: provincia.nombre,
    cantones: [...provincia.cantones].sort((a, b) => a.localeCompare(b)),
  })).sort((a, b) => a.nombre.localeCompare(b.nombre)),
)

function asientosLibres(item: RutaDisponible): number {
  return asientosLibresPorRuta(item, ocupadosPorRuta.value)
}

function horaLlegadaTexto(item: RutaDisponible): string {
  return formatearHoraLlegada(item)
}

const rutasFiltradas = computed(() =>
  rutasDisponibles.value.filter((item) => {
    if (!item.bus) return false
    if (!tieneAsientosSuficientes(item, cantidadNormalizada.value, ocupadosPorRuta.value)) {
      return false
    }

    const frecuenciaLocal = frecuenciaOperativaDeRuta(item, operacion.frecuencias)
    if (
      !operacion.ventaHabilitada(
        frecuenciaLocal?.grupoId ?? null,
        item.fecha,
        frecuenciaLocal?.id ?? null,
      )
    ) {
      return false
    }

    if (filtroFecha.value) {
      if (item.fecha !== filtroFecha.value) return false
    } else if (item.fecha < hoy) {
      return false
    }

    if (filtroOrigen.value.trim() && !coincideCiudad(item, filtroOrigen.value, 'origen')) {
      return false
    }
    if (filtroDestino.value.trim() && !coincideCiudad(item, filtroDestino.value, 'destino')) {
      return false
    }

    if (
      filtroCooperativa.value &&
      (cooperativaDe(item)?.nombre ?? '') !== filtroCooperativa.value
    ) {
      return false
    }
    if (
      filtroTipoAsiento.value &&
      !tiposAsientoDe(item).some(
        (nombre) => nombre.toLowerCase() === filtroTipoAsiento.value.trim().toLowerCase(),
      )
    ) {
      return false
    }
    if (
      filtroMarcaChasis.value &&
      (item.bus?.marcaChasis ?? '') !== filtroMarcaChasis.value
    ) {
      return false
    }
    if (
      filtroMarcaCarroceria.value &&
      (item.bus?.marcaCarroceria ?? '') !== filtroMarcaCarroceria.value
    ) {
      return false
    }
    if (filtroTipoViaje.value === 'Directo' && !item.esDirecta) return false
    if (
      filtroTipoViaje.value === 'Con paradas' &&
      (item.esDirecta || (item.paradas?.length ?? 0) === 0)
    ) {
      return false
    }

    return true
  }),
)

const hojaEnBorrador = computed(() => {
  if (!filtroFecha.value) return false
  const fecha = filtroFecha.value
  return operacion.hojas.some(
    (hoja) =>
      hoja.estado === 'Borrador' &&
      fecha >= hoja.fechaInicio &&
      fecha <= operacion.sumarDias(hoja.fechaInicio, hoja.dias - 1),
  )
})

const puedeConfirmar = computed(
  () =>
    Boolean(rutaSeleccionada.value) &&
    pasajerosValidos.value &&
    !enviando.value &&
    (metodoPago.value !== 'Transferencia' || Boolean(comprobante.value)),
)

watch([filtroOrigen, filtroDestino, filtroFecha], () => {
  errorBusqueda.value = ''
})

watch(cantidadPasajeros, () => {
  maxSeleccion.value = cantidadNormalizada.value
  if (asientosSeleccionados.value.length > maxSeleccion.value) {
    limpiarSeleccion()
    usarCuenta.value = {}
  }
})

watch(asientosSeleccionados, (seleccionados) => {
  const vigentes = new Set(seleccionados)
  const copia: Record<number, boolean> = {}
  Object.entries(usarCuenta.value).forEach(([id, valor]) => {
    if (vigentes.has(Number(id))) copia[Number(id)] = valor
  })
  usarCuenta.value = copia
})

function coincideCiudad(
  item: RutaDisponible,
  filtro: string,
  tipo: 'origen' | 'destino',
): boolean {
  const texto = filtro.trim().toLowerCase()
  if (!texto) return true

  const ciudades = new Set<string>([
    tipo === 'origen' ? item.origen : item.destino,
    ...(item.frecuencia?.paradas.map((parada) => parada.ciudad) ?? []),
  ])

  return Array.from(ciudades).some((ciudad) =>
    ciudad.toLowerCase().includes(texto),
  )
}

function valoresUnicos(valores: (string | null | undefined)[]): string[] {
  return [...new Set(valores.map((valor) => String(valor ?? '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
}

function tiposAsientoDe(item: RutaDisponible): string[] {
  const dosPisos =
    item.bus?.estructura === 'DosPisos' || (item.totalAsientos ?? 0) > 30
  return operacion.tiposAsiento
    .filter((tipo) => tipo.estado !== false)
    .filter((tipo) => dosPisos || tipo.bloqueado || tipo.recargoPorcentaje === 0)
    .map((tipo) => tipo.nombre)
}

function detalleTarifas(item: RutaDisponible): string {
  const nombres = tiposAsientoDe(item)
  if (!nombres.length) return 'Tipos de asiento por confirmar'
  const conRecargo = operacion.tiposAsiento.filter(
    (tipo) =>
      tipo.estado !== false &&
      tipo.recargoPorcentaje > 0 &&
      nombres.includes(tipo.nombre),
  )
  if (!conRecargo.length) return `Tipos disponibles: ${nombres.join(', ')}`
  const destacado =
    conRecargo.find((tipo) => tipo.nombre.toLowerCase().includes('vip')) ??
    conRecargo[0]
  const precio = Math.round(
    tarifaReferencia(item) * (1 + destacado.recargoPorcentaje / 100) * 100,
  ) / 100
  return `${destacado.nombre} +${destacado.recargoPorcentaje}% $${precio.toFixed(2)} · ${nombres.join(', ')}`
}

function paradasOrdenadas(item: RutaDisponible) {
  return [...(item.paradas ?? item.frecuencia?.paradas ?? [])].sort(
    (a, b) => a.orden - b.orden,
  )
}

function puntosTramo(item: RutaDisponible): PuntoTramo[] {
  const origen = String(item.origen ?? '').trim()
  const destino = String(item.destino ?? '').trim()
  const normal = (valor: string) => valor.trim().toLowerCase()
  const puntos: PuntoTramo[] = [
    {
      ciudad: origen || 'Origen',
      orden: 0,
      minutos: 0,
      permiteVenta: true,
      esParada: false,
    },
  ]

  paradasOrdenadas(item)
    .filter((parada) => parada.permiteVenta !== false)
    .forEach((parada, indice) => {
      const ciudad = String(parada.ciudad ?? '').trim()
      if (
        !ciudad ||
        normal(ciudad) === normal(origen) ||
        normal(ciudad) === normal(destino) ||
        puntos.some((punto) => normal(punto.ciudad) === normal(ciudad))
      ) {
        return
      }
      puntos.push({
        ciudad,
        orden: Number(parada.orden ?? indice + 1),
        minutos: Math.max(Number(parada.minutosDesdeOrigen ?? indice + 1), 1),
        permiteVenta: true,
        esParada: true,
      })
    })

  const maxMinutos = puntos.reduce((max, punto) => Math.max(max, punto.minutos), 0)
  const totalMinutos = Math.max(
    Number(item.tiempoViajeMinutos ?? 0),
    maxMinutos + 1,
    puntos.length,
  )
  puntos.push({
    ciudad: destino || 'Destino',
    orden: puntos.length,
    minutos: totalMinutos,
    permiteVenta: true,
    esParada: false,
  })
  return puntos
}

function aplicarTramoPorDefecto(item: RutaDisponible): void {
  const puntos = puntosTramo(item)
  subirEn.value = puntos[0]?.ciudad ?? ''
  bajarEn.value = puntos[puntos.length - 1]?.ciudad ?? ''
}

/** Precio proporcional por posición; no hay costos por parada en la API todavía. */
function precioTramo(item: RutaDisponible): number {
  const base = tarifaReferencia(item)
  if (tramoInvalido.value) return base
  const puntos = puntosTramo(item)
  const desde = puntos.find((punto) => punto.ciudad === subirEn.value)
  const hasta = puntos.find((punto) => punto.ciudad === bajarEn.value)
  if (!desde || !hasta) return base

  const total = puntos[puntos.length - 1].minutos - puntos[0].minutos
  const recorrido = hasta.minutos - desde.minutos
  if (total <= 0 || recorrido <= 0) return base
  return Math.round((base * recorrido) / total * 100) / 100
}

const BORRADOR_COMPRA_KEY = 'boleteria_compra_pendiente_v1'

interface BorradorCompraPendiente {
  rutaId: number
  subirEn: string
  bajarEn: string
  metodoPago: MetodoPagoOnline
  asientos: number[]
  pasajeros: Array<{
    asientoId: number
    nombres: string
    apellidos: string
    cedula: string
    fechaNacimiento: string
    esDiscapacitado: boolean
  }>
}

function guardarBorradorCompra(): void {
  if (!rutaSeleccionada.value?.ruta.id) return
  try {
    const borrador: BorradorCompraPendiente = {
      rutaId: rutaSeleccionada.value.ruta.id,
      subirEn: subirEn.value,
      bajarEn: bajarEn.value,
      metodoPago: metodoPago.value,
      asientos: [...asientosSeleccionados.value],
      pasajeros: pasajerosCalculados.value.map((p) => ({
        asientoId: p.asientoId,
        nombres: p.nombres ?? '',
        apellidos: p.apellidos ?? '',
        cedula: p.cedula ?? '',
        fechaNacimiento: p.fechaNacimiento ?? '',
        esDiscapacitado: Boolean(p.esDiscapacitado),
      })),
    }
    window.sessionStorage.setItem(BORRADOR_COMPRA_KEY, JSON.stringify(borrador))
  } catch {
    /* Sin acceso a sessionStorage */
  }
}

async function restaurarBorradorCompraSiExiste(): Promise<void> {
  if (!authStore.isAuthenticated) return
  let raw: string | null = null
  try {
    raw = window.sessionStorage.getItem(BORRADOR_COMPRA_KEY)
  } catch {
    return
  }
  if (!raw) return
  let borrador: BorradorCompraPendiente | null = null
  try {
    borrador = JSON.parse(raw) as BorradorCompraPendiente
  } catch {
    try { window.sessionStorage.removeItem(BORRADOR_COMPRA_KEY) } catch { /* noop */ }
    return
  }
  if (!borrador?.rutaId) return
  const item = rutasDisponibles.value.find((r) => r.ruta.id === borrador.rutaId)
  if (!item) return

  try { window.sessionStorage.removeItem(BORRADOR_COMPRA_KEY) } catch { /* noop */ }
  await seleccionarRuta(item)
  if (borrador.subirEn) subirEn.value = borrador.subirEn
  if (borrador.bajarEn) bajarEn.value = borrador.bajarEn
  if (borrador.metodoPago === 'Transferencia' || borrador.metodoPago === 'Tarjeta') {
    metodoPago.value = borrador.metodoPago
  }
  for (const asientoId of borrador.asientos ?? []) {
    const asientoObj = asientosMapa.value.find((a) => a.id === asientoId)
    if (asientoObj && !asientosOcupados.value.includes(asientoId) && !asientosSeleccionados.value.includes(asientoId)) {
      alternarAsiento(asientoObj)
    }
  }
  for (const p of borrador.pasajeros ?? []) {
    if (asientosSeleccionados.value.includes(p.asientoId)) {
      actualizarDatos(p.asientoId, {
        nombres: p.nombres,
        apellidos: p.apellidos,
        cedula: p.cedula,
        fechaNacimiento: p.fechaNacimiento,
        esDiscapacitado: p.esDiscapacitado,
      })
    }
  }
  if (asientosSeleccionados.value.length > 0) {
    setTimeout(() => {
      document.getElementById('resumen-pago-compra')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 150)
  }
}

async function cargarDatos(): Promise<void> {
  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }

  cargando.value = true

  try {
    await Promise.all([cargarRutas(), cargarFrecuencias(), cargarBuses()])
    ocupadosPorRuta.value = await obtenerAsientosLibres.ejecutar(
      rutas.value.map((ruta) => ruta.id),
    )
    await restaurarBorradorCompraSiExiste()
  } catch (error) {
    showError(
      obtenerMensajeError(error, 'No se pudieron cargar las rutas disponibles.'),
    )
  } finally {
    cargando.value = false
  }
}

// El login desde la búsqueda pública debe llevar al panel del rol, no volver
// a /buscar. Conservamos los filtros para que el cliente continue su compra.
function consultaLogin(): Record<string, string> {
  return consultaLoginDesdeBusqueda({
    origen: filtroOrigen.value,
    destino: filtroDestino.value,
    fecha: filtroFecha.value,
    pasajeros: cantidadNormalizada.value,
    cooperativa: filtroCooperativa.value,
    tipoAsiento: filtroTipoAsiento.value,
    marcaChasis: filtroMarcaChasis.value,
    marcaCarroceria: filtroMarcaCarroceria.value,
    tipoViaje: filtroTipoViaje.value,
  })
}

function buscar(): void {
  errorBusqueda.value = ''

  if (!filtroOrigen.value.trim() || !filtroDestino.value.trim() || !filtroFecha.value) {
    errorBusqueda.value = 'Completa origen, destino, fecha de viaje y cantidad de pasajeros.'
    return
  }
  if (filtroOrigen.value.trim().toLowerCase() === filtroDestino.value.trim().toLowerCase()) {
    errorBusqueda.value = 'El origen y el destino deben ser diferentes.'
    return
  }
  if (!cantidadNormalizada.value) {
    errorBusqueda.value = 'Indica al menos 1 pasajero.'
    return
  }

  busquedaIniciada.value = true
  void cargarDatos()
}

function limpiarFiltrosOpcionales(): void {
  filtroCooperativa.value = ''
  filtroTipoAsiento.value = ''
  filtroMarcaChasis.value = ''
  filtroMarcaCarroceria.value = ''
  filtroTipoViaje.value = ''
}

function limpiarFiltros(): void {
  filtroOrigen.value = ''
  filtroDestino.value = ''
  filtroFecha.value = ''
  cantidadPasajeros.value = 1
  maxSeleccion.value = 1
  errorBusqueda.value = ''
  busquedaIniciada.value = false
  ocupadosPorRuta.value = {}
  limpiarFiltrosOpcionales()
}

async function seleccionarRuta(item: RutaDisponible): Promise<void> {
  errorStripe.value = null
  comprobante.value = null
  metodoPago.value = 'Transferencia'
  rutaSeleccionada.value = item
  aplicarTramoPorDefecto(item)
  usarCuenta.value = {}
  maxSeleccion.value = cantidadNormalizada.value
  mostrarDetalle.value = false

  if (!item.ruta.id) {
    showError('La ruta seleccionada no tiene un identificador válido.')
    return
  }

  if (!item.bus) {
    showError('No se encontró el bus asignado a esta ruta.')
    return
  }

  if (asientosLibres(item) < cantidadNormalizada.value) {
    showError(
      `Solo quedan ${asientosLibres(item)} asientos libres en este bus; necesitas ${cantidadNormalizada.value}.`,
    )
    rutaSeleccionada.value = null
    return
  }

  try {
    await cargarMapa({
      rutaId: item.ruta.id,
      busId: item.ruta.busId,
      totalAsientos: item.totalAsientos,
      estructura: item.estructura,
      tarifaBase: precioTramo(item),
    })
  } catch (error) {
    showError(
      obtenerMensajeError(error, 'No se pudo cargar el mapa de asientos de la ruta.'),
    )
  }
}

function verDetalle(item: RutaDisponible): void {
  rutaDetalle.value = item
  mostrarDetalle.value = true
}

function seleccionarDesdeDetalle(): void {
  const item = rutaDetalle.value
  if (!item) return
  mostrarDetalle.value = false
  void seleccionarRuta(item)
}

function cooperativaDe(item: RutaDisponible) {
  const id = item.bus?.cooperativaId
  return id ? operacion.obtenerCooperativa(id) : undefined
}

function tarifaReferencia(item: RutaDisponible): number {
  const frecuencia = operacion.frecuencias.find(
    (f) =>
      f.cantonOrigen.toLowerCase() === item.origen.toLowerCase() &&
      f.cantonDestino.toLowerCase() === item.destino.toLowerCase(),
  )
  // La tarifa de la ruta consultada manda sobre el catálogo local sembrado.
  return Number(item.frecuencia?.tarifaBase ?? frecuencia?.tarifaBase ?? 0)
}

function datosPerfil(): { nombres: string; apellidos: string; cedula: string } {
  const user = authStore.user
  if (!user) return { nombres: '', apellidos: '', cedula: '' }
  const partes = (user.nombre || '').trim().split(/\s+/)
  return {
    nombres: user.nombres || partes.slice(0, Math.max(1, partes.length - 2)).join(' ') || partes[0] || '',
    apellidos: user.apellidos || partes.slice(Math.max(1, partes.length - 2)).join(' ') || '',
    cedula: (user.cedula || '').replace(/\D/g, '').slice(0, 10),
  }
}

function aplicarDatosCuenta(asientoId: number, activo: boolean): void {
  usarCuenta.value = { ...usarCuenta.value, [asientoId]: activo }
  if (!activo) return
  const datos = datosPerfil()
  if (!datos.nombres && !datos.apellidos && !datos.cedula) {
    showError('Tu perfil no tiene datos personales registrados. Ingrésalos manualmente.')
    usarCuenta.value = { ...usarCuenta.value, [asientoId]: false }
    return
  }
  actualizarDatos(asientoId, {
    nombres: datos.nombres,
    apellidos: datos.apellidos,
    cedula: datos.cedula,
  })
  showSuccess(`Datos de cuenta aplicados al asiento #${asientoId}.`)
}

function manejarActualizar(
  asientoId: number,
  cambios: Parameters<typeof actualizarDatos>[1],
): void {
  actualizarDatos(asientoId, cambios)
  if (cambios.cedula && cambios.cedula.replace(/\D/g, '').length === 10) {
    const cliente = operacion.buscarClientePorCedula(cambios.cedula)
    if (cliente) {
      actualizarDatos(asientoId, {
        nombres: cliente.nombres,
        apellidos: cliente.apellidos,
      })
      usarCuenta.value = { ...usarCuenta.value, [asientoId]: false }
    }
  }
}

function volverAlListado(): void {
  rutaSeleccionada.value = null
  comprobante.value = null
  errorStripe.value = null
  usarCuenta.value = {}
  limpiarSeleccion()
}

function onArchivoChange(event: Event): void {
  const input = event.target as HTMLInputElement
  comprobante.value = input.files?.[0] ?? null
}

function limpiarComprobante(): void {
  comprobante.value = null
  if (archivoInput.value) archivoInput.value.value = ''
}

async function recargarMapa(): Promise<void> {
  const actual = rutaSeleccionada.value
  if (!actual?.ruta.id || !actual.bus) return

  try {
    await cargarMapa({
      rutaId: actual.ruta.id,
      busId: actual.ruta.busId,
      totalAsientos: actual.totalAsientos,
      estructura: actual.estructura,
      tarifaBase: precioTramo(actual),
    })
  } catch {
    /* El error ya se reporta al cargar el mapa; evitamos duplicarlo tras la compra. */
  }
}

async function confirmar(): Promise<void> {
  errorStripe.value = null

  if (!authStore.isAuthenticated) {
    guardarBorradorCompra()
    showError('Inicia sesión o crea una cuenta para confirmar tu compra.')
    await router.push({ path: '/login', query: consultaLogin() })
    return
  }

  const actual = rutaSeleccionada.value
  if (!actual?.ruta.id) {
    showError('Selecciona una ruta antes de confirmar la compra.')
    return
  }
  if (tramoInvalido.value) {
    showError('Selecciona un tramo válido: la subida debe ir antes de la bajada.')
    return
  }
  if (!pasajerosValidos.value) {
    showError(
      hayCedulasDuplicadas.value
        ? 'No se puede repetir la cédula entre asientos. Corrige los datos de los pasajeros.'
        : 'Completa correctamente los datos de todos los pasajeros.',
    )
    return
  }
  if (metodoPago.value === 'Transferencia' && !comprobante.value) {
    showError('Adjunta el comprobante para registrar el pago por transferencia.')
    return
  }
  if (metodoPago.value === 'Tarjeta' && !stripeForm.value) {
    showError('El formulario de pago con tarjeta todavía no está disponible.')
    return
  }

  try {
    const resultado = await procesarCompraOnline(
      {
        ruta: {
          id: actual.ruta.id,
          origen: actual.origen,
          destino: actual.destino,
        },
        asientos: [...asientosSeleccionados.value],
        precioUnitario: tarifaBase.value,
        pasajeros: pasajerosParaConfirmar(),
        metodoPago: metodoPago.value,
        capturaArchivo: metodoPago.value === 'Transferencia' ? comprobante.value : null,
        canal: 'online',
        usuarioId: authStore.user?.id ?? null,
        subRutaOrigen: subirEn.value || null,
        subRutaDestino: bajarEn.value || null,
      },
      async (monto) => {
        if (!stripeForm.value) {
          throw new Error('El formulario de pago con tarjeta todavía no está disponible.')
        }
        return stripeForm.value.pagar(monto)
      },
    )

    const esTransferencia = metodoPago.value === 'Transferencia'
    comprobanteBoletos.value = resultado.boletos ?? []
    comprobanteContexto.value = {
      origen: actual.origen,
      destino: actual.destino,
      fecha: actual.fecha,
      horaSalida: actual.horaSalida,
      metodoPago: metodoPago.value,
      estado: esTransferencia ? EstadoBoleto.PROCESO_VALIDACION : EstadoBoleto.EMITIDO,
      total: Number(resultado.total ?? 0),
      ventaId: resultado.ventaId,
      mensaje: esTransferencia
        ? 'Tu compra quedó registrada. Un oficinista validará el comprobante antes de emitir los boletos.'
        : 'Pago confirmado por Stripe. Tus boletos ya están emitidos.',
    }
    mostrarComprobante.value = true
    notificaciones.cargar(authStore.user)
    notificaciones.crear({
      titulo: esTransferencia ? 'Compra registrada' : '¡Boleto emitido!',
      mensaje: `${actual.origen} → ${actual.destino} · ${cantidadSeleccionada.value} asiento(s). Revisa tus reservas para ver el detalle.`,
      tipo: esTransferencia ? 'pago' : 'compra',
      ruta: '/cliente/mis-boletos',
    })
    comprobante.value = null
    if (archivoInput.value) archivoInput.value.value = ''
    stripeForm.value?.reiniciar()
    await recargarMapa()
  } catch (error) {
    showError(
      obtenerMensajeError(error, 'No se pudo completar la compra de los boletos.'),
    )
  }
}

function claseEstadoRuta(estado: string): string {
  const normalizado = String(estado ?? '').toLowerCase()
  if (normalizado.includes('cancel')) return 'bg-red-50 text-red-700'
  if (normalizado.includes('curso')) return 'bg-blue-50 text-blue-700'
  if (normalizado.includes('final')) return 'bg-slate-100 text-slate-500'
  return 'bg-emerald-50 text-emerald-700'
}

function formatearPrecio(valor: number): string {
  return Number(valor ?? 0).toFixed(2)
}

function aplicarParametrosConsulta(): void {
  const consulta = route.query
  if (typeof consulta.origen === 'string') filtroOrigen.value = consulta.origen
  if (typeof consulta.destino === 'string') filtroDestino.value = consulta.destino
  if (typeof consulta.fecha === 'string') filtroFecha.value = consulta.fecha
  if (typeof consulta.pasajeros === 'string') {
    const cantidad = Number(consulta.pasajeros)
    if (Number.isFinite(cantidad) && cantidad >= 1) {
      cantidadPasajeros.value = Math.min(10, Math.floor(cantidad))
    }
  }
  if (typeof consulta.cooperativa === 'string') filtroCooperativa.value = consulta.cooperativa
  if (typeof consulta.tipoAsiento === 'string') filtroTipoAsiento.value = consulta.tipoAsiento
  if (typeof consulta.marcaChasis === 'string') filtroMarcaChasis.value = consulta.marcaChasis
  if (typeof consulta.marcaCarroceria === 'string') {
    filtroMarcaCarroceria.value = consulta.marcaCarroceria
  }
  if (consulta.tipoViaje === 'Directo' || consulta.tipoViaje === 'Con paradas') {
    filtroTipoViaje.value = consulta.tipoViaje
  }
  maxSeleccion.value = cantidadNormalizada.value
  busquedaIniciada.value = Boolean(
    filtroOrigen.value.trim() &&
      filtroDestino.value.trim() &&
      filtroFecha.value &&
      consulta.pasajeros !== undefined,
  )
}

onMounted(() => {
  aplicarParametrosConsulta()
  void listarDestacadasPortada().catch(() => {
    /* La búsqueda no debe fallar si las destacadas no se pueden cargar. */
  })
  if (supabaseConfigurado) {
    void sincronizarHojasRutaPublicas().catch(() => {
      /* La búsqueda no debe fallar si las hojas públicas no se pueden sincronizar. */
    })
  }
  if (busquedaIniciada.value) void cargarDatos()
})
</script>
