/**
 * useRegistroCooperativa.ts - Alta atómica del superadmin.
 *
 * El wizard crea primero la cooperativa en Supabase para obtener su Id real
 * (Usuarios.CooperativaId tiene llave foránea a Cooperativas.Id) y después da de
 * alta al usuario administrador con contraseña en Supabase Auth.
 *
 * Si el alta del usuario falla después de crear la cooperativa, se conserva el
 * Id pendiente para que un reintento no intente insertar una cooperativa duplicada.
 */

import { ref, type Ref } from 'vue'
import {
	CrearUsuario,
	crearUsuarioUseCase,
} from '../../Application/UseCases/CrearUsuario'
import { RolUsuario } from '../../Domain/Constants/EstadosSistema'
import type { CooperativaOperativa } from '../../Domain/Entities/Operacion'
import { useOperacionStore } from '../Store/operacionStore'
import {
	useOperacionRemota,
	type DatosCooperativaRemota,
} from './useOperacionRemota'

export interface DatosRegistroCooperativa extends DatosCooperativaRemota {
	logoUrl?: string
}

export interface DatosAdminCooperativa {
	nombres: string
	apellidos: string
	cedula: string
	email: string
	password: string
}

interface RemotoCooperativa {
	crearCooperativaRemota: (datos: DatosCooperativaRemota) => Promise<number | null>
	error?: Ref<string>
}

interface StoreOperacion {
	obtenerCooperativa: (id: number) => CooperativaOperativa | undefined
	crearCooperativa: (datos: Omit<CooperativaOperativa, 'id' | 'createdAt' | 'estado'> & {
		id?: number
		estado?: CooperativaOperativa['estado']
	}) => CooperativaOperativa
}

export function useRegistroCooperativa(
	crearUsuarioService: Pick<CrearUsuario, 'ejecutar'> = crearUsuarioUseCase,
	operacion: StoreOperacion = useOperacionStore(),
	remoto: RemotoCooperativa = useOperacionRemota(),
) {
	const registrando = ref(false)
	const error = ref('')
	const cooperativaPendiente = ref<CooperativaOperativa | null>(null)

	async function registrarCooperativa(
		datos: DatosRegistroCooperativa,
		admin: DatosAdminCooperativa,
	): Promise<CooperativaOperativa | null> {
		registrando.value = true
		error.value = ''

		try {
			let cooperativa = cooperativaPendiente.value

			if (!cooperativa) {
				const idRemoto = await remoto.crearCooperativaRemota(datos)
				if (!idRemoto) {
					error.value =
						remoto.error?.value || 'No se pudo crear la cooperativa en Supabase.'
					return null
				}

				cooperativa =
					operacion.obtenerCooperativa(idRemoto) ??
					operacion.crearCooperativa({
						nombre: datos.nombre.trim(),
						ruc: datos.ruc.replace(/\D/g, ''),
						telefono: datos.telefono?.trim() ?? '',
						direccion: datos.direccion?.trim() ?? '',
						email: datos.email?.trim() ?? '',
						logoUrl: datos.logoUrl ?? '',
						colorPrimario: datos.colorPrimario ?? '#1e40af',
						colorSecundario: datos.colorSecundario ?? '#3b82f6',
						id: idRemoto,
					})
				cooperativaPendiente.value = cooperativa
			}

			await crearUsuarioService.ejecutar({
				email: admin.email.trim(),
				cedula: admin.cedula.replace(/\D/g, ''),
				nombres: admin.nombres.trim(),
				apellidos: admin.apellidos.trim(),
				rol: RolUsuario.ADMIN,
				password: admin.password,
				cooperativaId: cooperativa.id,
			})

			cooperativaPendiente.value = null
			return cooperativa
		} catch (err: unknown) {
			error.value =
				err instanceof Error ? err.message : 'No se pudo completar el registro.'
			return null
		} finally {
			registrando.value = false
		}
	}

	function descartarPendiente(): void {
		cooperativaPendiente.value = null
	}

	return {
		registrando,
		error,
		cooperativaPendiente,
		registrarCooperativa,
		descartarPendiente,
	}
}
