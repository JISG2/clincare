# Plan de Implementación — Demo Comercial Dental SaaS

**Versión:** 1.1
**Fecha:** 8 de diciembre de 2026
**Objetivo:** Construir un demo comercial funcional (datos ficticios) para presentar el producto a consultorios odontológicos, validando el flujo **paciente → cita → expediente → cobro → WhatsApp**.

> Este documento es el plan de ejecución del demo. El alcance funcional completo a futuro vive en `MVP_Sistema_Gestion_Odontologica.md`.

---

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Decisiones cerradas](#2-decisiones-cerradas)
3. [Alcance del demo](#3-alcance-del-demo)
4. [Tecnologías](#4-tecnologías)
5. [Arquitectura](#5-arquitectura)
6. [Modelo de datos](#6-modelo-de-datos)
7. [Pantallas y funcionalidades](#7-pantallas-y-funcionalidades)
8. [Finanzas: cobranza, pagos, saldos y corte de caja](#8-finanzas-cobranza-pagos-saldos-y-corte-de-caja)
9. [WhatsApp: diseño e implementación](#9-whatsapp-diseño-e-implementación)
10. [Paso a paso de implementación](#10-paso-a-paso-de-implementación)
11. [Guion de demo (10–12 minutos)](#11-guion-de-demo-1012-minutos)
12. [Costos](#12-costos)
13. [Riesgos y mitigación](#13-riesgos-y-mitigación)
14. [Criterios de aceptación](#14-criterios-de-aceptación)
15. [Fase 2 (después del demo)](#15-fase-2-después-del-demo)
16. [Checklist de arranque](#16-checklist-de-arranque)
17. [Anexo A — Variables de entorno](#anexo-a--variables-de-entorno)
18. [Anexo B — DDL resumido](#anexo-b--ddl-resumido)
19. [Anexo C — Comandos de referencia](#anexo-c--comandos-de-referencia)

---

## 1. Resumen ejecutivo

Se construirá un **demo comercial** de un SaaS de gestión odontológica con cuatro módulos:

- **Agenda de consultas**: crear, reprogramar, cancelar y dar seguimiento a citas.
- **Expediente**: ficha del paciente, historia clínica y notas clínicas.
- **Finanzas**: cobranza, pagos, saldos, anticipos, reversos y corte de caja.
- **Notificaciones WhatsApp**: confirmación, recordatorio y seguimiento con estados de entrega.

El demo usará **datos ficticios** en un proyecto Supabase separado del futuro piloto real. El objetivo es demostrar el flujo completo en menos de 12 minutos, con un mensaje de WhatsApp real llegando al teléfono del prospecto y un cobro registrado con corte de caja.

**Resultado esperado:** un demo desplegado en Vercel, con login, datos sembrados, cobros con saldo y el flujo de WhatsApp funcionando de punta a punta.

**Duración estimada:**
- Tiempo completo (1 desarrollador): **5–6.5 semanas**.
- Medio tiempo: **10–13 semanas**.

---

## 2. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Tipo de cliente inicial | Demo comercial con datos ficticios |
| Datos reales | No. El piloto real se define después del demo |
| Base de datos | 1 proyecto Supabase **por cliente** (el demo es un proyecto propio) |
| Despliegue | 1 proyecto Vercel por cliente; mismo código, variables de entorno distintas |
| WhatsApp | Híbrido: número del SaaS ahora, WABA por clínica después |
| Odontograma | **Incluida**: básica FDI (condición por pieza, etapa e historial por evento) |
| Finanzas | **Incluida**: cargos, pagos, saldos, anticipos, reversos y corte de caja |
| Planes / catálogo / CFDI | Fuera del demo |
| Origen de cargos | Manual + botón "Cobrar consulta" desde una cita completada |
| Modelo financiero | **Ledger append-only**; el saldo se calcula sumando movimientos |
| Montos | Entero en **centavos** (`amount_cents`), nunca float |
| Anticipos | Pago no aplicado = saldo a favor del paciente |
| Corte de caja | **Caja del día compartida por clínica**; todos los pagos se ligan a la misma sesión |
| Roles | `admin` (odontólogo/propietario) y `reception` (recepción) |
| Zona horaria | `America/Mexico_City` (UTC-6, sin horario de verano) |
| Moneda | **MXN** |
| Plan Supabase | **Pro** desde el inicio (evita pausas y habilita backups) |
| Plan Vercel | **Pro** (Hobby es solo no comercial) |
| Región | `us-east-1` (Supabase) y misma región en Vercel |

---

## 3. Alcance del demo

### 3.1 Incluye

| Módulo | Funcionalidades |
|---|---|
| **Autenticación** | Login con email/contraseña, cierre de sesión, dos roles, usuarios sembrados |
| **Dashboard "Hoy"** | Citas del día por estado, pacientes llegados, próximas citas, cobros del día/mes, atajos |
| **Pacientes** | Lista con búsqueda, alta, edición, desactivación, consentimiento WhatsApp, tutor/responsable |
| **Expediente** | Historia clínica fija por secciones, notas clínicas borrador/finalizada con autor y fecha, odontograma FDI con historial por evento, historial |
| **Agenda** | Vista día y semana, crear/reprogramar/cancelar cita, estados, detección de solapamiento, filtro por profesional |
| **Finanzas** | Cargos manuales y desde cita completada, pagos totales/parciales/anticipos, saldos, reversos con motivo, corte de caja diario compartido, cobros del día |
| **WhatsApp** | Confirmación con botones, recordatorio automático 24 h antes, envío manual, bitácora con estados, webhook de respuestas |
| **Configuración** | Nombre de clínica, horario de atención, datos de contacto, usuarios |
| **Interfaz** | Tema claro / oscuro / sistema con preferencia persistente por navegador |

### 3.2 No incluye (explícitamente)

- Odontograma con superficies y dentición temporal.
- Planes de tratamiento y presupuestos.
- Catálogo de procedimientos.
- Conciliación bancaria, terminales de pago, gastos y contabilidad formal.
- Reportes y exportaciones.
- Inventario.
- Imágenes y radiografías.
- Firma electrónica.
- Portal del paciente.
- Booking público.
- Multi-sucursal.
- Administración SaaS (provisioning manual).
- WhatsApp Business API por clínica (queda preparado, no activo).
- Facturación CFDI.

---

## 4. Tecnologías

| Capa | Tecnología | Motivo |
|---|---|---|
| Framework | **Next.js** (última estable, App Router) + React + TypeScript | Front y back en un solo repo; Server Components y Server Actions |
| UI | **Tailwind CSS** + **shadcn/ui** + **Lucide** | Componentes accesibles y personalizables sin diseñador |
| Formularios | **react-hook-form** + **Zod** | Validación compartida cliente/servidor |
| Base de datos | **Supabase Postgres** | Relacional, backups, RLS, SQL estándar |
| Auth | **Supabase Auth** + `@supabase/ssr` | Login, sesiones con cookies, invitaciones |
| Storage | **Supabase Storage** | Adjuntos privados con URLs firmadas (fase posterior) |
| Acceso a datos | `supabase-js` + tipos generados + migraciones SQL | Menos capas; vistas/RPC para consultas complejas |
| Fechas | **date-fns** + **date-fns-tz** | Manejo de UTC y zona horaria |
| Teléfonos | **libphonenumber-js** | Normalización a formato E.164 |
| WhatsApp | **Meta Graph API (Cloud API)** directo | Sin intermediarios; adaptador para `deep_link` y futura WABA |
| Cron | **Vercel Cron** | Recordatorio diario sin infraestructura extra |
| Testing | **Vitest** + **Playwright** | Unitario de utilidades y E2E del flujo del demo |
| Observabilidad | **Sentry** (free tier) | Errores en producción sin exponer datos sensibles |
| Tooling | **pnpm** + **Node 24 LTS** + ESLint/Prettier | Estándar y rápido |
| Deploy | **Vercel Pro** + **Supabase Pro** (`us-east-1`) | Región cercana a México; sin pausas; backups |

### 4.1 Lo que NO se usará

| Opción | Motivo para descartarla |
|---|---|
| NestJS / backend separado | Sobreingeniería para un solo desarrollador |
| Firebase / Firestore | NoSQL no encaja con datos clínicos y relacionales |
| Prisma | Fricción con Supabase + RLS; `supabase-js` + SQL es más directo |
| Librerías no oficiales de WhatsApp | Riesgo de ban y violación de términos |
| Low-code (Bubble, Softr) | Encierra el producto y no soporta expedientes regulados |
| Redux / estado global pesado | Server Components cubren la necesidad |
| Microservicios | Innecesario en esta etapa |

---

## 5. Arquitectura

### 5.1 Vista general

```
┌─────────────────────────────┐
│  Navegador (React)          │
│  Next.js App Router          │
└──────────────┬──────────────┘
               │ HTTPS
┌──────────────▼──────────────┐
│  Vercel (Next.js)            │
│  - Server Components         │
│  - Server Actions            │
│  - Route Handlers            │
│    /api/whatsapp/webhook     │
│    /api/cron/recordatorios   │
└───────┬──────────────┬───────┘
        │              │
        │              └──────────────► Meta Graph API (WhatsApp)
        │
┌───────▼──────────────────────┐
│  Supabase (proyecto demo)     │
│  - Postgres                  │
│  - Auth                      │
│  - Storage                   │
└──────────────────────────────┘
```

### 5.2 Estructura de carpetas

```
dental-saas/
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (app)/
│  │  │  ├─ layout.tsx              ← shell con navegación y guard de sesión
│  │  │  ├─ dashboard/page.tsx
│  │  │  ├─ pacientes/
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]/page.tsx
│  │  │  ├─ agenda/page.tsx
│  │  │  ├─ caja/page.tsx
│  │  │  ├─ whatsapp/page.tsx
│  │  │  └─ configuracion/page.tsx
│  │  └─ api/
│  │     ├─ whatsapp/webhook/route.ts
│  │     └─ cron/recordatorios/route.ts
│  ├─ components/
│  │  ├─ ui/                        ← shadcn
│  │  ├─ agenda/
│  │  ├─ pacientes/
│  │  ├─ finanzas/
│  │  └─ whatsapp/
│  ├─ lib/
│  │  ├─ supabase/
│  │  │  ├─ client.ts               ← browser
│  │  │  ├─ server.ts               ← server
│  │  │  ├─ admin.ts                ← service role (solo servidor)
│  │  │  └─ database.types.ts       ← generado
│  │  ├─ whatsapp/
│  │  │  ├─ provider.ts             ← interfaz + fábrica
│  │  │  ├─ cloud-api.ts
│  │  │  ├─ deep-link.ts
│  │  │  └─ templates.ts
│  │  ├─ finanzas/
│  │  │  └─ ledger.ts               ← cálculo de saldos y aplicación de pagos
│  │  ├─ validations/               ← esquemas Zod
│  │  └─ utils/                     ← fechas, teléfonos, formatos
│  └─ middleware.ts                 ← protección de rutas
├─ supabase/
│  └─ migrations/
├─ scripts/
│  ├─ seed.ts
│  └─ reset-demo.ts
├─ tests/
│  └─ e2e/demo.spec.ts
├─ vercel.json                      ← cron
├─ .env.local
└─ package.json
```

### 5.3 Multi-tenant

- El demo corre en **una sola clínica**, pero **todas las tablas llevan `clinic_id`**.
- Al pasar a "una BD por cliente", solo cambia el proyecto Supabase y sus variables de entorno. El esquema y el código no cambian.
- La `service_role` key vive **solo en el servidor**, nunca en el bundle del cliente.
- RLS permanece activo aunque la BD sea dedicada: evita que la `anon key` lea todo.

### 5.4 Roles y permisos

| Acción | `admin` | `reception` |
|---|:-:|:-:|
| Ver dashboard | ✓ | ✓ |
| Gestionar pacientes | ✓ | ✓ |
| Ver y editar historia clínica | ✓ | ✗ |
| Ver y crear notas clínicas | ✓ | ✗ |
| Gestionar agenda | ✓ | ✓ |
| Enviar WhatsApp | ✓ | ✓ |
| Ver bitácora WhatsApp | ✓ | ✓ |
| Ver saldos de pacientes | ✓ | ✓ |
| Registrar cargos y pagos | ✓ | ✓ |
| Revertir cargos/pagos | ✓ | ✗ |
| Abrir/cerrar caja del día | ✓ | ✓ |
| Ver historial de cajas | ✓ | ✓ |
| Configuración y usuarios | ✓ | ✗ |

La restricción clínica y los reversos se aplican **en el servidor**, no solo ocultando botones. Todo el equipo ve y opera la misma caja del día; solo el admin revierte.

---

## 6. Modelo de datos

### 6.1 Tablas

| Tabla | Propósito | Campos clave |
|---|---|---|
| `clinics` | Configuración de la clínica | `id`, `name`, `timezone`, `phone`, `address`, `opening_hours` |
| `profiles` | Usuarios vinculados a `auth.users` | `id`, `clinic_id`, `full_name`, `role`, `active` |
| `patients` | Pacientes | `id`, `clinic_id`, datos personales, `phone` (E.164), `guardian_*`, `whatsapp_opt_in`, `status` |
| `practitioners` | Profesionales | `id`, `clinic_id`, `profile_id`, `display_name`, `color`, `active` |
| `appointments` | Citas | `id`, `clinic_id`, `patient_id`, `practitioner_id`, `starts_at` (UTC), `duration_min`, `reason`, `status`, `notes` |
| `appointment_status_history` | Historial de estados | `appointment_id`, `from_status`, `to_status`, `changed_by`, `changed_at` |
| `medical_histories` | Historia clínica (1 por paciente) | `patient_id`, secciones, `incomplete`, `updated_by`, `updated_at` |
| `clinical_notes` | Notas clínicas | `patient_id`, `appointment_id`, `author_id`, `status` (`draft`/`final`), secciones, `finalized_at` |
| `ledger_entries` | Movimientos financieros (ledger append-only) | `clinic_id`, `patient_id`, `appointment_id`, `kind`, `amount_cents`, `method`, `related_entry_id`, `cash_session_id`, `created_by` |
| `payment_allocations` | Aplicación de pagos a cargos | `payment_entry_id`, `charge_entry_id`, `amount_cents` |
| `cash_sessions` | Cortes de caja diarios compartidos por clínica | `opened_by`, `opened_at`, `opening_amount_cents`, `closed_at`, `counted_amount_cents`, `expected_amount_cents`, `difference_cents`, `status` |
| `whatsapp_templates` | Plantillas por clínica | `clinic_id`, `key`, `name`, `language`, `body_preview`, `active` |
| `whatsapp_messages` | Bitácora de mensajes | `clinic_id`, `patient_id`, `appointment_id`, `type`, `provider`, `to_phone`, `status`, `external_id`, `error` |
| `notification_jobs` | Cola de recordatorios | `clinic_id`, `appointment_id`, `type`, `send_at`, `sent_at`, `status` |
| `audit_events` | Auditoría | `clinic_id`, `actor_id`, `action`, `entity`, `entity_id`, `metadata` |

### 6.2 Estados

**Cita (`appointments.status`):**
`scheduled` → `confirmed` → `arrived` → `in_progress` → `completed`
Ramas: `cancelled`, `no_show`.

**Nota clínica (`clinical_notes.status`):**
`draft` → `final` (una nota final no se edita; se crea una corrección/nota nueva).

**Mensaje WhatsApp (`whatsapp_messages.status`):**
`queued` → `sent` → `delivered` → `read` → `replied`
Ramas: `failed`.

**Sesión de caja (`cash_sessions.status`):**
`open` → `closed`.

**Movimiento financiero (`ledger_entries.kind`):**
`charge` (cargo), `payment` (pago), `adjustment` (ajuste), `reversal` (contrapartida de un movimiento anulado).

### 6.3 Reglas de datos

- Fechas en **UTC**; se muestran en `America/Mexico_City`.
- Teléfonos normalizados a **E.164** (ej. `+5215512345678`).
- Un mensaje por `(appointment_id, type)` para evitar duplicados (idempotencia).
- No se borran pacientes con citas o notas: se desactivan (`status = inactive`).
- Toda mutación relevante registra `audit_events`.
- `clinic_id` obligatorio en todas las tablas de negocio.
- Montos en **centavos enteros** (`amount_cents`), moneda MXN; nunca float.
- El ledger es **append-only**: no se edita ni borra un movimiento; se revierte con una entrada `reversal` ligada a `related_entry_id`.
- `saldo paciente = Σ amount_cents` de sus movimientos, incluyendo reversos.
- Un anticipo es un pago sin asignar; se aplica después con `payment_allocations`.
- Una caja cerrada no admite movimientos nuevos; los movimientos van a la caja abierta del usuario.

---

## 7. Pantallas y funcionalidades

### 7.1 Login (`/login`)
- Email y contraseña.
- Mensaje de error genérico.
- Redirección según rol.
- Usuarios sembrados: `admin@demo.com` y `recepcion@demo.com`.

### 7.2 Dashboard "Hoy" (`/dashboard`)
- Contador de citas del día por estado.
- Lista de pacientes llegados / en espera.
- Próximas citas con acceso al detalle.
- Cobros del día y del mes (recepción ve los de su caja; admin ve todos).
- Saldo pendiente total del consultorio (solo admin).
- Atajos: nuevo paciente, nueva cita, abrir agenda, registrar cobro.

### 7.3 Pacientes (`/pacientes`)
- Búsqueda por nombre, teléfono o identificador.
- Lista paginada.
- Alta/edición con validación Zod.
- Aviso de posible duplicado por nombre + teléfono (no fusiona).
- Campos: nombres, apellidos, fecha de nacimiento, sexo, teléfono, email, dirección, contacto de emergencia, tutor, notas administrativas, consentimiento WhatsApp, estado.

### 7.4 Ficha del paciente (`/pacientes/[id]`)
Tabs:
1. **Datos**: información personal y administrativa.
2. **Historia clínica**: motivo, antecedentes médicos, odontológicos, alergias, medicamentos, condiciones, cirugías, hábitos; indicador de información incompleta; autor y fecha.
3. **Notas**: lista cronológica; crear nota (borrador), finalizar, ver detalle; las finalizadas son de solo lectura.
4. **Citas**: historial de citas del paciente.
5. **Cuenta**: saldo, cargos, pagos, anticipos y movimientos; acciones "Registrar cargo" y "Registrar pago".

### 7.5 Agenda (`/agenda`)
- Vista **día** y **semana**.
- Crear cita desde agenda o desde paciente.
- Campos: paciente, profesional, fecha, hora, duración, motivo.
- Cambio de estado con un clic: confirmar, llegó, en consulta, completada, cancelada, no asistió.
- Reprogramar (arrastrar o editar).
- **Detección de solapamiento** del mismo profesional: bloqueo con aviso.
- Bloqueo de horario (opcional en demo).
- Filtro por profesional.
- Botón "Enviar WhatsApp" en el detalle de la cita.
- Al completar una cita, botón "Cobrar consulta" que abre el cargo con el monto sugerido.

### 7.6 Bitácora WhatsApp (`/whatsapp`)
- Lista de mensajes con paciente, cita, tipo, estado y fecha.
- Filtros por estado y fecha.
- Detalle del error si falló.
- Reintento manual.

### 7.7 Configuración (`/configuracion`)
- Nombre de clínica, teléfono, dirección, horario.
- Usuarios: listar, invitar, activar/desactivar.
- Solo `admin`.

### 7.8 Cuenta del paciente (tab en la ficha)
- Tarjetas: saldo actual, total de cargos, total de pagos y saldo a favor.
- Tabla de movimientos: fecha, concepto, tipo, método, monto, usuario y estado.
- Modal **Registrar cargo**: concepto, monto (MXN), fecha, cita opcional y nota.
- Modal **Registrar pago**: monto, método, referencia, fecha, nota y aplicación (automática al cargo más antiguo, manual por cargos o como anticipo).
- Acción **Revertir** visible solo para `admin`, con motivo obligatorio.

### 7.9 Caja (`/caja`)
- Estado de la caja del usuario: abierta o cerrada.
- **Abrir caja** con monto inicial.
- Resumen del turno: cobros por método (efectivo, transferencia, tarjeta, otro), total y lista de movimientos.
- **Cerrar caja**: captura del monto contado, cálculo del esperado y diferencia registrada.
- Caja del día compartida: todo el equipo la ve y opera, con historial completo de cortes.

---

## 8. Finanzas: cobranza, pagos, saldos y corte de caja

### 8.1 Objetivo y alcance

Registrar cobros y mantener saldos claros por paciente, con trazabilidad y un corte de caja diario. En el demo (sin planes de tratamiento) los **cargos se capturan manualmente** y, opcionalmente, se originan desde una cita completada.

**Incluye**
- Registrar **cargo** (concepto + monto) a un paciente, opcionalmente ligado a una cita.
- Registrar **pago** total, parcial o **anticipo** (saldo a favor).
- Aplicar pagos a cargos o dejarlos como anticipo.
- Consultar **saldo** del paciente y su detalle de movimientos.
- **Reverso** de cargo o pago con motivo (solo admin).
- **Corte de caja diario compartido**: una apertura por clínica, movimientos de todo el equipo y cierre con monto contado.
- Resumen de cobros del día y del mes según rol.

**No incluye**
- Planes de tratamiento, catálogo de procedimientos y presupuestos.
- CFDI / facturación fiscal.
- Conciliación bancaria, terminales de pago y cobro recurrente.
- Gastos, cuentas por pagar y contabilidad formal.
- Exportación CSV (fase 2).

### 8.2 Modelo de ledger

La fuente de verdad es un **ledger append-only**. El saldo no se guarda como campo editable: se calcula.

| `kind` | Efecto | Regla |
|---|---|---|
| `charge` | Aumenta la deuda | `amount_cents > 0` |
| `payment` | Disminuye la deuda | `amount_cents < 0` |
| `adjustment` | Corrige saldo | Positivo o negativo; motivo obligatorio |
| `reversal` | Anula otro movimiento | Contrapartida ligada a `related_entry_id`; el original queda con `voided_at` |

**Fórmulas**
- `saldo paciente = Σ amount_cents` de sus movimientos, incluyendo reversos.
- `saldo de un cargo = cargo.amount_cents − Σ payment_allocations.amount_cents`.
- `saldo a favor = max(0, −saldo paciente)` cuando hay más pagos que cargos.

**Reglas**
- Montos en **centavos enteros** (`amount_cents`), moneda MXN.
- No se edita ni borra un movimiento: se revierte.
- Un pago puede quedar sin asignar (anticipo) y aplicarse después.
- Los movimientos se asocian a la caja abierta del usuario (`cash_session_id`).
- Una caja cerrada no admite movimientos nuevos.

### 8.3 Flujos

1. **Cobro simple**: recepción crea cargo "Consulta" → registra pago en efectivo → saldo 0 → movimiento en la caja abierta.
2. **Pago parcial**: cargo $1,000 → pago $400 → saldo $600.
3. **Anticipo**: pago $500 sin cargo pendiente → saldo a favor $500 → se aplica al siguiente cargo.
4. **Cobro desde cita**: al completar una cita, "Cobrar consulta" abre el cargo con el monto sugerido.
5. **Reverso**: admin selecciona el movimiento → indica motivo → se crea `reversal`; el original queda visible como revertido.
6. **Corte**: abrir caja $500 → cobros en efectivo $2,000 → esperado $2,500 → contado $2,480 → diferencia −$20 registrada.

### 8.4 Permisos

| Acción | `admin` | `reception` |
|---|:-:|:-:|
| Ver saldos de pacientes | ✓ | ✓ |
| Registrar cargos y pagos | ✓ | ✓ |
| Revertir cargos/pagos | ✓ | ✗ |
| Abrir/cerrar caja del día | ✓ | ✓ |
| Ver historial de cajas | ✓ | ✓ |

Todo el equipo ve los cobros del día de la caja compartida y su historial; solo el admin revierte movimientos.

### 8.5 Criterios de aceptación

- [ ] Se registra un cargo manual y uno desde una cita completada.
- [ ] Se registran pagos totales, parciales y anticipos.
- [ ] El saldo coincide con el ledger (prueba unitaria).
- [ ] Un movimiento revertido no desaparece y muestra su motivo.
- [ ] Solo admin puede revertir.
- [ ] Todo el equipo opera la caja del día; solo admin ve odontograma, historia y notas.
- [ ] El cierre registra esperado, contado y diferencia.
- [ ] Los cobros del dashboard coinciden con el ledger.

---

## 9. WhatsApp: diseño e implementación

### 9.1 Estrategia híbrida

Se implementa una interfaz única y dos proveedores:

```ts
interface WhatsAppProvider {
  sendTemplate(
    to: string,
    template: string,
    vars: Record<string, string>
  ): Promise<{ id: string }>;
}
```

| Proveedor | Uso |
|---|---|
| `CloudApiProvider` | Envío automático real vía Meta Graph API. **Activo en el demo** con el número del SaaS. |
| `DeepLinkProvider` | Genera `wa.me` y registra el mensaje como manual. Respaldo si falla el demo. |

El resto de la aplicación no sabe cuál está activo; se elige con `WHATSAPP_PROVIDER`.

**Preparación para WABA por clínica:** tabla `whatsapp_accounts` con `clinic_id`, `provider`, `phone_number_id` y referencia al token (Vault o env). Cuando una clínica quiera su número, se agrega la cuenta y se cambia el proveedor de esa clínica.

### 9.2 Plantillas

Categoría **utility**, sin datos clínicos, idioma `es_MX`.

**1. `confirmacion_cita`**
```
Hola {{1}}, su cita en {{2}} es el {{3}} a las {{4}}.
¿Nos confirma su asistencia?
[Confirmar] [Reprogramar]
```

**2. `recordatorio_cita`**
```
Hola {{1}}, le recordamos su cita en {{2}} mañana {{3}} a las {{4}}.
```

**3. `seguimiento`**
```
Hola {{1}}, esperamos que se encuentre bien tras su visita a {{2}}.
```

> Regla: nunca incluir diagnóstico, procedimiento ni información clínica en el mensaje.

### 9.3 Flujos

**Confirmación manual**
1. Usuario abre el detalle de la cita.
2. Pulsa "Enviar confirmación".
3. Se envía la plantilla `confirmacion_cita` con botones.
4. Se registra en `whatsapp_messages` con estado `sent`.

**Respuesta del paciente**
1. El paciente pulsa **Confirmar** o **Reprogramar**.
2. Meta envía el evento al webhook `/api/whatsapp/webhook`.
3. El webhook valida la firma/token y actualiza:
   - `Confirmar` → cita `confirmed`.
   - `Reprogramar` → marca `reschedule_requested` y avisa en el dashboard.
4. Se registra el estado `replied`.

**Recordatorio automático**
1. Cron diario a las **19:00 CDMX** (01:00 UTC) consulta las citas de mañana.
2. Crea `notification_jobs` idempotentes.
3. Envía `recordatorio_cita` a quienes tienen `whatsapp_opt_in`.
4. Actualiza estados y bitácora.

### 9.4 Configuración en Meta (checklist)

1. Crear **Meta Business Portfolio** en `business.facebook.com`.
2. Crear app tipo **Business** en `developers.facebook.com`.
3. Agregar el producto **WhatsApp**.
4. Obtener el **número de prueba** y verificar hasta 5 destinatarios (incluye el teléfono del prospecto antes de la reunión).
5. Crear las 3 plantillas y enviarlas a aprobación (puede tardar minutos a 24 h).
6. Obtener `Phone Number ID`, `WABA ID` y un **token permanente de System User** (no uses el token temporal de 24 h).
7. Configurar el webhook:
   - URL: `https://<tu-dominio>/api/whatsapp/webhook`
   - Verify token: `WHATSAPP_VERIFY_TOKEN`
   - Suscribir el campo `messages`.
8. Para producción: agregar método de pago, verificar el negocio y usar un número dedicado.

### 9.5 Costos de WhatsApp (México, tarifa vigente oct 2026)

| Concepto | Precio |
|---|---|
| Utility (confirmación/recordatorio) | **USD $0.0085** por mensaje entregado (~$0.16 MXN) |
| Marketing | USD $0.0397 (no se usa) |
| Mensajes del paciente hacia ti | Gratis |
| Servicio (primeros 1,000/mes por número) | Gratis |

1,000 recordatorios ≈ **USD $8.50/mes**. Confirmación + recordatorio por cita ≈ **USD $0.017**.

### 9.6 Seguridad y cumplimiento

- Consentimiento explícito (`whatsapp_opt_in`) al registrar al paciente.
- Sin datos clínicos en los mensajes.
- Validación del webhook con verify token y validación de payload con Zod.
- Rate limiting y manejo de errores con reintentos.
- Bitácora completa para auditoría.

---

## 10. Paso a paso de implementación

### Etapa 0 — Preparación (1–2 días)

**Cuentas**
- [ ] GitHub (repositorio privado)
- [ ] Vercel (plan Pro)
- [ ] Supabase (organización Pro, región `us-east-1`)
- [ ] Meta Business + Meta for Developers
- [ ] Dominio (o subdominio del demo)
- [ ] Sentry (free)

**Herramientas locales**
- [ ] Node 24 LTS
- [ ] pnpm
- [ ] Git
- [ ] Supabase CLI
- [ ] VS Code + extensiones (ESLint, Prettier, Tailwind)

**Proyectos**
- [ ] Crear proyecto Supabase `dental-demo`
- [ ] Guardar `Project URL`, `anon key` y `service_role key`
- [ ] Crear proyecto Vercel y vincular el repo
- [ ] Configurar variables de entorno (Anexo A)
- [ ] **Iniciar el trámite de Meta** (no dejarlo para el final)

---

### Semana 1 — Fundaciones

**Tareas**
- [ ] Crear repo y app Next.js con TypeScript, Tailwind y App Router.
- [ ] Inicializar shadcn/ui y componentes base (button, input, table, dialog, tabs, badge, toast).
- [ ] Configurar `@supabase/ssr` (clientes browser/server/admin).
- [ ] Implementar login y middleware de protección.
- [ ] Trigger para crear `profiles` al registrar usuario en Auth.
- [ ] Migración inicial con todas las tablas del Anexo B.
- [ ] Activar RLS y políticas básicas por `clinic_id` y rol.
- [ ] Script de seed con clínica, 2 usuarios, ~20 pacientes y citas.
- [ ] Layout con navegación lateral y guard de sesión.
- [ ] Deploy de preview en Vercel.
- [ ] Iniciar Meta: app, número de prueba, plantillas, webhook.

**Criterio de aceptación:** login funciona con los dos roles; el seed recrea el demo en menos de 1 minuto; el deploy de preview está accesible.

---

### Semana 2 — Pacientes y expediente

**Tareas**
- [ ] Lista de pacientes con búsqueda y paginación.
- [ ] Alta/edición con Zod + react-hook-form.
- [ ] Normalización de teléfono a E.164.
- [ ] Aviso de posible duplicado (nombre + teléfono).
- [ ] Ficha con tabs (Datos, Historia, Notas, Citas, Cuenta).
- [ ] Historia clínica con secciones e indicador de incompleta.
- [ ] Notas clínicas: crear borrador, finalizar, listar, ver detalle.
- [ ] Bloqueo de edición de notas finalizadas en servidor.
- [ ] Restricción de acceso clínico para `reception`.
- [ ] Auditoría de creación/modificación.

**Criterio de aceptación:** recepción no puede leer ni invocar endpoints de notas clínicas; una nota finalizada no se puede editar.

---

### Semana 3 — Agenda

**Tareas**
- [ ] Vista día y semana con grid responsive.
- [ ] Crear cita desde agenda y desde paciente.
- [ ] Editar, reprogramar y cancelar.
- [ ] Cambio de estado con historial.
- [ ] Detección de solapamiento por profesional.
- [ ] Filtro por profesional.
- [ ] Vista de citas del paciente.
- [ ] Dashboard "Hoy" con indicadores básicos.

**Criterio de aceptación:** una cita solapada del mismo profesional se bloquea con aviso; el cambio de estado queda registrado.

---

### Semana 4 — WhatsApp

**Tareas**
- [ ] Interfaz `WhatsAppProvider` y fábrica por variable de entorno.
- [ ] Implementar `CloudApiProvider` (Graph API).
- [ ] Implementar `DeepLinkProvider` como respaldo.
- [ ] Tabla y CRUD de plantillas (solo lectura en demo).
- [ ] Botón "Enviar confirmación" en detalle de cita.
- [ ] Webhook con verificación, validación Zod y actualización de estados.
- [ ] Cron diario de recordatorios (`vercel.json`).
- [ ] Bitácora de mensajes con estados y reintento.
- [ ] Consentimiento WhatsApp obligatorio para enviar.
- [ ] Prueba real al teléfono del prospecto.

**Criterio de aceptación:** un mensaje real llega al teléfono; al pulsar "Confirmar" la cita cambia a `confirmed` en segundos; el cron programa los recordatorios del día siguiente.

---

### Semana 5 — Finanzas (cobranza, pagos, saldos y caja)

**Tareas**
- [ ] Migración de `ledger_entries`, `payment_allocations` y `cash_sessions` con sus índices.
- [ ] Librería de ledger: cargo, pago, ajuste, reverso y cálculo de saldo (con pruebas unitarias).
- [ ] Tab "Cuenta" en la ficha del paciente con saldo y movimientos.
- [ ] Modal "Registrar cargo" (manual y desde cita completada).
- [ ] Modal "Registrar pago" con aplicación automática/manual y anticipo.
- [ ] Reverso con motivo obligatorio (solo admin).
- [ ] Pantalla de caja: abrir la caja del día, resumen de cobros, cerrar con monto contado y diferencia.
- [ ] Resumen de cobros del día/mes en dashboard.
- [ ] Permisos: recepción no revierte; la caja del día es compartida.
- [ ] Seed con cargos, pagos y una caja abierta.

**Criterio de aceptación:** el saldo coincide con el ledger; un pago revertido no desaparece; la caja cierra con diferencia registrada; solo el admin puede revertir.

---

### Semana 6 — Pulido y demo

**Tareas**
- [ ] Datos de demo realistas y coherentes.
- [ ] Script `reset-demo.ts` para restaurar el estado antes de cada presentación.
- [ ] Responsive en tablet y teléfono.
- [ ] Manejo de errores y estados vacíos.
- [ ] Sentry configurado.
- [ ] Test E2E de Playwright del flujo completo.
- [ ] Ensayo del guion de demo con un teléfono real.
- [ ] Deploy de producción y dominio.
- [ ] Documento de operación: cómo sembrar, reiniciar y desplegar.

**Criterio de aceptación:** el flujo completo se ejecuta en menos de 12 minutos, sin errores, y el mensaje de WhatsApp llega en vivo.

---

## 11. Guion de demo (10–12 minutos)

| Paso | Acción | Qué se demuestra |
|---|---|---|
| 1 | Login como recepción | Dashboard con citas de hoy |
| 2 | Alta de paciente con teléfono y consentimiento | Captura de datos y opt-in |
| 3 | Agendar cita para mañana | Agenda y disponibilidad |
| 4 | Intentar solapar la cita | Bloqueo de conflictos |
| 5 | Enviar confirmación por WhatsApp | Mensaje real con botones |
| 6 | El prospecto pulsa "Confirmar" | Actualización automática del estado |
| 7 | Cambiar a vista odontólogo | Permisos por rol |
| 8 | Abrir expediente e historia clínica | Expediente estructurado |
| 9 | Crear y finalizar una nota | Trazabilidad clínica |
| 10 | Abrir bitácora y recordatorio programado | Automatización y seguimiento |
| 11 | Registrar cobro y cerrar caja | Cobranza, saldo y corte de caja |

**Cierre comercial:** "Todo corre sobre la base de datos dedicada de su clínica, con recordatorios automáticos que reducen las ausencias y control de cobros con corte de caja."

**Antes de la reunión:**
- Agregar el teléfono del prospecto como destinatario verificado en Meta.
- Ejecutar `reset-demo.ts`.
- Probar el envío de WhatsApp.
- Probar el cobro y el corte de caja.
- Tener el `DeepLinkProvider` listo como respaldo.

---

## 12. Costos

| Servicio | Mensual |
|---|---|
| Supabase Pro (1 proyecto) | USD $25 |
| Vercel Pro | ~USD $20 |
| WhatsApp (uso bajo) | < USD $5 |
| Dominio | ~USD $1 |
| **Total** | **~USD $50/mes** |

> Finanzas no agrega costo de infraestructura: usa el mismo Postgres. Solo suma ~1–1.5 semanas de desarrollo.

**Escalabilidad (una BD por cliente):**
- 1 cliente: ~$25 (Supabase) + Vercel.
- 5 clientes: ~$65 (Supabase: $25 + 5×$10 − $10 de crédito) + Vercel.
- Cada cliente adicional suma ~$10/mes de cómputo.

---

## 13. Riesgos y mitigación

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Meta tarda en aprobar plantillas o verificar negocio | Alto | Iniciar en la semana 1; fallback `deep_link` |
| Token temporal de Meta expira | Alto | Usar token permanente de System User |
| Límite de destinatarios del número de prueba | Medio | Registrar el teléfono del prospecto con antelación |
| Supabase Free se pausa | Alto | Usar Pro desde el inicio |
| Datos de demo inconsistentes | Medio | `reset-demo.ts` antes de cada presentación |
| Webhook no llega en vivo | Alto | Reintentos, botón de actualización manual, logs |
| RLS mal configurado | Alto | Políticas por `clinic_id` + pruebas de acceso |
| Lógica de saldos/anticipos incorrecta | Alto | Pruebas unitarias del ledger; montos en centavos; casos de pago parcial y anticipo |
| Descuadre de caja | Medio | Cierre con esperado vs contado y diferencia registrada |
| Reversos mal usados | Medio | Solo admin, motivo obligatorio y auditoría |
| Scope creep | Medio | Todo lo nuevo va a Fase 2, no al demo |
| Un solo desarrollador | Medio | Repo, documentación y despliegue reproducibles |
| Prometer odontograma en el demo | Bajo | Decir explícitamente "siguiente fase" |

---

## 14. Criterios de aceptación

El demo está listo cuando:

- [ ] Un usuario `admin` y uno `reception` pueden iniciar sesión.
- [ ] Recepción **no** puede ver historia clínica ni notas.
- [ ] Se puede registrar un paciente con teléfono y consentimiento.
- [ ] Se puede agendar, reprogramar y cancelar una cita.
- [ ] El solapamiento del mismo profesional se bloquea.
- [ ] Se puede registrar y finalizar una nota clínica.
- [ ] Una nota finalizada no se puede editar.
- [ ] Se envía un WhatsApp real con botones.
- [ ] La respuesta del paciente actualiza el estado de la cita.
- [ ] El cron programa y envía recordatorios del día siguiente.
- [ ] La bitácora muestra estados de entrega.
- [ ] Se puede registrar un cargo manual y uno desde una cita completada.
- [ ] Se registran pagos totales, parciales y anticipos.
- [ ] El saldo del paciente coincide con el ledger (prueba automatizada).
- [ ] Un movimiento revertido queda visible con su reverso y motivo.
- [ ] Solo `admin` puede revertir movimientos.
- [ ] Todo el equipo ve y opera la misma caja del día; solo `admin` revierte movimientos.
- [ ] El cierre de caja registra monto esperado, contado y diferencia.
- [ ] El seed recrea el demo en menos de 1 minuto.
- [ ] El flujo completo se ejecuta en menos de 12 minutos.
- [ ] La app es usable en tablet y teléfono.
- [ ] No hay errores en consola ni en Sentry durante el flujo.
- [ ] El deploy de producción está accesible con HTTPS.

---

## 15. Fase 2 (después del demo)

Orden sugerido, una vez validado el interés comercial:

1. **Planes de tratamiento y presupuestos** con PDF y snapshot de precios.
2. **Catálogo de procedimientos**.
3. **Odontograma con superficies** y dentición temporal.
4. **Cobranza avanzada**: conciliación bancaria, terminales de pago, gastos y reportes financieros.
5. **Reportes básicos** y exportación CSV.
6. **Documentos y consentimientos** con PDF y almacenamiento privado.
7. **Imágenes clínicas** con galería.
8. **WABA por clínica** (onboarding de número propio).
9. **Administración SaaS** con provisioning automatizado.
10. **Inventario**.
11. **CFDI / facturación electrónica**.

---

## 16. Checklist de arranque

### Cuentas
- [ ] GitHub
- [ ] Vercel Pro
- [ ] Supabase Pro
- [ ] Meta Business
- [ ] Meta for Developers
- [ ] Dominio
- [ ] Sentry

### Software local
- [ ] Node 24 LTS
- [ ] pnpm
- [ ] Git
- [ ] Supabase CLI
- [ ] VS Code

### Configuración
- [ ] Proyecto Supabase creado
- [ ] Proyecto Vercel creado
- [ ] Variables de entorno cargadas
- [ ] App de Meta creada
- [ ] Número de prueba verificado
- [ ] Plantillas enviadas a aprobación
- [ ] Webhook configurado
- [ ] Token permanente de System User generado
- [ ] Montos y conceptos de demo definidos
- [ ] Caja de prueba abierta en el seed

---

## Anexo A — Variables de entorno

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# WhatsApp
WHATSAPP_PROVIDER=cloud_api          # cloud_api | deep_link
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_TOKEN=
WHATSAPP_VERIFY_TOKEN=

# Cron
CRON_SECRET=

# App
NEXT_PUBLIC_APP_URL=https://demo.tudominio.com
```

> `SUPABASE_SERVICE_ROLE_KEY` y `WHATSAPP_TOKEN` son secretos: solo en el servidor y en variables de entorno de Vercel.

---

## Anexo B — DDL resumido

```sql
-- ============================================================
-- Dental SaaS — Esquema del demo
-- ============================================================

create table clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'America/Mexico_City',
  phone text,
  address text,
  opening_hours jsonb,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  clinic_id uuid not null references clinics(id),
  full_name text not null,
  role text not null check (role in ('admin', 'reception')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  first_name text not null,
  last_name text not null,
  birth_date date,
  sex text,
  phone text not null,
  email text,
  address text,
  emergency_contact text,
  guardian_name text,
  guardian_phone text,
  admin_notes text,
  whatsapp_opt_in boolean not null default false,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table practitioners (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  profile_id uuid references profiles(id),
  display_name text not null,
  color text,
  active boolean not null default true
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  patient_id uuid not null references patients(id),
  practitioner_id uuid references practitioners(id),
  starts_at timestamptz not null,
  duration_min int not null default 30,
  reason text,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'confirmed', 'arrived', 'in_progress',
                      'completed', 'cancelled', 'no_show')),
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table appointment_status_history (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references appointments(id),
  from_status text,
  to_status text not null,
  changed_by uuid references profiles(id),
  changed_at timestamptz not null default now(),
  note text
);

create table medical_histories (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  patient_id uuid not null unique references patients(id),
  reason text,
  medical_background text,
  dental_background text,
  allergies text,
  medications text,
  conditions text,
  surgeries text,
  habits text,
  incomplete boolean not null default true,
  updated_by uuid references profiles(id),
  updated_at timestamptz not null default now()
);

create table clinical_notes (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  patient_id uuid not null references patients(id),
  appointment_id uuid references appointments(id),
  author_id uuid references profiles(id),
  status text not null default 'draft' check (status in ('draft', 'final')),
  reason text,
  observations text,
  diagnosis text,
  procedures text,
  plan text,
  evolution text,
  finalized_at timestamptz,
  created_at timestamptz not null default now()
);

create table whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  key text not null,
  name text not null,
  language text not null default 'es_MX',
  body_preview text,
  active boolean not null default true,
  unique (clinic_id, key)
);

create table whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  patient_id uuid references patients(id),
  appointment_id uuid references appointments(id),
  type text not null,
  provider text not null check (provider in ('cloud_api', 'deep_link')),
  to_phone text not null,
  template_key text,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'read', 'replied', 'failed')),
  external_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (appointment_id, type)
);

create table notification_jobs (
  id bigint generated always as identity primary key,
  clinic_id uuid not null references clinics(id),
  appointment_id uuid not null references appointments(id),
  type text not null,
  send_at timestamptz not null,
  sent_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  unique (appointment_id, type)
);

create table cash_sessions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  opened_by uuid not null references profiles(id),
  opened_at timestamptz not null default now(),
  opening_amount_cents integer not null default 0,
  closed_by uuid references profiles(id),
  closed_at timestamptz,
  counted_amount_cents integer,
  expected_amount_cents integer,
  difference_cents integer,
  status text not null default 'open' check (status in ('open', 'closed')),
  note text
);

create table ledger_entries (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  patient_id uuid not null references patients(id),
  appointment_id uuid references appointments(id),
  kind text not null check (kind in ('charge', 'payment', 'adjustment', 'reversal')),
  amount_cents integer not null,
  currency text not null default 'MXN',
  concept text not null,
  method text check (method in ('cash', 'transfer', 'card', 'other')),
  reference text,
  related_entry_id uuid references ledger_entries(id),
  cash_session_id uuid references cash_sessions(id),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  note text,
  check (amount_cents <> 0),
  check (
    (kind = 'charge' and amount_cents > 0) or
    (kind = 'payment' and amount_cents < 0) or
    (kind = 'adjustment') or
    (kind = 'reversal')
  )
);

create table payment_allocations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id),
  payment_entry_id uuid not null references ledger_entries(id),
  charge_entry_id uuid not null references ledger_entries(id),
  amount_cents integer not null check (amount_cents > 0),
  created_at timestamptz not null default now()
);

create table audit_events (
  id bigint generated always as identity primary key,
  clinic_id uuid references clinics(id),
  actor_id uuid references profiles(id),
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- Índices recomendados
create index on patients (clinic_id, last_name, first_name);
create index on patients (clinic_id, phone);
create index on appointments (clinic_id, starts_at);
create index on appointments (practitioner_id, starts_at);
create index on clinical_notes (clinic_id, patient_id, created_at desc);
create index on ledger_entries (clinic_id, patient_id, created_at desc);
create index on ledger_entries (clinic_id, created_at desc);
create index on ledger_entries (cash_session_id);
create index on payment_allocations (payment_entry_id);
create index on cash_sessions (clinic_id, opened_by, status);
create index on whatsapp_messages (clinic_id, created_at desc);
create index on notification_jobs (status, send_at);
```

**RLS:** activar en todas las tablas y crear políticas que filtren por `clinic_id` del usuario autenticado. La tabla `profiles` se usa para resolver clínica y rol.

**Trigger de perfil:**

```sql
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, clinic_id, full_name, role)
  values (
    new.id,
    (new.raw_user_meta_data->>'clinic_id')::uuid,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce(new.raw_user_meta_data->>'role', 'reception')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

---

## Anexo C — Comandos de referencia

### Crear el proyecto

```bash
pnpm create next-app@latest dental-saas --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd dental-saas
pnpm add @supabase/supabase-js @supabase/ssr zod react-hook-form @hookform/resolvers \
  date-fns date-fns-tz libphonenumber-js lucide-react sonner
pnpm add -D tsx vitest @playwright/test
pnpm dlx shadcn@latest init
```

### Supabase

```bash
npm install -D supabase
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase migration new init
npx supabase db push
npx supabase gen types typescript --linked > src/lib/supabase/database.types.ts
```

### Vercel

```bash
pnpm add -g vercel
vercel link
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel --prod
```

### Cron (`vercel.json`)

```json
{
  "crons": [
    {
      "path": "/api/cron/recordatorios",
      "schedule": "0 1 * * *"
    }
  ]
}
```

> `0 1 * * *` en UTC equivale a **19:00 en CDMX** (UTC-6, sin horario de verano).

### Seed y reset

```bash
pnpm tsx scripts/seed.ts
pnpm tsx scripts/reset-demo.ts
```

### Pruebas

```bash
pnpm vitest
pnpm vitest run tests/finanzas/ledger.test.ts   # saldos, parciales, anticipos y reversos
pnpm playwright test
```

---

**Fin del documento.**
