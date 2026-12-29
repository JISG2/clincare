# MVP Funcional — Sistema de Gestión Odontológica (Dental SaaS)

**Versión:** 0.1 — Alcance inicial  
**Objetivo:** Definir el alcance funcional de un MVP comercializable para consultorios odontológicos, con una base modular que pueda evolucionar a otras profesiones de salud afines.

---

## 1. Objetivos y principios del MVP

### Objetivos
- Administrar pacientes y su información clínica.
- Gestionar agenda, citas y atención.
- Registrar historia clínica odontológica y odontograma.
- Crear planes de tratamiento y dar seguimiento.
- Cobrar, registrar pagos y consultar saldos.
- Generar documentos clínicos básicos.
- Administrar usuarios, permisos y configuración de consultorio.
- Proporcionar indicadores operativos básicos.

### Principios
- **Web responsive:** usable en computadora, tablet y teléfono.
- **Multi-tenant desde el inicio:** cada organización/consultorio tiene aislamiento de datos.
- **Monolito modular:** módulos con límites claros; no microservicios para el MVP.
- **Configurabilidad:** catálogos y precios configurables por clínica.
- **Trazabilidad clínica:** las modificaciones relevantes deben registrar autor, fecha y contexto.
- **Privacidad por diseño:** minimizar acceso y exposición de datos clínicos.
- **Usabilidad:** optimizar tareas frecuentes y minimizar pasos.

### Fuera del alcance inicial
- Aplicación móvil nativa.
- Portal completo del paciente.
- Inteligencia artificial clínica.
- Integración con equipos de imagenología o DICOM.
- Integración avanzada con laboratorios dentales.
- Gestión avanzada de ortodoncia.
- Multi-sucursal con consolidación compleja.
- Contabilidad fiscal completa o ERP.
- Facturación electrónica CFDI integrada, salvo que se decida expresamente como requisito MVP.
- Marketing automatizado y campañas masivas.

---

## 2. Dashboard

### Objetivo
Mostrar una vista rápida de la operación diaria y permitir acceso directo a tareas frecuentes.

### Funcionalidades MVP
- Resumen de citas del día:
  - Total.
  - Confirmadas.
  - Pendientes.
  - Completadas.
  - Canceladas.
  - No asistió.
- Próximas citas y acceso al detalle.
- Pacientes en espera o marcados como llegados.
- Indicador de pacientes nuevos del período.
- Resumen de cobros del día y mes (según permisos).
- Saldos pendientes relevantes.
- Tratamientos en curso y/o pendientes de seguimiento.
- Atajos para:
  - Registrar paciente.
  - Agendar cita.
  - Registrar cobro.
  - Abrir agenda.

### Reglas
- Los indicadores respetan la clínica/tenant y los permisos del usuario.
- El usuario puede seleccionar un período cuando el indicador lo permita.
- No se muestran datos clínicos sensibles innecesarios en el panel general.

### No incluido
- Analítica avanzada, proyecciones o personalización drag-and-drop de widgets.

---

## 3. Gestión de pacientes

### Objetivo
Mantener un registro centralizado de pacientes y permitir acceder a su historial administrativo y clínico.

### Funcionalidades MVP
- Crear, consultar y editar pacientes.
- Campos mínimos:
  - Nombre(s) y apellidos.
  - Fecha de nacimiento.
  - Sexo, si se requiere para el contexto clínico.
  - Teléfono.
  - Correo electrónico, opcional.
  - Dirección, opcional.
  - Contacto de emergencia, opcional.
  - Tutor/responsable, para menores o pacientes dependientes.
  - Notas administrativas.
- Identificador interno único del paciente.
- Estado: activo/inactivo.
- Búsqueda por nombre, teléfono o identificador.
- Listado paginado y filtros básicos.
- Vista resumen del paciente.
- Historial de citas.
- Historial de planes de tratamiento.
- Historial de pagos y saldo.
- Acceso a expediente, documentos y odontograma.
- Aviso de posibles duplicados al registrar, basado en coincidencias razonables (p. ej., nombre y teléfono); no fusionar automáticamente.
- Proceso controlado de fusión de duplicados, opcional si se logra implementar con seguridad en MVP.

### Reglas
- El registro del paciente no debe borrarse físicamente cuando existan registros clínicos, citas o pagos asociados; debe poder desactivarse y conservar trazabilidad.
- Los datos de menores deben permitir registrar responsable/tutor.
- Los datos visibles dependen del rol y de la clínica.
- La búsqueda no debe exponer pacientes de otros tenants.

### No incluido
- CRM avanzado, segmentación comercial sofisticada o importaciones masivas complejas.

---

## 4. Expediente clínico odontológico

### Objetivo
Registrar y consultar de manera ordenada la información clínica del paciente.

### Funcionalidades MVP

#### 4.1 Historia clínica
- Formulario configurable en secciones básicas:
  - Motivo de consulta.
  - Antecedentes médicos relevantes.
  - Antecedentes odontológicos.
  - Alergias.
  - Medicamentos actuales.
  - Enfermedades y condiciones relevantes.
  - Antecedentes quirúrgicos.
  - Hábitos relevantes.
- Indicador de información incompleta.
- Fecha de actualización y autor.
- Revisión/confirmación de la historia clínica en una consulta.

#### 4.2 Consulta / nota clínica
- Crear nota asociada a una cita o consulta.
- Registrar:
  - Motivo de atención.
  - Exploración/observaciones.
  - Diagnóstico o impresión diagnóstica.
  - Procedimientos realizados.
  - Plan o indicaciones.
  - Evolución.
  - Profesional responsable.
  - Fecha y hora.
- Adjuntar archivos, si la funcionalidad de documentos está habilitada.
- Estado de nota: borrador y finalizada.
- Identificar claramente las notas finalizadas.

#### 4.3 Historial clínico
- Lista cronológica de consultas y notas.
- Acceso a diagnósticos, procedimientos, planes y archivos vinculados.
- Filtros básicos por fecha y profesional.

### Reglas
- Una nota finalizada no debe sobrescribirse silenciosamente.
- Correcciones a notas finalizadas deben conservar el contenido previo, autor, fecha, motivo de corrección y nueva versión o nota complementaria.
- Registrar eventos de consulta y cambios clínicos en auditoría.
- El expediente debe ser accesible solo a usuarios autorizados.

### No incluido
- Receta electrónica con validaciones avanzadas.
- Codificación clínica extensa y reglas automatizadas.
- Asistente de IA para redacción.

---

## 5. Odontograma interactivo

### Objetivo
Representar visualmente el estado dental y registrar condiciones y tratamientos por pieza dental.

### Funcionalidades MVP
- Vista de dentición permanente y temporal (al menos seleccionar la dentición correspondiente).
- Representación gráfica de piezas dentales.
- Selección de pieza dental.
- Registro de condición por diente y, cuando corresponda, por superficie.
- Catálogo inicial de condiciones configurable o predefinido, por ejemplo:
  - Caries.
  - Restauración.
  - Ausencia dental.
  - Corona.
  - Endodoncia.
  - Extracción indicada o realizada.
  - Sellador.
  - Otros, con descripción.
- Selección de superficies dentales cuando el tipo de condición lo requiera.
- Visualización diferenciada de condiciones y tratamientos planificados/realizados.
- Leyenda de colores y símbolos.
- Registro de autor y fecha del evento.
- Historial por pieza dental.
- Vinculación de elementos del odontograma a diagnóstico y/o plan de tratamiento.
- Guardar y consultar versiones o estados del odontograma por fecha.

### Reglas
- El odontograma debe conservar el historial; no sustituir estados previos sin trazabilidad.
- La interfaz debe distinguir claramente condición observada, tratamiento propuesto y tratamiento realizado.
- Los símbolos y colores deben estar documentados y ser configurables en la medida razonable.
- Los registros clínicos deben poder corregirse con trazabilidad.

### No incluido
- Odontograma 3D.
- Detección automática por IA a partir de radiografías.
- Integración con software de imagenología.

---

## 6. Agenda y citas

### Objetivo
Organizar la disponibilidad del profesional y gestionar el ciclo de la cita.

### Funcionalidades MVP
- Vistas diaria y semanal; vista mensual opcional.
- Crear cita desde agenda o desde paciente.
- Seleccionar paciente, profesional, fecha, hora, duración y motivo/procedimiento previsto.
- Configuración de horarios de atención por profesional.
- Configuración de duración predeterminada de citas.
- Bloqueo de horario (descanso, reunión, ausencia).
- Reprogramar cita.
- Cancelar cita con motivo opcional.
- Estados:
  - Agendada.
  - Confirmada.
  - Llegó / en espera.
  - En consulta.
  - Completada.
  - Cancelada.
  - No asistió.
- Filtro por profesional.
- Búsqueda de paciente.
- Vista de citas del paciente.
- Registro de llegada.
- Lista de espera básica (paciente, disponibilidad preferida y contacto) o dejarla para fase posterior.
- Notas administrativas de la cita.
- Prevención de conflictos de horario del mismo profesional; configurable si se permite solapamiento por recurso.

### Reglas
- Las citas deben estar vinculadas a tenant, paciente y profesional.
- Los cambios de fecha/hora/estado deben registrarse.
- La zona horaria debe definirse por clínica y manejarse consistentemente.
- El sistema debe advertir o bloquear conflictos de disponibilidad.
- La cita no equivale por sí misma a una consulta clínica finalizada ni a un pago.

### No incluido
- Booking público en línea.
- Recordatorios automatizados por WhatsApp/SMS.
- Gestión compleja de múltiples sillones o recursos (si no es requisito inicial).

---

## 7. Planes de tratamiento y presupuestos

### Objetivo
Proponer, organizar, aceptar y dar seguimiento a tratamientos dentales.

### Funcionalidades MVP
- Crear plan de tratamiento para un paciente.
- Agregar procedimientos desde catálogo.
- Asociar procedimientos a piezas dentales y superficies cuando corresponda.
- Definir:
  - Nombre/objetivo del plan.
  - Procedimientos.
  - Cantidad.
  - Precio unitario.
  - Descuento, opcional.
  - Importe total.
  - Prioridad o fase, opcional.
  - Observaciones.
- Estado del plan:
  - Borrador.
  - Presentado.
  - Aceptado.
  - Parcialmente aceptado, opcional.
  - Rechazado.
  - En curso.
  - Completado.
  - Cancelado.
- Registrar fecha y aceptación del paciente (mecanismo simple y evidencia/documento si aplica).
- Convertir procedimientos aceptados en elementos pendientes de ejecución.
- Registrar ejecución de procedimiento y vincularla a consulta/cita.
- Visualizar progreso del plan.
- Generar presupuesto imprimible/PDF.
- Registrar motivo de rechazo o cancelación, opcional.

### Reglas
- El precio aprobado debe quedar como snapshot; cambios posteriores al catálogo no alteran presupuestos ya emitidos.
- Un plan no debe marcarse completo solo por tener pagos completos, ni pagado solo porque se ejecutaron procedimientos.
- La ejecución clínica debe registrarse en expediente y relacionarse con el plan.
- Mantener historial de cambios al presupuesto.

### No incluido
- Financiamiento automatizado.
- Planes de cuotas complejos.
- Firma electrónica certificada.

---

## 8. Catálogo de procedimientos

### Objetivo
Mantener los procedimientos y precios que utiliza el consultorio.

### Funcionalidades MVP
- CRUD de procedimientos.
- Categorías.
- Nombre y descripción.
- Código interno, opcional.
- Precio base.
- Duración estimada.
- Estado activo/inactivo.
- Configuración de moneda.
- Búsqueda y filtros por categoría.
- Procedimientos seleccionables en planes de tratamiento y citas.

### Reglas
- Desactivar, no eliminar, procedimientos que ya estén referenciados.
- El catálogo y los precios son configurables por tenant.
- Los presupuestos guardan una copia de la descripción, duración y precio al momento de creación/aprobación.

### No incluido
- Catálogo nacional completo de códigos clínicos.
- Costeo de materiales y rentabilidad por procedimiento.

---

## 9. Cobranza, pagos y finanzas

### Objetivo
Registrar cobros y mantener claridad de saldos y movimientos de dinero.

### Funcionalidades MVP
- Registrar cobro asociado a paciente.
- Asociar cobro a plan de tratamiento o procedimientos, si aplica.
- Registrar pagos parciales y anticipos.
- Métodos de pago:
  - Efectivo.
  - Transferencia.
  - Tarjeta.
  - Otro configurable.
- Fecha, importe, referencia y notas.
- Aplicar pagos a conceptos o saldo de paciente.
- Consultar saldo de paciente y plan.
- Historial de pagos.
- Registro de cancelación/reverso de cobro, con motivo y trazabilidad.
- Corte de caja básico por usuario/periodo.
- Resumen de cobros diarios.
- Reporte de ingresos por período y método de pago.
- Reporte básico de saldos pendientes.
- Registro manual de gastos, opcional para MVP.
- Exportación CSV de reportes, opcional.

### Reglas
- No borrar pagos confirmados; reversarlos con motivo y registro de auditoría.
- El sistema debe distinguir cobro, devolución/reverso y saldo.
- No asumir que el saldo del paciente equivale a deuda por tratamiento: permitir conciliación de pagos y conceptos.
- Los reportes deben respetar permisos.
- Definir si el MVP trabaja con una caja por clínica o cajas por usuario; preferentemente caja por usuario/turno.

### No incluido
- Contabilidad formal.
- Conciliación bancaria automática.
- Integración con terminales de pago.
- CFDI automatizado (se puede integrar en una fase posterior).
- Gestión fiscal completa.

---

## 10. Inventario y materiales

### Objetivo
Controlar insumos odontológicos y sus existencias básicas.

### Funcionalidades MVP (fase 2 recomendada)
- Catálogo de insumos.
- Nombre, categoría, unidad y descripción.
- Existencia actual.
- Stock mínimo.
- Costo de referencia, opcional.
- Proveedor, opcional.
- Registro de entradas.
- Registro de salidas.
- Ajustes de inventario con motivo.
- Historial de movimientos.
- Alertas de stock bajo.
- Consulta de inventario.

### Reglas
- Las existencias se actualizan mediante movimientos, no editando arbitrariamente el saldo.
- Cada movimiento registra usuario, fecha, cantidad y motivo.
- No eliminar movimientos confirmados.
- Definir si se permiten existencias negativas; recomendado bloquearlas o requerir autorización.

### No incluido
- Lotes y caducidad en la primera versión, salvo que se identifique como requisito clínico/operativo crítico.
- Compras y órdenes de compra completas.
- Consumo automático por procedimiento.
- Inventario multi-sucursal.

---

## 11. Documentos, consentimientos y plantillas

### Objetivo
Generar, almacenar y consultar documentos asociados al paciente y a la atención.

### Funcionalidades MVP
- Almacenamiento de archivos adjuntos.
- Categorías de documentos.
- Subir y descargar archivos.
- Vincular documento con paciente, consulta o plan.
- Plantillas básicas para:
  - Consentimiento informado.
  - Aviso de privacidad.
  - Indicaciones postoperatorias.
  - Presupuesto.
  - Recibo simple, si aplica.
- Generación de PDF con datos de clínica, paciente y profesional.
- Registro de fecha y autor.
- Marcar documentos como firmados, indicando el tipo de evidencia disponible.
- Consulta del historial de documentos.

### Reglas
- Control de acceso por rol.
- Los archivos deben almacenarse de forma privada, no en URLs públicas permanentes.
- Documentos firmados o finalizados no deben modificarse silenciosamente.
- Definir límites de tamaño, tipos permitidos, antivirus/validación y política de respaldo.

### No incluido
- Firma electrónica avanzada o certificada.
- Gestión documental sofisticada.
- OCR avanzado.

---

## 12. Comunicación y seguimiento de pacientes

### Objetivo
Facilitar la comunicación y los recordatorios, manteniendo registro de los mensajes.

### Funcionalidades MVP
- Preferencias de contacto del paciente.
- Consentimiento/preferencia para comunicaciones.
- Registro manual de contacto o seguimiento.
- Plantillas de mensaje:
  - Confirmación de cita.
  - Recordatorio.
  - Seguimiento postconsulta.
  - Indicaciones generales.
- Enviar mensaje por enlace de WhatsApp (acción que abre WhatsApp con texto preparado), sin automatización API.
- Registrar seguimiento realizado y resultado.
- Identificar pacientes con tratamiento pendiente de seguimiento.

### Reglas
- Evitar mensajes que revelen información clínica sensible en canales no apropiados.
- Respetar preferencias de comunicación y solicitudes de no contacto.
- Registrar cuándo y por quién se realizó el seguimiento.

### No incluido
- WhatsApp Business API.
- SMS automático.
- Campañas masivas.
- Bots y automatización por reglas complejas.

---

## 13. Imágenes y archivos clínicos

### Objetivo
Organizar fotografías, radiografías y otros archivos clínicos del paciente.

### Funcionalidades MVP
- Subir imágenes y archivos.
- Tipos/categorías:
  - Fotografía intraoral.
  - Fotografía extraoral.
  - Radiografía.
  - Estudio.
  - Otro.
- Fecha del archivo.
- Descripción.
- Asociación a paciente, consulta, diagnóstico, plan o pieza dental.
- Galería cronológica.
- Visualización y descarga.
- Comparación manual de imágenes por fecha, mediante selección de dos archivos.

### Reglas
- Almacenamiento privado y permisos de acceso.
- Validación de tamaño y formato.
- Auditoría de carga y eliminación lógica.
- No alterar el archivo original.
- Cualquier anotación se guarda como una versión/elemento adicional, sin destruir el original.

### No incluido
- DICOM viewer avanzado.
- Integración directa con equipos.
- IA para diagnóstico.
- Herramientas avanzadas de edición.

---

## 14. Usuarios, roles y permisos

### Objetivo
Controlar quién puede acceder y qué acciones puede realizar.

### Funcionalidades MVP
- Alta, edición y desactivación de usuarios.
- Invitación o creación de cuentas.
- Roles iniciales:
  - Propietario/administrador.
  - Odontólogo.
  - Recepcionista.
  - Asistente.
- Permisos por módulo y acción (consultar, crear, editar, finalizar, reversar, administrar).
- Restricción por tenant.
- Vinculación del usuario a uno o más profesionales, si aplica.
- Registro de accesos y acciones relevantes.
- Cierre de sesión y control de sesiones.
- Recuperación de contraseña.

### Reglas
- Aplicar mínimo privilegio.
- La recepcionista no debe tener acceso irrestricto a notas clínicas por defecto.
- Los usuarios desactivados no pueden iniciar sesión, pero su autoría histórica se conserva.
- Administrar permisos requiere autorización.

### No incluido
- SSO empresarial.
- Gestión avanzada de dispositivos.
- Políticas corporativas complejas.

---

## 15. Reportes

### Objetivo
Dar visibilidad básica sobre operación, actividad y finanzas.

### Funcionalidades MVP
- Citas por período y estado.
- Cancelaciones y ausencias.
- Pacientes nuevos por período.
- Procedimientos realizados por período.
- Tratamientos aceptados, en curso y completados.
- Cobros por período.
- Cobros por método de pago.
- Saldos pendientes.
- Exportación CSV de reportes básicos, si se prioriza.

### Reglas
- Filtros por fecha, profesional y sucursal cuando aplique.
- Datos consistentes con módulos transaccionales.
- Respetar permisos.
- Definir claramente qué se reporta como ingreso/cobro y qué se reporta como tratamiento ejecutado.

### No incluido
- BI avanzado.
- Cubos analíticos.
- Pronósticos.
- Indicadores de rentabilidad complejos.

---

## 16. Configuración del consultorio

### Objetivo
Permitir que cada tenant configure los datos básicos y la operación del consultorio.

### Funcionalidades MVP
- Nombre comercial.
- Datos de contacto.
- Logo.
- Datos fiscales básicos, como datos informativos.
- Zona horaria.
- Moneda.
- Horarios de atención.
- Profesionales.
- Consultorios/sillones, si aplica.
- Catálogo de procedimientos.
- Métodos de pago.
- Plantillas de documentos.
- Preferencias de notificación.
- Configuración de colores/identificación de agenda, opcional.

### Reglas
- La configuración pertenece a la clínica/tenant.
- Cambios relevantes deben auditarse.
- No permitir modificar la zona horaria de forma que altere silenciosamente fechas históricas.

### No incluido
- Configurador de formularios clínicos totalmente dinámico.
- Personalización completa de marca (white-label) por tenant.

---

## 17. Seguridad, auditoría y privacidad (requisitos transversales)

Estos requisitos no son un módulo opcional; deben acompañar todos los módulos.

### MVP
- Aislamiento de datos por tenant.
- Autenticación segura.
- Autorización basada en roles/permisos.
- Cifrado en tránsito.
- Cifrado de almacenamiento y respaldos, según infraestructura.
- Auditoría de accesos y cambios relevantes.
- Registro de actor, fecha, acción, entidad y contexto suficiente.
- Gestión segura de archivos clínicos.
- Protección contra acceso directo no autorizado.
- Respaldo y procedimiento de restauración probado.
- Gestión de sesiones.
- Política de eliminación lógica para datos operativos; conservar registros clínicos y financieros según obligaciones aplicables.
- Aviso de privacidad y registro de consentimientos cuando corresponda.
- Monitoreo y registro de errores sin exponer información sensible.
- Plan de respuesta a incidentes.

### Auditoría mínima para eventos relevantes
- Creación y modificación de paciente.
- Consulta y modificación de expediente.
- Finalización y corrección de nota clínica.
- Cambio en odontograma.
- Creación/aceptación/modificación de plan.
- Cobro, reverso y devolución.
- Carga, consulta o eliminación lógica de documentos.
- Cambios de permisos.
- Accesos a información clínica, en la medida definida por política.

### Consideraciones regulatorias
Validar con asesoría especializada el cumplimiento de legislación mexicana sobre datos personales sensibles, expedientes clínicos, conservación, aviso de privacidad y normas aplicables a odontología y atención sanitaria. Este documento es funcional y no sustituye asesoría legal ni clínica.

---

## 18. Suscripciones SaaS (mínimo técnico/comercial)

Si el producto se venderá como SaaS, el MVP debe tener al menos la capacidad de administrar los tenants y su plan, aunque la cobranza automatizada de suscripciones pueda ser posterior.

### Funcionalidades MVP
- Crear tenant/consultorio.
- Asociar plan comercial.
- Estado de suscripción: prueba, activo, suspendido, cancelado.
- Límites configurables (por ejemplo, profesionales o usuarios), si se manejan desde el inicio.
- Fecha de inicio y término de prueba.
- Fecha de renovación, informativa.
- Vista administrativa para el operador del SaaS.
- Activación/suspensión controlada.

### No incluido
- Cobro recurrente automatizado.
- Portal de facturación del SaaS.
- Prorrateo y cambios de plan complejos.
- Marketplace de módulos.

---

## 19. Flujos operativos prioritarios

### Flujo A — Paciente nuevo
1. Recepción registra al paciente.
2. Se revisan posibles duplicados.
3. Se registra contacto y responsable, si aplica.
4. Se crea cita.
5. El paciente recibe confirmación manual o mensaje preparado.

### Flujo B — Atención
1. Paciente llega y se marca como llegado.
2. Odontólogo abre su expediente.
3. Revisa/actualiza historia clínica.
4. Registra evaluación y diagnóstico.
5. Actualiza odontograma.
6. Registra procedimientos o crea plan.
7. Finaliza la nota con trazabilidad.

### Flujo C — Plan de tratamiento
1. Odontólogo crea plan.
2. Agrega procedimientos y dientes/superficies.
3. Sistema calcula total.
4. Genera presupuesto.
5. Paciente acepta, rechaza o acepta parcialmente.
6. Se registra estado del plan.
7. Se programan citas para ejecutar procedimientos.

### Flujo D — Cobro
1. Usuario abre cuenta/saldo del paciente o plan.
2. Registra importe y método de pago.
3. Aplica el pago a conceptos.
4. Sistema actualiza saldos.
5. Se genera comprobante simple.
6. El movimiento queda en historial y auditoría.

### Flujo E — Seguimiento
1. Se consulta tratamientos o pacientes pendientes.
2. Usuario registra contacto.
3. Se prepara mensaje o abre WhatsApp.
4. Se registra resultado.
5. Se agenda próxima cita, si corresponde.

---

## 20. Entidades de negocio iniciales (orientativas)

La lista es conceptual y no representa todavía un modelo de datos definitivo.

- Tenant / Clinic
- Branch (opcional en MVP)
- User
- Role
- Permission
- Practitioner
- Patient
- PatientContact / Responsible
- MedicalHistory
- ClinicalEncounter / Consultation
- ClinicalNote
- Diagnosis (catálogo inicial o texto estructurado)
- Tooth / DentalChart
- DentalCondition
- DentalChartEvent
- Appointment
- AppointmentStatusHistory
- ProcedureCatalogItem
- TreatmentPlan
- TreatmentPlanItem
- TreatmentExecution
- Payment
- PaymentAllocation
- PaymentReversal
- CashSession
- Expense (opcional)
- Document
- Consent
- MediaAsset
- InventoryItem (fase posterior)
- InventoryMovement (fase posterior)
- CommunicationLog
- AuditEvent
- Subscription / TenantPlan

---

## 21. Orden sugerido de implementación

### Sprint / etapa 0 — Fundamentos
- Tenant y aislamiento.
- Autenticación.
- Usuarios y permisos iniciales.
- Auditoría base.
- Configuración del consultorio.
- Infraestructura de archivos.

### Etapa 1 — Operación básica
- Pacientes.
- Agenda.
- Dashboard básico.
- Catálogo de procedimientos.

### Etapa 2 — Núcleo clínico
- Historia clínica.
- Consultas y notas.
- Odontograma.
- Documentos y consentimientos básicos.

### Etapa 3 — Tratamientos
- Planes de tratamiento.
- Presupuestos.
- Seguimiento de ejecución.
- Vinculación a citas.

### Etapa 4 — Cobranza
- Pagos.
- Abonos.
- Saldos.
- Reversos.
- Corte de caja básico.

### Etapa 5 — Reportes y lanzamiento
- Reportes básicos.
- Comunicación manual/WhatsApp link.
- Pruebas de seguridad y privacidad.
- Pruebas de flujo completo.
- Preparación de onboarding y soporte.

### Etapa 6 — Fase posterior
- Inventario.
- Automatización de recordatorios.
- Multi-sucursal avanzada.
- Ortodoncia avanzada.
- Portal del paciente.
- Laboratorio dental.
- IA.
- Integraciones.

---

## 22. Criterios de aceptación generales del MVP

El MVP puede considerarse listo para un piloto cuando:

- Un consultorio puede configurarse sin intervención técnica cotidiana.
- Los usuarios pueden iniciar sesión y sus permisos funcionan.
- Los datos de una clínica no son accesibles desde otra.
- Se puede registrar un paciente y evitar duplicados evidentes.
- Se puede agendar, reprogramar, cancelar y completar una cita.
- Se puede consultar y actualizar historia clínica.
- Se puede registrar una nota clínica con trazabilidad.
- Se puede actualizar el odontograma y consultar su historial.
- Se puede crear, presentar y aceptar un plan de tratamiento.
- Se puede registrar ejecución de procedimientos.
- Se puede registrar pagos, abonos y reversos con trazabilidad.
- Se pueden consultar saldos.
- Se pueden generar/guardar documentos básicos.
- Los reportes básicos concuerdan con los datos transaccionales.
- Existe respaldo y se ha probado una restauración.
- Existe una política de privacidad, acceso y auditoría implementada y revisada.
- Se ha probado el sistema en un flujo real de consultorio con usuarios piloto.

---

## 23. Decisiones pendientes antes de comenzar el desarrollo

1. ¿El MVP será para consultorios de un solo odontólogo o desde el inicio para equipos de varios odontólogos?
2. ¿Se manejarán varios sillones/consultorios con agenda independiente?
3. ¿Se incluirá facturación CFDI en la primera versión o solo recibos y control de pagos?
4. ¿Qué mecanismo se utilizará para firma y aceptación de consentimientos?
5. ¿Cuál será la estrategia de almacenamiento de fotografías y radiografías?
6. ¿El odontograma MVP incluirá dentición temporal y permanente desde el lanzamiento?
7. ¿Se manejará inventario desde el MVP o se pospondrá?
8. ¿La primera versión será un SaaS exclusivamente en nube?
9. ¿Qué modelo de suscripción y límites por plan se comercializarán?
10. ¿Qué normativa y requisitos de conservación/privacidad se validarán con asesoría especializada?

---

**Este documento define el alcance funcional de referencia.** Antes de convertirlo en tickets, conviene validar estos flujos con 2–4 odontólogos de perfiles distintos y ajustar los campos, terminología y prioridades según su práctica real.
