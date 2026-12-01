import { getCurrentInstance, ref, onMounted } from "vue";
import type { Bus, EstructuraBus } from "../../Domain/Entities/Bus";
import type { EstadoBus } from "../../Domain/Constants/EstadosSistema";
import { esSuperAdmin } from "../../Domain/Constants/SuperAdmin";
import { useAuthStore } from "../Store/authStore";
import {
	CrearBus,
	type CrearBusInput,
} from "../../Application/UseCases/CrearBus";
import { ActualizarBus } from "../../Application/UseCases/BusUseCases";
import { ReportarIncidenteOperativo } from "../../Application/UseCases/ReportarIncidenteOperativo";
import {
	SupabaseBusRepository,
	type GrupoRemotoBus,
} from "../../Infrastructure/Repositories/SupabaseBusRepository";

export type { GrupoRemotoBus } from "../../Infrastructure/Repositories/SupabaseBusRepository";

const RUC_COOPERATIVA_DEMO = "1799999999001";

/** Normaliza cualquier error lanzado por repositorios o casos de uso. */
function mensajeError(error: unknown, porDefecto: string): string {
	return error instanceof Error && error.message ? error.message : porDefecto;
}

export interface GuardarBusInput {
	id: number;
	numero: string;
	placa: string;
	totalAsientos: number;
	estructura: EstructuraBus;
	estado?: EstadoBus;
	marcaChasis?: string;
	marcaCarroceria?: string;
	grupoId?: number | null;
	propietario?: string;
	plantillaId?: number | null;
}

export function useBuses() {
	const buses = ref<Bus[]>([]);
	const gruposRemotos = ref<GrupoRemotoBus[]>([]);
	const cooperativaResuelta = ref<number | null>(null);
	/** Último filtro aplicado: lo reutilizan las recargas internas (registrar/guardar). */
	const ultimoCooperativaId = ref<number | null>(null);
	const loading = ref(false);
	const error = ref("");

	const busRepo = new SupabaseBusRepository();

	const crearBusUseCase = new CrearBus(busRepo);
	const actualizarBusUseCase = new ActualizarBus(busRepo);
	const reportarIncidenteUseCase = new ReportarIncidenteOperativo(busRepo);

	const nuevoBus = ref<CrearBusInput>({
		cooperativaId: 1, // Asumimos ID 1 para la única cooperativa
		numero: "",
		placa: "",
		totalAsientos: 40,
		estructura: "UnPiso",
	});

	async function cargarBuses(cooperativaId?: number | null) {
		// `undefined` conserva el filtro anterior; `null` significa "todas".
		const id = cooperativaId === undefined ? ultimoCooperativaId.value : cooperativaId;
		ultimoCooperativaId.value = typeof id === "number" && id > 0 ? id : null;

		try {
			loading.value = true;
			error.value = "";
			if (id) {
				try {
					const propios = await busRepo.obtenerPorCooperativa(id);
					if (propios.length) {
						buses.value = propios;
						return;
					}
				} catch {
					// Repositorios antiguos o sin soporte de filtro: se filtra en memoria.
				}
			}

			const todos = await busRepo.obtenerTodos();
			if (!id) {
				buses.value = todos;
				return;
			}

			// La sesión puede traer el ID local 1 mientras los buses están en el
			// ID real de la cooperativa demo. Resolverlo por RUC evita una tabla
			// vacía aunque los buses sí existan en Supabase.
			const idsAceptados = new Set<number>([id]);
			if (id === 1 && cooperativaResuelta.value && cooperativaResuelta.value > 0) {
				idsAceptados.add(cooperativaResuelta.value);
			}
			buses.value = todos.filter((bus) => idsAceptados.has(bus.cooperativaId));
		} catch (err) {
			error.value = mensajeError(err, "Error al cargar los buses.");
		} finally {
			loading.value = false;
		}
	}

	/** Los grupos del ComboBox deben existir en Supabase: IDs locales rompen la FK. */
	async function cargarGruposRemotos(): Promise<void> {
		try {
			gruposRemotos.value = await busRepo.obtenerGrupos();
		} catch {
			gruposRemotos.value = [];
		}
	}

	/** Resuelve una cooperativa existente, incluso si el superadmin no tiene una asignada. */
	async function resolverCooperativa(idSesion?: number | null): Promise<number> {
		if (typeof idSesion === "number" && idSesion > 0) {
			cooperativaResuelta.value = idSesion;
			return idSesion;
		}
		try {
			const id = await busRepo.resolverCooperativaPorRuc(RUC_COOPERATIVA_DEMO);
			cooperativaResuelta.value = id ?? 1;
		} catch {
			cooperativaResuelta.value = 1;
		}
		return cooperativaResuelta.value ?? 1;
	}

	async function registrarBus(): Promise<boolean> {
		let creado = false;
		try {
			loading.value = true;
			error.value = "";
			await crearBusUseCase.ejecutar(nuevoBus.value);
			nuevoBus.value.numero = "";
			nuevoBus.value.placa = "";
			nuevoBus.value.estructura = "UnPiso";
			creado = true;
		} catch (err) {
			error.value = mensajeError(err, "Error al registrar el bus.");
		} finally {
			loading.value = false;
		}

		// Una recarga fallida no debe hacer creer que el bus no se registró.
		if (creado) await cargarBuses();
		return creado;
	}

	async function guardarBus(busData: GuardarBusInput): Promise<boolean> {
		try {
			loading.value = true;
			error.value = "";
			await actualizarBusUseCase.ejecutar(busData.id, {
				numero: busData.numero,
				placa: busData.placa,
				totalAsientos: busData.totalAsientos,
				estructura: busData.estructura,
				...(busData.estado ? { estado: busData.estado } : {}),
				...(busData.marcaChasis !== undefined ? { marcaChasis: busData.marcaChasis } : {}),
				...(busData.marcaCarroceria !== undefined
					? { marcaCarroceria: busData.marcaCarroceria }
					: {}),
				...(busData.grupoId !== undefined ? { grupoId: busData.grupoId } : {}),
				...(busData.propietario !== undefined ? { propietario: busData.propietario } : {}),
				...(busData.plantillaId !== undefined ? { plantillaId: busData.plantillaId } : {}),
			});
			await cargarBuses();
			return true;
		} catch (err) {
			error.value = mensajeError(err, "Error al actualizar el bus.");
			return false;
		} finally {
			loading.value = false;
		}
	}

	async function reportarIncidenteYRefrescar(
		busId: number,
		replacementId: number | undefined,
		motivo: string,
		descripcion: string,
	) {
		try {
			loading.value = true;
			error.value = "";
			const bus = await busRepo.obtenerPorId(busId);
			if (!bus) {
				throw new Error("Bus no encontrado");
			}

			let replacementBusNumero: string | null = null;
			if (replacementId) {
				const busReemplazo = await busRepo.obtenerPorId(replacementId);
				if (busReemplazo) {
					replacementBusNumero = busReemplazo.numero;
				}
			}

			await reportarIncidenteUseCase.ejecutar({
				cooperativaId: bus.cooperativaId,
				busNumero: bus.numero,
				motivo,
				descripcion,
				fechaIncidente: new Date().toISOString().split("T")[0],
				replacementBusNumero,
				reportadoPor: null,
			});

			await cargarBuses();
		} catch (err) {
			error.value = mensajeError(err, "Error al reportar el incidente.");
			throw err; // Re-throw to handle in UI if needed
		} finally {
			loading.value = false;
		}
	}

	function limpiarError() {
		error.value = "";
	}

	onMounted(() => {
		// En pruebas sin Pinia se mantiene el comportamiento histórico (todos).
		const hayPinia = Boolean(getCurrentInstance()?.appContext.config.globalProperties.$pinia);
		if (!hayPinia) {
			void cargarBuses();
			return;
		}
		const auth = useAuthStore();
		const id = auth.user?.cooperativaId;
		const filtro =
			!esSuperAdmin(auth.user?.email) && typeof id === "number" && id > 0 ? id : undefined;
		void cargarBuses(filtro);
	});

	return {
		buses,
		nuevoBus,
		gruposRemotos,
		cooperativaResuelta,
		loading,
		error,
		cargarBuses,
		cargarGruposRemotos,
		resolverCooperativa,
		registrarBus,
		guardarBus,
		reportarIncidenteYRefrescar,
		limpiarError,
	};
}