# Dentalia — demo comercial

Sistema de gestión para consultorios dentales: agenda, expediente, finanzas y
mensajes de WhatsApp.

## Arranque rápido

```bash
pnpm install
pnpm db:seed
pnpm dev
```

Abre `http://localhost:3000` e inicia sesión:

| Usuario | Correo | Contraseña | Rol |
| --- | --- | --- | --- |
| Dra. Valentina Ríos | `admin@demo.mx` | `demo123` | Odontóloga / admin |
| Ana Gómez | `recepcion@demo.mx` | `demo123` | Recepción |

Los datos del demo viven en `.data/demo.json` y se regeneran con:

```bash
pnpm db:reset
```

También se pueden restaurar desde **Configuración → Datos de demostración**.

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Build de producción |
| `pnpm typecheck` | TypeScript sin emitir |
| `pnpm test` | Pruebas de finanzas con Vitest |
| `pnpm db:seed` | Crea el demo si no existe |
| `pnpm db:reset` | Borra y regenera los datos ficticios |

## Módulos

- **Hoy**: resumen de citas, cobros, saldos y caja del día.
- **Agenda**: citas por día, cambios de estado, reprogramación, cobro de consulta
  y envío de WhatsApp.
- **Pacientes**: expediente con pestañas Datos, Historia, Notas, Odontograma,
  Citas y Cuenta. Recepción no puede ver historia, notas ni odontograma.
- **Caja**: una sola caja del día por clínica, movimientos de todo el equipo y
  corte con diferencia.
- **WhatsApp**: recordatorios de mañana, envío manual y bitácora.
- **Configuración**: datos de la clínica, alta de colaboradores (rol, acceso y
  contraseña), conexión de WhatsApp y reset.
- **Tema**: selector de claro / oscuro / sistema en la barra lateral (y botón
  rápido en móvil), guardado en `localStorage` sin destello al cargar.

## Finanzas

- Los montos se guardan en **centavos MXN** (`integer`).
- El ledger es **append-only**: no se borra nada; los errores se revierten con un
  movimiento contrario y un motivo.
- `saldo del paciente = Σ amount_cents`.
- Los pagos se aplican a los cargos abiertos más antiguos. Un sobrante queda como
  anticipo / saldo a favor.
- Todos los pagos se ligan a la caja del día, compartida por toda la clínica.
- Todo el equipo ve la misma caja y su historial; solo el admin revierte.

## WhatsApp

La demo funciona en dos modos, controlados por `WHATSAPP_PROVIDER`:

- `deep_link` (por defecto): registra el mensaje y muestra un botón para abrir
  WhatsApp con el texto prellenado. No requiere credenciales.
- `cloud_api`: envía automáticamente con la Cloud API de Meta. Requiere
  `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TOKEN` y plantillas aprobadas.

El cron diario (`/api/cron/reminders`, ver `vercel.json`) manda el recordatorio
24 h a las citas de mañana cuando el proveedor es `cloud_api`.

Webhook de Meta: `/api/whatsapp/webhook`.

- `GET` valida `hub.verify_token` contra `WHATSAPP_VERIFY_TOKEN`.
- `POST` verifica `X-Hub-Signature-256` si existe `WHATSAPP_APP_SECRET`, guarda
  respuestas entrantes y actualiza estados entregado/leído/fallido. Si el
  paciente confirma, la cita pasa a `confirmed`.

## Ruta de producción (Supabase + Vercel)

El demo local no necesita Supabase. Para producción:

1. Crea un proyecto de Supabase por clínica.
2. Ejecuta `supabase/migrations/0001_init.sql`.
3. Crea los usuarios en Supabase Auth con metadata:
   `clinic_id`, `full_name`, `role` (`admin` | `reception`).
4. Configura las variables de `.env.example`.
5. Despliega en Vercel (región `us-east-1`) y configura el cron.

En el demo, el alta de colaboradores desde **Configuración** escribe en el store
local. En producción, ese mismo formulario debe invocar la Admin API de Supabase
Auth (`auth.admin.createUser`) con la metadata anterior; el trigger
`on_auth_user_created` crea el perfil y aplica RLS.

El esquema incluye RLS por clínica, restricción de notas clínicas al admin y
funciones RPC atómicas:

- `rpc_open_cash`, `rpc_close_cash`
- `rpc_register_charge`, `rpc_register_payment`, `rpc_reverse_entry`

La capa de datos del demo vive en `src/lib/store`; la capa Supabase en
`src/lib/supabase`. Al migrar, las pantallas se mantienen y cambian las
consultas/acciones por llamadas RPC.
