/**
 * useOperacionRemota.ts - Sincronización Supabase -> store local por cooperativa.
 *
 * El catálogo local de la demo (localStorage/Pinia) convive con los datos reales
 * de Supabase. Este composable evita mezclarlos: solo reemplaza los grupos y
 * buses PERTENECIENTES a la cooperativa de la sesión y conserva el resto.
 */

import { ref } from 'vue'
import { supabase } from '../../Infrastructure/Api/supabaseClient'
import type {
	BusOperativo,
	CeldaHojaRuta,
	CooperativaOperativa,
	EstadoBusOperativo,
	EstadoHojaAutomatizada,
	FrecuenciaOperativa,
	GrupoBus,
	HojaRutaAutomatizada,
} from '../../Domain/Entities/Operacion'
import { useAuthStore } from '../Store/authStore'
import { COOPERATIVA_DEMO, useOperacionStore } from '../Store/operacionStore'

export interface DatosGrupoRemoto {
	nombre: string
	descripcion?: string
	color?: string
	estado?: 'Activo' | 'Inactivo'
}

export interface DatosCooperativaRemota {
	nombre: string
	ruc: string
	telefono?: string
	direccion?: string
	email?: string
	colorPrimario?: string
	colorSecundario?: string
}

/** Campos de identidad white-label que pueden editarse en Perfil de Cooperativa. */
export interface DatosIdentidadCooperativaRemota {
	nombre?: string
	ruc?: string
	telefono?: string
	direccion?: string
	email?: string
	logoUrl?: string
	colorPrimario?: string
	colorSecundario?: string
}

/** Resumen de lo que está asociado a una cooperativa antes de darla de baja. */
export interface ResumenDependenciasCooperativa {
	buses: number
	grupos: number
	frecuencias: number
	hojasRuta: number
	usuarios: number
}

const COLORES_GRUPO = ['#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#14b8a6']
const ESTADOS_BUS: EstadoBusOperativo[] = [
	'Activo',
	'Inactivo',
	'Mantenimiento',
	'FueraDeServicio',
]

function aNumero(valor: unknown, porDefecto = 0): number {
	const numero = Number(valor)
	return Number.isFinite(numero) ? numero : porDefecto
}

function aTexto(valor: unknown, porDefecto = ''): string {
	return valor === null || valor === undefined ? porDefecto : String(valor)
}

function aNumeroONulo(valor: unknown): number | null {
	return valor === null || valor === undefined || valor === '' ? null : aNumero(valor)
}

function aEstadoBus(valor: unknown): EstadoBusOperativo {
	const estado = aTexto(valor, 'Activo')
	return ESTADOS_BUS.includes(estado as EstadoBusOperativo)
		? (estado as EstadoBusOperativo)
		: 'Activo'
}

function mapearGrupo(fila: any): GrupoBus {
	return {
		id: aNumero(fila.Id ?? fila.id),
		cooperativaId: aNumero(fila.CooperativaId ?? fila.cooperativa_id),
		nombre: aTexto(fila.Nombre ?? fila.nombre, 'Grupo'),
		descripcion: aTexto(fila.Descripcion ?? fila.descripcion),
		color: aTexto(fila.Color ?? fila.color, COLORES_GRUPO[0]),
		estado: aTexto(fila.Estado ?? fila.estado, 'Activo') === 'Inactivo' ? 'Inactivo' : 'Activo',
		createdAt: aTexto(fila.CreatedAt ?? fila.created_at, new Date().toISOString()),
	}
}

function mapearBus(fila: any): BusOperativo {
	const estructura = aTexto(fila.Estructura ?? fila.estructura, 'UnPiso')
	return {
		id: aNumero(fila.Id ?? fila.id),
		cooperativaId: aNumero(fila.CooperativaId ?? fila.cooperativa_id),
		grupoId: aNumeroONulo(fila.GrupoId ?? fila.grupo_id),
		numero: aTexto(fila.Numero ?? fila.numero),
		placa: aTexto(fila.Placa ?? fila.placa),
		totalAsientos: aNumero(fila.TotalAsientos ?? fila.total_asientos),
		marcaChasis: aTexto(fila.MarcaChasis ?? fila.marca_chasis),
		marcaCarroceria: aTexto(fila.MarcaCarroceria ?? fila.marca_carroceria),
		anio: aNumeroONulo(fila.Anio ?? fila.anio),
		propietario: aTexto(fila.Propietario ?? fila.propietario),
		plantillaId: aNumeroONulo(fila.PlantillaId ?? fila.plantilla_id),
		fotoUrl: aTexto(fila.FotoUrl ?? fila.foto_url),
		estructura: estructura === 'DosPisos' ? 'DosPisos' : 'UnPiso',
		estado: aEstadoBus(fila.Estado ?? fila.estado),
	}
}

function mapearFrecuencia(fila: any): FrecuenciaOperativa {
	const ciudadOrigen = aTexto(fila.CiudadOrigen ?? fila.ciudad_origen);
	const ciudadDestino = aTexto(fila.CiudadDestino ?? fila.ciudad_destino);
	const paradasRemote = Array.isArray(fila.Paradas ?? fila.paradas) ? (fila.Paradas ?? fila.paradas) : [];
	const dias = fila.DiasOperacion ?? fila.dias_operacion;

	return {
		id: aNumero(fila.Id ?? fila.id),
		cooperativaId: aNumero(fila.CooperativaId ?? fila.cooperativa_id),
		grupoId: aNumeroONulo(fila.GrupoId ?? fila.grupo_id),
		provinciaOrigen: aTexto(fila.ProvinciaOrigen ?? fila.provincia_origen),
		cantonOrigen: aTexto(fila.CantonOrigen ?? fila.canton_origen, ciudadOrigen),
		provinciaDestino: aTexto(fila.ProvinciaDestino ?? fila.provincia_destino),
		cantonDestino: aTexto(fila.CantonDestino ?? fila.canton_destino, ciudadDestino),
		horaSalida: aTexto(fila.HoraSalida ?? fila.hora_salida).slice(0, 5),
		diasOperacion: Array.isArray(dias) ? dias.map((dia: unknown) => aTexto(dia)) : [],
		esDirecto: fila.EsDirecto ?? fila.es_directo ?? true,
		paradas: paradasRemote
			.map((parada: any) =>
				typeof parada === 'string'
					? parada.trim()
					: aTexto(parada?.Ciudad ?? parada?.ciudad ?? parada?.Nombre ?? parada?.nombre).trim(),
			)
			.filter(Boolean),
		resolucionAnt: aTexto(fila.ResolucionAnt ?? fila.resolucion_ant),
		tarifaBase: aNumero(fila.TarifaBase ?? fila.tarifa_base, 0),
		activa: fila.Activa ?? fila.activa ?? true,
		createdAt: aTexto(fila.CreatedAt ?? fila.created_at, new Date().toISOString()),
	};
}

interface HojaAutomatizadaRow {
	Id?: number
	id?: number
	CooperativaId?: number
	cooperativa_id?: number
	GrupoId?: number
	grupo_id?: number
	FechaInicio?: string
	fecha_inicio?: string
	Dias?: number
	dias?: number
	Estado?: string
	estado?: string
	CreadaPor?: string
	creada_por?: string
	CreatedAt?: string
	created_at?: string
}

interface CeldaHojaRutaRow {
	Id?: number
	id?: number
	HojaRutaId?: number
	hoja_ruta_id?: number
	FrecuenciaId?: number
	frecuencia_id?: number
	Fecha?: string
	fecha?: string
	BusId?: number | null
	bus_id?: number | null
	Manual?: boolean
	manual?: boolean
	Descanso?: boolean
	descanso?: boolean
	Iniciada?: boolean
	iniciada?: boolean
}

const ESTADOS_HOJA_AUTOMATIZADA: EstadoHojaAutomatizada[] = ['Borrador', 'Guardada', 'Publicada']

function aEstadoHoja(valor: unknown): EstadoHojaAutomatizada {
	const estado = aTexto(valor, 'Borrador')
	return ESTADOS_HOJA_AUTOMATIZADA.includes(estado as EstadoHojaAutomatizada)
		? (estado as EstadoHojaAutomatizada)
		: 'Borrador'
}

function mapearCeldaHojaRuta(fila: CeldaHojaRutaRow): CeldaHojaRuta {
	return {
		frecuenciaId: aNumero(fila.FrecuenciaId ?? fila.frecuencia_id),
		fecha: aTexto(fila.Fecha ?? fila.fecha).slice(0, 10),
		busId: aNumeroONulo(fila.BusId ?? fila.bus_id),
		manual: Boolean(fila.Manual ?? fila.manual ?? false),
		descanso: Boolean(fila.Descanso ?? fila.descanso ?? false),
		iniciada: Boolean(fila.Iniciada ?? fila.iniciada ?? false),
	}
}

function filaCeldaHojaRuta(hojaId: number, celda: CeldaHojaRuta) {
	return {
		HojaRutaId: hojaId,
		FrecuenciaId: celda.frecuenciaId,
		Fecha: celda.fecha,
		BusId: celda.busId,
		Manual: celda.manual,
		Descanso: celda.descanso,
		Iniciada: celda.iniciada,
	}
}

function mapearHojaAutomatizada(
	fila: HojaAutomatizadaRow,
	celdas: CeldaHojaRutaRow[],
): HojaRutaAutomatizada {
	return {
		id: aNumero(fila.Id ?? fila.id),
		cooperativaId: aNumero(fila.CooperativaId ?? fila.cooperativa_id),
		grupoId: aNumero(fila.GrupoId ?? fila.grupo_id),
		fechaInicio: aTexto(fila.FechaInicio ?? fila.fecha_inicio).slice(0, 10),
		dias: aNumero(fila.Dias ?? fila.dias, 1),
		estado: aEstadoHoja(fila.Estado ?? fila.estado),
		celdas: celdas.map(mapearCeldaHojaRuta),
		// Los descansos se derivan de las celdas sin bus asignado; las
		// incidencias siguen siendo informativas y no tienen tabla propia.
		descansos: [],
		incidentes: [],
		creadaPor: aTexto(fila.CreadaPor ?? fila.creada_por),
		createdAt: aTexto(fila.CreatedAt ?? fila.created_at, new Date().toISOString()),
	}
}

export function useOperacionRemota() {
	const authStore = useAuthStore()
	const operacion = useOperacionStore()

	const loading = ref(false)
	const error = ref('')

	function idDeSesion(): number | null {
		const id = authStore.user?.cooperativaId
		return typeof id === 'number' && id > 0 ? id : null
	}

	/**
	 * Garantiza que la cooperativa real de la sesión exista en el catálogo local.
	 * Un ID desconocido (ej. 3) NUNCA se convierte en el ID semilla 1.
	 */
	function sincronizarCooperativa(cooperativaId?: number | null): number | null {
		const id =
			typeof cooperativaId === 'number' && cooperativaId > 0
				? cooperativaId
				: (idDeSesion() ?? operacion.cooperativas[0]?.id ?? 1)

		if (!operacion.obtenerCooperativa(id)) {
			const nueva: CooperativaOperativa = {
				id,
				nombre: COOPERATIVA_DEMO.nombre,
				ruc: COOPERATIVA_DEMO.ruc,
				telefono: COOPERATIVA_DEMO.telefono,
				direccion: COOPERATIVA_DEMO.direccion,
				email: COOPERATIVA_DEMO.email,
				logoUrl: COOPERATIVA_DEMO.logoUrl,
				colorPrimario: COOPERATIVA_DEMO.colorPrimario,
				colorSecundario: COOPERATIVA_DEMO.colorSecundario,
				limitePublicidades: 0,
				estado: 'Activa',
				createdAt: new Date().toISOString(),
			}
			operacion.cooperativas = [...operacion.cooperativas, nueva]
		}

		return id
	}

	/**
	 * Crea la fila en Supabase y devuelve su Id real. El wizard del superadmin
	 * necesita ese Id antes de dar de alta al usuario administrador, porque
	 * Usuarios.CooperativaId tiene llave foránea a Cooperativas.Id.
	 */
	async function crearCooperativaRemota(datos: DatosCooperativaRemota): Promise<number | null> {
		loading.value = true
		error.value = ''
		try {
			const insertar = (fila: Record<string, unknown>) =>
				supabase.from('Cooperativas').insert([fila]).select('Id').single()

			const fila = {
				Nombre: datos.nombre.trim(),
				Ruc: datos.ruc.replace(/\D/g, ''),
				Telefono: datos.telefono?.trim() || null,
				Direccion: datos.direccion?.trim() || null,
				Email: datos.email?.trim() || null,
				LogoUrl: '',
				ColorPrimario: datos.colorPrimario || '#1e40af',
				ColorSecundario: datos.colorSecundario || '#3b82f6',
				Estado: 'Activa',
			}

			let resultado = await insertar(fila)
			const errRemoto = resultado.error as { code?: string; message?: string } | null
			const detalle = `${errRemoto?.code ?? ''} ${errRemoto?.message ?? ''}`
			if (/42703|column .* does not exist/i.test(detalle)) {
				// Base anterior a la migración de datos institucionales: se guarda
				// lo esencial y teléfono/dirección quedan en el catálogo local.
				const { Nombre, Ruc, Email, LogoUrl, ColorPrimario, ColorSecundario, Estado } = fila
				resultado = await insertar({
					Nombre,
					Ruc,
					Email,
					LogoUrl,
					ColorPrimario,
					ColorSecundario,
					Estado,
				})
			}
			if (resultado.error) throw resultado.error

			const id = Number(resultado.data?.Id)
			if (!Number.isFinite(id) || id <= 0) {
				throw new Error('Supabase no devolvió el Id de la cooperativa creada.')
			}
			return id
		} catch (err: any) {
			error.value = err?.message || 'No se pudo crear la cooperativa en Supabase.'
			return null
		} finally {
			loading.value = false
		}
	}

	/**
	 * Trae la identidad guardada en Supabase (nombre, logo y colores) y la aplica
	 * al catálogo local. Se llama al iniciar sesión para que los colores creados
	 * por el superadmin manden también en otra sesión o navegador.
	 */
	async function sincronizarIdentidadCooperativa(
		cooperativaId?: number | null,
	): Promise<boolean> {
		const id = sincronizarCooperativa(cooperativaId)
		if (!id) return false

		loading.value = true
		error.value = ''
		try {
			const { data, error: err } = await supabase
				.from('Cooperativas')
				.select('*')
				.eq('Id', id)
			if (err) throw err
			const fila = Array.isArray(data) ? data[0] : null
			if (!fila) return true

			const cambios: Partial<CooperativaOperativa> = {}
			if (fila.Nombre ?? fila.nombre) cambios.nombre = aTexto(fila.Nombre ?? fila.nombre)
			if (fila.Ruc ?? fila.ruc) cambios.ruc = aTexto(fila.Ruc ?? fila.ruc)
			if (fila.Telefono ?? fila.telefono) cambios.telefono = aTexto(fila.Telefono ?? fila.telefono)
			if (fila.Direccion ?? fila.direccion) cambios.direccion = aTexto(fila.Direccion ?? fila.direccion)
			if (fila.Email ?? fila.email) cambios.email = aTexto(fila.Email ?? fila.email)
			if (fila.LogoUrl ?? fila.logoUrl) cambios.logoUrl = aTexto(fila.LogoUrl ?? fila.logoUrl)
			if (fila.ColorPrimario ?? fila.colorPrimario) {
				cambios.colorPrimario = aTexto(fila.ColorPrimario ?? fila.colorPrimario)
			}
			if (fila.ColorSecundario ?? fila.colorSecundario) {
				cambios.colorSecundario = aTexto(fila.ColorSecundario ?? fila.colorSecundario)
			}
			if (fila.LimitePublicidades !== undefined || fila.limitePublicidades !== undefined) {
				cambios.limitePublicidades = Math.max(
					0,
					aNumero(fila.LimitePublicidades ?? fila.limitePublicidades, 0),
				)
			}
			if (Object.keys(cambios).length > 0) operacion.actualizarCooperativa(id, cambios)
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo sincronizar la identidad de la cooperativa.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Persiste nombre, logo y colores en Supabase al guardar Perfil de Cooperativa. */
	async function actualizarIdentidadCooperativaRemoto(
		id: number,
		datos: DatosIdentidadCooperativaRemota,
	): Promise<boolean> {
		const cambios: Record<string, unknown> = {}
		if (datos.nombre !== undefined) cambios.Nombre = datos.nombre.trim()
		if (datos.ruc !== undefined) cambios.Ruc = datos.ruc.replace(/\D/g, '')
		if (datos.telefono !== undefined) cambios.Telefono = datos.telefono.trim() || null
		if (datos.direccion !== undefined) cambios.Direccion = datos.direccion.trim() || null
		if (datos.email !== undefined) cambios.Email = datos.email.trim() || null
		if (datos.logoUrl !== undefined) cambios.LogoUrl = datos.logoUrl.trim() || null
		if (datos.colorPrimario !== undefined) cambios.ColorPrimario = datos.colorPrimario
		if (datos.colorSecundario !== undefined) cambios.ColorSecundario = datos.colorSecundario
		if (Object.keys(cambios).length === 0) return true

		loading.value = true
		error.value = ''
		try {
			let resultado = await supabase.from('Cooperativas').update(cambios).eq('Id', id)
			const detalle = `${(resultado.error as { code?: string } | null)?.code ?? ''} ${
				(resultado.error as { message?: string } | null)?.message ?? ''
			}`
			if (/42703|column .* does not exist/i.test(detalle)) {
				// Base anterior a la migración de datos institucionales.
				const basico: Record<string, unknown> = {}
				for (const clave of [
					'Nombre',
					'Ruc',
					'Email',
					'LogoUrl',
					'ColorPrimario',
					'ColorSecundario',
				]) {
					if (clave in cambios) basico[clave] = cambios[clave]
				}
				resultado = await supabase.from('Cooperativas').update(basico).eq('Id', id)
			}
			if (resultado.error) throw resultado.error
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo actualizar la identidad en Supabase.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Reemplaza solo grupos y buses de `cooperativaId`; respeta los demás. */
	async function sincronizarGruposYBuses(cooperativaId?: number | null): Promise<boolean> {
		const id = sincronizarCooperativa(cooperativaId)
		if (!id) return false

		loading.value = true
		error.value = ''
		try {
			const [gruposRes, busesRes] = await Promise.all([
				supabase.from('GruposBuses').select('*').eq('CooperativaId', id),
				supabase.from('Buses').select('*').eq('CooperativaId', id),
			])
			if (gruposRes.error) throw gruposRes.error
			if (busesRes.error) throw busesRes.error

			const grupos = (gruposRes.data ?? [])
				.map(mapearGrupo)
				.filter((grupo) => grupo.cooperativaId === id)
			const buses = (busesRes.data ?? [])
				.map(mapearBus)
				.filter((bus) => bus.cooperativaId === id)

			// Pinia desenvuelve los refs: se asigna directamente la propiedad.
			operacion.grupos = [
				...operacion.grupos.filter((grupo) => grupo.cooperativaId !== id),
				...grupos,
			]
			operacion.buses = [
				...operacion.buses.filter((bus) => bus.cooperativaId !== id),
				...buses,
			]
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo sincronizar la operación remota.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Reemplaza solo las frecuencias de `cooperativaId` con las reales de Supabase. */
	async function sincronizarFrecuencias(cooperativaId?: number | null): Promise<boolean> {
		const id = sincronizarCooperativa(cooperativaId)
		if (!id) return false

		loading.value = true
		error.value = ''
		try {
			const { data, error: err } = await supabase
				.from('Frecuencias')
				.select('*')
				.eq('CooperativaId', id)
			if (err) throw err

			const frecuencias = (data ?? [])
				.map(mapearFrecuencia)
				.filter((frecuencia) => frecuencia.cooperativaId === id)

			operacion.frecuencias = [
				...operacion.frecuencias.filter((frecuencia) => frecuencia.cooperativaId !== id),
				...frecuencias,
			]
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudieron sincronizar las frecuencias remotas.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Reemplaza solo las hojas automatizadas de `cooperativaId` con las reales de Supabase. */
	async function sincronizarHojasRuta(cooperativaId?: number | null): Promise<boolean> {
		const id = sincronizarCooperativa(cooperativaId)
		if (!id) return false

		loading.value = true
		error.value = ''
		try {
			const { data, error: err } = await supabase
				.from('HojasRutaAutomatizadas')
				.select('*')
				.eq('CooperativaId', id)
			if (err) throw err

			const filas = (data ?? []) as HojaAutomatizadaRow[]
			const ids = filas
				.map((fila) => aNumero(fila.Id ?? fila.id))
				.filter((valor) => valor > 0)
			let celdasFilas: CeldaHojaRutaRow[] = []
			if (ids.length) {
				const celdasRes = await supabase
					.from('CeldasHojaRuta')
					.select('*')
					.in('HojaRutaId', ids)
				if (celdasRes.error) throw celdasRes.error
				celdasFilas = (celdasRes.data ?? []) as CeldaHojaRutaRow[]
			}

			const hojas = filas.map((fila) => {
				const hojaId = aNumero(fila.Id ?? fila.id)
				return mapearHojaAutomatizada(
					fila,
					celdasFilas.filter(
						(celda) => aNumero(celda.HojaRutaId ?? celda.hoja_ruta_id) === hojaId,
					),
				)
			})
			operacion.hojas = [
				...operacion.hojas.filter((hoja) => hoja.cooperativaId !== id),
				...hojas,
			]
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudieron sincronizar las hojas de ruta remotas.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Inserta la hoja y todas sus celdas usando las columnas reales del esquema. */
	async function guardarHojaRemota(hoja: HojaRutaAutomatizada): Promise<boolean> {
		loading.value = true
		error.value = ''
		try {
			const { data, error: err } = await supabase
				.from('HojasRutaAutomatizadas')
				.insert([
					{
						Id: hoja.id,
						CooperativaId: hoja.cooperativaId,
						GrupoId: hoja.grupoId,
						FechaInicio: hoja.fechaInicio,
						Dias: hoja.dias,
						Estado: hoja.estado,
						CreadaPor: hoja.creadaPor ?? '',
					},
				])
				.select('Id')
				.single()
			if (err) throw err

			const hojaId = aNumero(data?.Id, hoja.id)
			if (!hoja.celdas.length) return true

			const { error: errCeldas } = await supabase
				.from('CeldasHojaRuta')
				.insert(hoja.celdas.map((celda) => filaCeldaHojaRuta(hojaId, celda)))
			if (errCeldas) throw errCeldas
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo guardar la hoja de ruta en Supabase.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Persiste el cambio de estado (Guardada/Publicada/Borrador) de una hoja. */
	async function actualizarEstadoHojaRemota(
		hojaId: number,
		estado: EstadoHojaAutomatizada,
	): Promise<boolean> {
		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('HojasRutaAutomatizadas')
				.update({ Estado: estado })
				.eq('Id', hojaId)
			if (err) throw err
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo actualizar el estado de la hoja en Supabase.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Persiste bus manual o inicio de frecuencia de una celda concreta. */
	async function actualizarCeldaRemota(
		hojaId: number,
		frecuenciaId: number,
		fecha: string,
		cambios: Partial<Pick<CeldaHojaRuta, 'busId' | 'manual' | 'descanso' | 'iniciada'>>,
	): Promise<boolean> {
		const valores: Record<string, unknown> = {}
		if (cambios.busId !== undefined) valores.BusId = cambios.busId
		if (cambios.manual !== undefined) valores.Manual = cambios.manual
		if (cambios.descanso !== undefined) valores.Descanso = cambios.descanso
		if (cambios.iniciada !== undefined) valores.Iniciada = cambios.iniciada
		if (!Object.keys(valores).length) return true

		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('CeldasHojaRuta')
				.update(valores)
				.eq('HojaRutaId', hojaId)
				.eq('FrecuenciaId', frecuenciaId)
				.eq('Fecha', fecha)
			if (err) throw err
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo actualizar la celda en Supabase.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** La cascade de CeldasHojaRuta elimina también las celdas de la hoja. */
	async function eliminarHojaRemota(hojaId: number): Promise<boolean> {
		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('HojasRutaAutomatizadas')
				.delete()
				.eq('Id', hojaId)
			if (err) throw err
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo eliminar la hoja en Supabase.'
			return false
		} finally {
			loading.value = false
		}
	}

	async function crearGrupoRemoto(
		cooperativaId: number,
		datos: DatosGrupoRemoto,
	): Promise<GrupoBus | null> {
		const id = sincronizarCooperativa(cooperativaId) ?? cooperativaId
		loading.value = true
		error.value = ''
		try {
			const { data, error: err } = await supabase
				.from('GruposBuses')
				.insert([
					{
						CooperativaId: id,
						Nombre: datos.nombre.trim(),
						Descripcion: datos.descripcion?.trim() || null,
						Color: datos.color || COLORES_GRUPO[0],
						Estado: datos.estado ?? 'Activo',
					},
				])
				.select()
				.single()
			if (err) throw err
			await sincronizarGruposYBuses(id)
			return data ? mapearGrupo(data) : null
		} catch (err: any) {
			error.value = err?.message || 'No se pudo crear el grupo remoto.'
			return null
		} finally {
			loading.value = false
		}
	}

	async function asignarBusAGrupoRemoto(
		busId: number,
		grupoId: number | null,
		cooperativaId?: number | null,
	): Promise<boolean> {
		const id =
			(typeof cooperativaId === 'number' && cooperativaId > 0 ? cooperativaId : null) ??
			operacion.buses.find((bus) => bus.id === busId)?.cooperativaId ??
			idDeSesion()
		if (!id) {
			error.value = 'No se pudo resolver la cooperativa del bus.'
			return false
		}

		if (grupoId !== null) {
			const grupo = operacion.grupos.find((item) => item.id === grupoId)
			if (!grupo || grupo.cooperativaId !== id) {
				error.value = 'El grupo seleccionado no pertenece a la cooperativa del bus.'
				return false
			}
		}

		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('Buses')
				.update({ GrupoId: grupoId })
				.eq('Id', busId)
			if (err) throw err
			await sincronizarGruposYBuses(id)
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo asignar el bus al grupo.'
			return false
		} finally {
			loading.value = false
		}
	}

	/** Persiste Frecuencias.GrupoId y refresca la lista de frecuencias de la cooperativa. */
	async function asignarFrecuenciaAGrupoRemoto(
		frecuenciaId: number,
		grupoId: number | null,
		cooperativaId?: number | null,
	): Promise<boolean> {
		const id =
			(typeof cooperativaId === 'number' && cooperativaId > 0 ? cooperativaId : null) ??
			operacion.frecuencias.find((frecuencia) => frecuencia.id === frecuenciaId)?.cooperativaId ??
			idDeSesion()
		if (!id) {
			error.value = 'No se pudo resolver la cooperativa de la frecuencia.'
			return false
		}

		if (grupoId !== null) {
			const grupo = operacion.grupos.find((item) => item.id === grupoId)
			if (!grupo || grupo.cooperativaId !== id) {
				error.value = 'El grupo seleccionado no pertenece a la cooperativa de la frecuencia.'
				return false
			}
		}

		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('Frecuencias')
				.update({ GrupoId: grupoId })
				.eq('Id', frecuenciaId)
			if (err) throw err
			await sincronizarFrecuencias(id)
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo asignar la frecuencia al grupo.'
			return false
		} finally {
			loading.value = false
		}
	}

	async function actualizarGrupoRemoto(
		id: number,
		cambios: Partial<GrupoBus>,
		cooperativaId?: number | null,
	): Promise<boolean> {
		const idCoop =
			(typeof cooperativaId === 'number' && cooperativaId > 0 ? cooperativaId : null) ??
			operacion.grupos.find((grupo) => grupo.id === id)?.cooperativaId ??
			idDeSesion()
		if (!idCoop) {
			error.value = 'No se pudo resolver la cooperativa del grupo.'
			return false
		}

		const datos: Record<string, unknown> = {}
		if (cambios.nombre !== undefined) datos.Nombre = cambios.nombre.trim()
		if (cambios.descripcion !== undefined) datos.Descripcion = cambios.descripcion.trim() || null
		if (cambios.color !== undefined) datos.Color = cambios.color
		if (cambios.estado !== undefined) datos.Estado = cambios.estado

		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('GruposBuses')
				.update(datos)
				.eq('Id', id)
			if (err) throw err
			await sincronizarGruposYBuses(idCoop)
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo actualizar el grupo.'
			return false
		} finally {
			loading.value = false
		}
	}

	async function eliminarGrupoRemoto(
		id: number,
		cooperativaId?: number | null,
	): Promise<boolean> {
		const idCoop =
			(typeof cooperativaId === 'number' && cooperativaId > 0 ? cooperativaId : null) ??
			operacion.grupos.find((grupo) => grupo.id === id)?.cooperativaId ??
			idDeSesion()
		if (!idCoop) {
			error.value = 'No se pudo resolver la cooperativa del grupo.'
			return false
		}

		const tieneBuses = operacion.buses.some(
			(bus) => bus.cooperativaId === idCoop && bus.grupoId === id,
		)
		if (tieneBuses) {
			error.value = 'No se puede eliminar un grupo con buses asignados.'
			return false
		}

		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase
				.from('GruposBuses')
				.delete()
				.eq('Id', id)
			if (err) throw err
			await sincronizarGruposYBuses(idCoop)
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo eliminar el grupo.'
			return false
		} finally {
			loading.value = false
		}
	}

	/**
	 * Cuenta en Supabase todo lo que apunta a la cooperativa. Se hacen consultas
	 * `head` para no traer filas; si alguna tabla aún no existe por una migración
	 * pendiente se cuenta como 0 y se sigue, para no bloquear la baja en una BD
	 * más antigua.
	 */
	async function consultarDependenciasCooperativa(
		id: number,
	): Promise<ResumenDependenciasCooperativa | null> {
		loading.value = true
		error.value = ''
		try {
			const contar = async (tabla: string): Promise<number> => {
				const { count, error: err } = await supabase
					.from(tabla)
					.select('*', { count: 'exact', head: true })
					.eq('CooperativaId', id)
				if (err) {
					const codigo = (err as { code?: string }).code
					if (codigo === '42P01') return 0
					throw err
				}
				return count ?? 0
			}

			const [buses, grupos, frecuencias, hojasRuta, usuarios] = await Promise.all([
				contar('Buses'),
				contar('GruposBuses'),
				contar('Frecuencias'),
				contar('HojasRutaAutomatizadas'),
				contar('Usuarios'),
			])
			return { buses, grupos, frecuencias, hojasRuta, usuarios }
		} catch (err: any) {
			error.value = err?.message || 'No se pudieron consultar las dependencias de la cooperativa.'
			return null
		} finally {
			loading.value = false
		}
	}

	/** Devuelve los motivos por los que NO se debe borrar la cooperativa. */
	function dependenciasBloqueantes(resumen: ResumenDependenciasCooperativa): string[] {
		const motivos: string[] = []
		if (resumen.buses > 0) motivos.push(`${resumen.buses} bus(es) registrado(s)`)
		if (resumen.grupos > 0) motivos.push(`${resumen.grupos} grupo(s) operativo(s)`)
		if (resumen.frecuencias > 0) motivos.push(`${resumen.frecuencias} frecuencia(s) activa(s)`)
		if (resumen.hojasRuta > 0) motivos.push(`${resumen.hojasRuta} hoja(s) de ruta`)
		return motivos
	}

	/** Borra la fila en Supabase. El store local se actualiza solo si esto funciona. */
	async function eliminarCooperativaRemota(id: number): Promise<boolean> {
		loading.value = true
		error.value = ''
		try {
			const { error: err } = await supabase.from('Cooperativas').delete().eq('Id', id)
			if (err) {
				const codigo = (err as { code?: string }).code
				if (codigo === '23503') {
					throw new Error(
						'Supabase rechazó la baja porque todavía hay registros asociados a esta cooperativa.',
					)
				}
				throw err
			}
			return true
		} catch (err: any) {
			error.value = err?.message || 'No se pudo eliminar la cooperativa en Supabase.'
			return false
		} finally {
			loading.value = false
		}
	}

	async function sincronizarHojasRutaPublicas(): Promise<boolean> {
		try {
			const { data, error: err } = await supabase
				.from('HojasRutaAutomatizadas')
				.select('*')
				.in('Estado', ['Publicada', 'Guardada'])
			if (err) return false

			const filas = (data ?? []) as HojaAutomatizadaRow[]
			if (!filas.length) return true

			const ids = filas
				.map((fila) => aNumero(fila.Id ?? fila.id))
				.filter((valor) => valor > 0)
			let celdasFilas: CeldaHojaRutaRow[] = []
			if (ids.length) {
				const celdasRes = await supabase
					.from('CeldasHojaRuta')
					.select('*')
					.in('HojaRutaId', ids)
				if (celdasRes.error) return false
				celdasFilas = (celdasRes.data ?? []) as CeldaHojaRutaRow[]
			}

			const hojasRemotas = filas.map((fila) => {
				const hojaId = aNumero(fila.Id ?? fila.id)
				return mapearHojaAutomatizada(
					fila,
					celdasFilas.filter(
						(celda) => aNumero(celda.HojaRutaId ?? celda.hoja_ruta_id) === hojaId,
					),
				)
			})
			const idsRemotos = new Set(hojasRemotas.map((h) => h.id))
			operacion.hojas = [
				...operacion.hojas.filter((hoja) => !idsRemotos.has(hoja.id)),
				...hojasRemotas,
			]
			return true
		} catch {
			return false
		}
	}

	function limpiarError() {
		error.value = ''
	}

	return {
		loading,
		error,
		sincronizarCooperativa,
		crearCooperativaRemota,
		sincronizarIdentidadCooperativa,
		actualizarIdentidadCooperativaRemoto,
		consultarDependenciasCooperativa,
		dependenciasBloqueantes,
		eliminarCooperativaRemota,
		sincronizarGruposYBuses,
		sincronizarFrecuencias,
		sincronizarHojasRuta,
		sincronizarHojasRutaPublicas,
		guardarHojaRemota,
		actualizarEstadoHojaRemota,
		actualizarCeldaRemota,
		eliminarHojaRemota,
		crearGrupoRemoto,
		asignarBusAGrupoRemoto,
		asignarFrecuenciaAGrupoRemoto,
		actualizarGrupoRemoto,
		eliminarGrupoRemoto,
		limpiarError,
	}
}
