# Checklist de cambios solicitados por el Ingeniero

Estado auditado y actualizado al 2026-11-29 después de cerrar los puntos pendientes y parciales e incorporar el historial de ventas del oficinista. Los ítems repetidos en el correo se consolidaron en una sola entrada.

## Leyenda

- `[x]` **DONE**: implementado y verificado en código/tests.
- `[~]` **PARCIAL**: existe parte de la funcionalidad, pero falta un ajuste o decisión.
- `[ ]` **PENDING**: no implementado.
- `[!]` **CONFLICTO**: requería decisión; se resolvió y quedó registrado abajo.

---

## A. Solicitados a todos los grupos

- [x] **A1. Organización del contenido y experiencia de usuario.** Jerarquía visual, títulos por cuenta, skeletons y estados vacíos/error (`Inicio.vue`, `AppLayout.vue`, `BuscarRutas.vue`); menú estrictamente por rol y vistas nuevas con estados de carga.
- [x] **A2. Redacción y ortografía.** Se corrigieron “Publicada ·Visible”, “Proceso de validacion” y “Exito” visible; se usa `PROCESO_VALIDACION` desde constantes. Los valores guardados en auditoría (`Exito`) se conservan por compatibilidad con BD/tests.
- [x] **A3. Validaciones de toda la aplicación.** Validaciones reforzadas en `GruposBuses`, `TiposAsientos`, `CatalogosGlobales`, `PerfilCooperativa` y `MetodosPago`; se conservan los composables de correo, contraseña, cédula, frecuencias, buses, paradas e incidentes. El editor de plantillas mantiene nombre obligatorio y renumeración.
- [x] **A4. Sección de chofer, historial de viajes y hoja de ruta del pasajero.** `MisRutas.vue`, `ValidarQR.vue`, nuevas `HistorialViajes.vue` y `HojaRutaPasajero.vue`, con rutas `/chofer/historial-viajes` y `/cliente/hoja-ruta` y accesos en menú/perfil.
- [x] **A5. Frecuencias destacadas con publicidad.** Cupo fijado por superadmin en `CooperativasAdmin.vue`, estrellitas en `PublicidadFrecuencias.vue`, límite validado en `usePublicidades`, migración `20261128_publicidades.sql`, sección en `Inicio.vue` y badge en `BuscarRutas.vue`. Sin cobro real, por decisión.
- [x] **A6. ITIL: 11 cambios iniciales normal/estándar/emergencia.** Acta creada en `docs/cambios-itil-iniciales.md` con 4 Normales, 4 Estándar y 3 Emergencia. Entrega documental, por decisión; no se agregaron seeds.

---

## B. Menú, roles y permisos

- [x] **B1. Menú estrictamente por rol.** Superadmin ve cooperativas, marcas, ubicaciones, usuarios y reportes; se ocultó Dashboard para el administrador de cooperativa y se impedió el acceso directo por guard. El superadmin conserva Dashboard por decisión implícita en la revisión.
- [x] **B2. Superadmin = administración global; crea cooperativas y su usuario principal.** `CooperativasAdmin.vue`, `useRegistroCooperativa.ts`, `/admin/cooperativas`.
- [x] **B3. Cooperativa crea oficinistas, choferes y clientes.** `Usuarios.vue` habilitó el rol `cliente` con `CooperativaId`; sigue sin poder crear cooperativas ni catálogos globales.
- [x] **B4. Reportes.** Decisión confirmada: se mantiene solo para Admin + Superadmin; no se agregó auditoría al oficinista. Se conserva el texto “Auditoría y Reportes” del tile del dashboard como etiqueta histórica.
- [x] **B5. Quitar “Programación de rutas” del oficinista y dejar “Hojas de Ruta”.** Menú y guard actualizados; cubierto por `AppLayout.test.ts`.

---

## C. White-label y catálogos del superadmin

- [x] **C1. Logo y colores de cooperativa en cooperativa, oficinista y chofer.** `themeStore.ts`, `useVistaTema.ts`, `AppLayout.vue`, `PerfilCooperativa.vue`; primario en menú lateral y secundario en textos/botones.
- [x] **C2. CRUD de marcas de chasis y carrocería.** `CatalogosGlobales.vue`, `SupabaseCatalogosRepository.ts`, `useCatalogosGlobales.ts`.
- [x] **C3. CRUD de provincias/cantones con datos precargados de Ecuador.** `src/Domain/Data/ecuador.json` y seed en `supabase/schema.sql`.

---

## D. Grupos, buses, plantillas y tipos de asiento

- [x] **D1. Un solo grupo por bus y por frecuencia.** Grupo obligatorio en alta de buses; edición restringida a la cooperativa; `asignarBusAGrupoRemoto` y `asignarFrecuenciaAGrupoRemoto` rechazan grupos de otra cooperativa.
- [x] **D2. Más datos al registrar bus.** Alta y edición cubren número, placa, capacidad, grupo, chasis, carrocería, propietario/socio, año, foto y plantilla; persistencia ampliada en `GuardarBusInput`, `useBuses.ts` y `SupabaseBusRepository.actualizar`.
- [x] **D3. Catálogos de marcas usados como combo box en buses.** `BusesAdmin.vue` y `EditarBusModal.vue` consumen catálogos globales y de la cooperativa.
- [x] **D4. Plantillas base y selector de plantilla al crear/editar bus.** Plantillas “Sin baño”, “Con baño al fondo” y “Puerta al medio” agregadas al seed global; selector en alta y edición.
- [x] **D5. Editor interactivo con recálculo de numeración.** Pinceles, espacios vacíos, mover puerta, renumeración automática y botón exacto “Renumerar todos los asientos”; sin campo manual de número. Modal compacto de 2 columnas con celdas `h-7 sm:h-8`, `gap-1` y `max-w-sm`.
- [x] **D6. Tipos de asiento con porcentaje; Normal no editable.** Pricing unificado a `costoBaseFrecuencia * (1 + recargoPorcentaje / 100)` en `ResolverPrecioAsiento`; Normal sigue en 0%, no editable ni eliminable.
- [x] **D7. Una frecuencia por día y un bus por día.** Validación documentada en `validacionProgramacionDiaria.ts` con pruebas; el store mantiene la regla de un bus por día por frecuencia.

---

## E. Frecuencias y paradas

- [x] **E1. ComboBox buscador “Provincia - Cantón”.** `ComboBoxUbicacion.vue` filtra por texto, tildes y mayúsculas; se usa en origen, destino y paradas.
- [x] **E2. Código de frecuencia eliminado de la vista.** Generación interna `FR-001…` conservada; campo retirado del modal y de los tests. Se mantienen Resolución, Hora, Código ANT, Días, Grupo y Costo base.
- [x] **E3. Campos obligatorios de frecuencia.** Validación presente para resolución, hora, agencia, días, grupo, costo base y orden de paradas.
- [x] **E4. Estado según servicio.** Directa nace activa; con paradas nace inactiva y se activa al configurarlas en orden (`CrearFrecuencia`, `GestionarFrecuencias`, `useFrecuencias`).

---

## F. Hoja de ruta y chofer

- [x] **F1. Generación desde tabla.** Combo de grupo, calendario de inicio y botón “Generar borrador”.
- [x] **F2. Matriz con rotación diagonal.** Fila `Origen - destino - hora`, columnas de fechas y combo editable de buses; rotación real probada en `operacionStore.test.ts`.
- [x] **F3. Regla N + 2.** `operacionStore.ts` exige `activas + 2` buses y reserva 2 días de descanso diario.
- [x] **F4. Reemplazo rápido e incidentes informativos.** Se cambia el bus desde la matriz, los incidentes no alteran la hoja y el chofer ve el historial en `HistorialViajes.vue`.
- [x] **F5. Solo Publicada habilita compra.** `ventaHabilitada()` exige `Publicada`; Borrador y Guardada bloquean; textos y tests actualizados.
- [x] **F6. Botón “Iniciar” solo en chofer.** Ausente en la hoja administrativa; presente en `MisRutas.vue` y `ValidarQR.vue`.

---

## G. Venta, cliente y pagos

- [x] **G1. Buscador público con 4 campos obligatorios.** Origen, destino, fecha y cantidad de pasajeros en `/buscar`, sin login previo.
- [x] **G2. Disponibilidad suficiente/exacta.** `rutasDisponibles.ts` usa `===` sobre asientos libres; no se dividen buses ni se ofrecen menos asientos.
- [x] **G3. Tarjeta con datos esenciales y “Ver más”.** Horas, origen→destino, precio, cooperativa y detalle con foto/marca en `BuscarRutas.vue`.
- [x] **G4. Límite de asientos seleccionados.** `useSeleccionCompra` aplica `maxSeleccion`.
- [x] **G5. Login/registro antes de confirmar.** Guard de ruta y redirección preservando filtros.
- [x] **G6. Venta en ventanilla con cédula primero.** `VentaBoletos.vue` precarga y autocompleta por cédula.
- [x] **G7. Checkbox por asiento “Utilizar los datos de mi cuenta”.** Presente en el flujo de compra con texto “Usar mis datos de cuenta para el asiento”; se alineó la redacción visible del estado de transferencia.
- [x] **G8. Pago por transferencia bancaria.** Implementado, queda pendiente y es aprobado por el oficinista en `AprobarPago.vue`. Tarjeta y efectivo permanecen como métodos adicionales por decisión implícita de no excluirlos.
- [x] **G9. Historial de ventas del oficinista.** Vista `/oficinista/historial-ventas` con búsqueda libre (venta, cédula, pasajero, ruta, código de boleto), rango Desde/Hasta, filtros de estado y método de pago, paginación y detalle expandible de pasajeros. Contrato de solo lectura `IVentaHistorialRepository`, inyectable en `useHistorialVentas`; filtrado por `cooperativaId` de la sesión; accesos en menú y perfil para oficinista y encargado.

---

## Decisiones cerradas

1. **Reportes:** solo Admin + Superadmin; no se agregó auditoría a oficinista.
2. **Gate de compra:** solo `Publicada`.
3. **Publicidad:** cupo y pago registrado, sin cobro real ni pasarela.
4. **ITIL:** documento Markdown con 11 cambios; sin seed SQL.
5. **Transferencia:** obligatoria como método implementado, no exclusiva.
6. **Chofer/cliente:** vistas nuevas para historial y hoja de ruta del pasajero.
7. **Historial de ventas:** solo lectura para oficinista/encargado, limitado a la cooperativa de la sesión; no modifica el flujo de venta ni `IVentaRepository`.

## Estado de verificación

- `npx tsc --noEmit`: OK.
- `npx vitest run`: 151 archivos, 1283 pruebas, todas pasan.
- `npm run build`: OK (solo aviso informativo `PLUGIN_TIMINGS` de Vite).
- Sin commit: todo permanece en el working tree.
- Correo/envío de boletos: **pendiente por acuerdo**; no se implementó.
