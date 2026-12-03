# Acta de cambios ITIL iniciales

Proyecto: **Boletería Front — Manejo II Parcial**
Fecha: 2026-11-28
Alcance: registro documental de los 11 cambios iniciales solicitados en la revisión.
Responsables: equipo de desarrollo (grupo 4). Aprobador: Ingeniero de la materia.

## Criterio de clasificación

- **Normal**: cambio planificado, de bajo riesgo, sin impacto en disponibilidad ni en datos existentes.
- **Estándar**: cambio planificado que sigue un procedimiento conocido y requiere validación funcional antes de aplicarse.
- **Emergencia**: corrección urgente de un defecto visible o inconsistencia detectada en la revisión, que se aplica fuera del ciclo normal.

> Nota: esta acta es documental. No se agregaron registros seed a la base de datos ni se modificó el panel de cambios; la infraestructura existente (`Cambios`, `SupabaseCambiosRepository`) queda intacta.

## Resumen

| Tipo | Cantidad | IDs |
|---|---:|---|
| Normal | 4 | CHG-001, CHG-002, CHG-003, CHG-004 |
| Estándar | 4 | CHG-005, CHG-006, CHG-007, CHG-008 |
| Emergencia | 3 | CHG-009, CHG-010, CHG-011 |
| **Total** | **11** | |

## Detalle de cambios

### CHG-001 — Normal
**Título:** Organización del menú lateral por rol.
**Motivo:** Evitar que un perfil vea módulos que no le corresponden.
**Descripción:** Se separaron los menús de superadmin, cooperativa, oficinista, chofer y cliente; se eliminó “Programación de rutas” del oficinista y se dejó “Hojas de Ruta”.
**Impacto:** Bajo. Solo presentación y navegación.
**Validación:** Pruebas de rutas y de menú por rol (`Router/index.test.ts`, `AppLayout.test.ts`).
**Estado:** Aplicado.

### CHG-002 — Normal
**Título:** Plantillas base de asientos reutilizables.
**Motivo:** Reducir el trabajo manual al registrar buses.
**Descripción:** Se agregaron “Sin baño”, “Con baño al fondo” y “Puerta al medio” además de las plantillas de 1 y 2 pisos, con selector en alta y edición de bus.
**Impacto:** Bajo. Datos de catálogo local y remoto.
**Validación:** Pruebas de `operacionStore`, `BusesAdmin`, `EditarBusModal` y `PlantillasAsientos`.
**Estado:** Aplicado.

### CHG-003 — Normal
**Título:** Catálogos globales de marcas y ubicaciones.
**Motivo:** Estandarizar chasis, carrocería, provincias y cantones.
**Descripción:** El superadmin gestiona marcas de chasis/carrocería y provincias/cantones con precarga de Ecuador; los combos de buses y frecuencias consumen esos catálogos.
**Impacto:** Bajo. Catálogos administrativos.
**Validación:** Pruebas de `CatalogosGlobales`, `BusesAdmin` y `ModalCrearFrecuencia`.
**Estado:** Aplicado.

### CHG-004 — Normal
**Título:** Documentación del checklist maestro.
**Motivo:** Tener trazabilidad de los requisitos del ingeniero frente al código.
**Descripción:** Se creó `CHECKLIST_INGENIERO.md` con 39 ítems consolidados, estados DONE/PARCIAL/PENDING/CONFLICTO y decisiones pendientes.
**Impacto:** Ninguno sobre el sistema en ejecución.
**Validación:** Revisión documental.
**Estado:** Aplicado.

### CHG-005 — Estándar
**Título:** Un solo grupo por bus y por frecuencia.
**Motivo:** Evitar mezclar rutas y buses entre grupos de la cooperativa.
**Descripción:** El grupo pasó a ser obligatorio en alta de buses; la edición permite cambiarlo dentro de la cooperativa; las asignaciones remotas rechazan grupos de otra cooperativa.
**Impacto:** Medio. Afecta alta/edición de buses y asignación de frecuencias.
**Validación:** Pruebas de `BusesAdmin`, `EditarBusModal`, `useBuses` y `useOperacionRemota`.
**Estado:** Aplicado.

### CHG-006 — Estándar
**Título:** Buscador “Provincia - Cantón” en frecuencias.
**Motivo:** Eliminar ambigüedades por mayúsculas, tildes o cantones repetidos.
**Descripción:** Se incorporó `ComboBoxUbicacion.vue` con filtrado por texto para origen, destino y paradas; se ocultó el código interno de frecuencia.
**Impacto:** Medio. Cambia el formulario de frecuencias.
**Validación:** Pruebas de `ModalCrearFrecuencia`, `FrecuenciasAdmin` y `ComboBoxUbicacion`.
**Estado:** Aplicado.

### CHG-007 — Estándar
**Título:** Activación de frecuencias según servicio.
**Motivo:** Cumplir la regla de que una frecuencia con paradas no se venda antes de tenerlas configuradas.
**Descripción:** Servicio directo nace activo; servicio con paradas nace inactivo y se activa automáticamente cuando las paradas están en orden. Se documentó la regla de una frecuencia por día y un bus por día.
**Impacto:** Medio. Afecta el estado inicial de la frecuencia.
**Validación:** Pruebas de `CrearFrecuencia`, `GestionarFrecuencias`, `useFrecuencias` y `validacionProgramacionDiaria`.
**Estado:** Aplicado.

### CHG-008 — Estándar
**Título:** Publicidad de frecuencias por cupo.
**Motivo:** Permitir que las cooperativas destaquen frecuencias recurrentes sin cobro real.
**Descripción:** El superadmin fija el cupo por cooperativa; la cooperativa marca estrellitas hasta agotarlo; la portada y la búsqueda muestran las frecuencias destacadas. Incluye migración idempotente.
**Impacto:** Medio. Nueva tabla, nuevo composable y dos vistas.
**Validación:** Pruebas de `SupabasePublicidadesRepository`, `usePublicidades`, `PublicidadFrecuencias`, `Inicio` y `BuscarRutas`.
**Estado:** Aplicado.

### CHG-009 — Emergencia
**Título:** Corrección del gate de compra.
**Motivo:** El sistema permitía comprar con hoja en estado `Guardada`, aunque la regla acordada es solo `Publicada`.
**Descripción:** `ventaHabilitada()` exige estado `Publicada`; se actualizaron textos de la hoja de ruta y las pruebas del flujo Borrador → Guardada → Publicada.
**Impacto:** Alto. Bloquea ventas no autorizadas hasta publicar.
**Validación:** Pruebas de `operacionStore` y `HojaRutaAutomatizada`.
**Estado:** Aplicado.

### CHG-010 — Emergencia
**Título:** Unificación del cálculo de recargo por tipo de asiento.
**Motivo:** El precio del asiento se calculaba de dos formas distintas en la store y en `ResolverPrecioAsiento`.
**Descripción:** Se unificó a `costoBaseFrecuencia * (1 + recargoPorcentaje / 100)`, con Normal siempre en 0% y no editable/eliminable.
**Impacto:** Alto. Afecta la tarifa final del boleto.
**Validación:** Pruebas de `ResolverPrecioAsiento`, `TiposAsientos`, `operacionStore` y flujo de compra.
**Estado:** Aplicado.

### CHG-011 — Emergencia
**Título:** Ortografía de estados visibles al cliente.
**Motivo:** Textos sin tilde y valores inconsistentes en la UI (“Proceso de validacion”, “Exito”).
**Descripción:** Se corrigió la redacción visible y se usa la constante `PROCESO_VALIDACION` al generar boletos por transferencia. Los valores guardados en auditoría se mantienen por compatibilidad.
**Impacto:** Medio. Solo presentación y generación de estado de boleto.
**Validación:** Pruebas de `BuscarRutas` y `Reportes`.
**Estado:** Aplicado.

## Cierre

Los 11 cambios quedan documentados y verificados con `tsc`, Vitest y build. No se incluyeron cambios de correo/envío de boletos por acuerdo previo. Los cambios que la defensa agregue se registrarán como CHG-012 en adelante.
