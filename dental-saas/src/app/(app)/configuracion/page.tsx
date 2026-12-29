import {
  Building2,
  KeyRound,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import { ROLE_LABELS } from "@/lib/labels";
import { centsToInput } from "@/lib/format";
import {
  createCollaboratorAction,
  resetCollaboratorPasswordAction,
  resetDemoAction,
  toggleCollaboratorAction,
  updateClinicAction,
} from "@/lib/actions/settings";
import { activeProvider } from "@/lib/whatsapp/provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { PageHeader } from "@/components/ui/page";

const SAVED_MESSAGES: Record<string, string> = {
  "1": "Configuración guardada.",
  clinic: "Configuración de la clínica guardada.",
  collaborator: "Colaborador registrado. Ya puede iniciar sesión.",
  updated: "Acceso del colaborador actualizado.",
  password: "Contraseña del colaborador actualizada.",
};

export default async function ConfiguracionPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const user = await requireAdmin();
  const params = await searchParams;
  const db = await readDb();
  const provider = activeProvider();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
  const maskedPhoneId = phoneId
    ? `${phoneId.slice(0, 4)}…${phoneId.slice(-4)}`
    : "";

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <PageHeader
        eyebrow="Administración"
        title="Configuración"
        subtitle="Datos de la clínica, usuarios y conexión de WhatsApp."
      />

      {params.saved ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {SAVED_MESSAGES[params.saved] ?? "Cambios guardados."}
        </div>
      ) : null}
      {params.error ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-faint" /> Datos de la clínica
            </CardTitle>
            <p className="mt-1 text-xs text-muted">
              Se usan en la agenda, los mensajes y los encabezados del sistema.
            </p>
          </CardHeader>
          <CardContent>
            <form action={updateClinicAction} className="space-y-4">
              <Field label="Nombre de la clínica">
                <Input name="name" defaultValue={db.clinic.name} required />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Teléfono">
                  <Input name="phone" defaultValue={db.clinic.phone} />
                </Field>
                <Field
                  label="Precio de consulta (MXN)"
                  hint="Se sugiere al cobrar una cita; siempre puedes ajustarlo."
                >
                  <Input
                    name="consultationPrice"
                    inputMode="decimal"
                    defaultValue={centsToInput(
                      db.clinic.consultationPriceCents ?? 80_000,
                    )}
                    required
                  />
                </Field>
              </div>
              <Field label="Dirección">
                <Input name="address" defaultValue={db.clinic.address} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Hora de apertura">
                  <Input
                    name="start"
                    type="time"
                    defaultValue={db.clinic.openingHours.start}
                  />
                </Field>
                <Field label="Hora de cierre">
                  <Input
                    name="end"
                    type="time"
                    defaultValue={db.clinic.openingHours.end}
                  />
                </Field>
              </div>
              <div className="flex justify-end border-t border-line pt-4">
                <SubmitButton>Guardar clínica</SubmitButton>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-faint" /> Colaboradores
            </CardTitle>
            <p className="mt-1 text-xs text-muted">
              Registra a tu equipo y controla quién puede entrar al sistema.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              action={createCollaboratorAction}
              className="rounded-lg border border-line bg-canvas/60 p-4"
            >
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                <UserPlus className="h-4 w-4 text-brand-600" /> Registrar
                colaborador
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nombre completo">
                  <Input
                    name="fullName"
                    placeholder="Ej. Ana Gómez"
                    required
                    minLength={3}
                    maxLength={80}
                  />
                </Field>
                <Field label="Correo electrónico">
                  <Input
                    name="email"
                    type="email"
                    placeholder="ana@clinica.mx"
                    required
                    maxLength={120}
                  />
                </Field>
                <Field
                  label="Contraseña temporal"
                  hint="Compártela con tu colaborador; puedes cambiarla aquí mismo."
                >
                  <Input
                    name="password"
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    required
                    minLength={6}
                    maxLength={72}
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Rol">
                  <Select name="role" defaultValue="reception">
                    <option value="reception">Recepción</option>
                    <option value="admin">Odontólogo / Admin</option>
                  </Select>
                </Field>
              </div>
              <div className="mt-4 flex justify-end">
                <SubmitButton pendingLabel="Registrando…">
                  <UserPlus className="h-4 w-4" /> Registrar colaborador
                </SubmitButton>
              </div>
            </form>

            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
              {db.users
                .filter((candidate) => candidate.clinicId === user.clinicId)
                .map((candidate) => (
                  <li key={candidate.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {candidate.fullName}
                          {candidate.id === user.id ? (
                            <span className="ml-2 text-[10px] font-normal text-faint">
                              (tú)
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-faint">
                          {candidate.email}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={candidate.role === "admin" ? "teal" : "gray"}
                        >
                          {ROLE_LABELS[candidate.role]}
                        </Badge>
                        <Badge tone={candidate.active ? "green" : "red"}>
                          {candidate.active ? "Activo" : "Inactivo"}
                        </Badge>
                        {candidate.id === user.id ? null : (
                          <form action={toggleCollaboratorAction}>
                            <input
                              type="hidden"
                              name="userId"
                              value={candidate.id}
                            />
                            <SubmitButton
                              variant={candidate.active ? "outline" : "success"}
                              size="sm"
                              pendingLabel="Guardando…"
                            >
                              {candidate.active
                                ? "Desactivar acceso"
                                : "Activar acceso"}
                            </SubmitButton>
                          </form>
                        )}
                      </div>
                    </div>
                    <details className="mt-2">
                      <summary className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted hover:text-ink-soft">
                        <KeyRound className="h-3.5 w-3.5" /> Restablecer
                        contraseña
                      </summary>
                      <form
                        action={resetCollaboratorPasswordAction}
                        className="mt-2 flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="hidden"
                          name="userId"
                          value={candidate.id}
                        />
                        <Input
                          name="password"
                          type="password"
                          placeholder="Nueva contraseña"
                          minLength={6}
                          maxLength={72}
                          autoComplete="new-password"
                          className="h-9 max-w-60"
                          required
                        />
                        <SubmitButton
                          variant="outline"
                          size="sm"
                          pendingLabel="Guardando…"
                        >
                          Actualizar
                        </SubmitButton>
                      </form>
                    </details>
                  </li>
                ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-faint" /> Conexión de
              WhatsApp
            </CardTitle>
            <p className="mt-1 text-xs text-muted">
              La demo funciona con enlace directo. La Cloud API se habilita con
              variables de entorno.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas/70 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-ink-soft">
                  Proveedor activo
                </p>
                <p className="text-[11px] text-muted">
                  {provider === "cloud_api"
                    ? "Meta Cloud API (envío automático)"
                    : "Enlace directo wa.me (envío manual desde el celular)"}
                </p>
              </div>
              <Badge tone={provider === "cloud_api" ? "green" : "amber"}>
                {provider === "cloud_api" ? "Cloud API" : "Enlace directo"}
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-line px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">
                  Phone Number ID
                </p>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {maskedPhoneId || "No configurado"}
                </p>
              </div>
              <div className="rounded-lg border border-line px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">
                  Token de acceso
                </p>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {process.env.WHATSAPP_TOKEN ? "Configurado" : "No configurado"}
                </p>
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-lg bg-brand-50/70 px-3 py-2 text-[11px] leading-relaxed text-brand-800">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Cada clínica tendrá su propia WABA. El número del SaaS se usa solo
              para la demo comercial.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-faint" /> Datos de
              demostración
            </CardTitle>
            <p className="mt-1 text-xs text-muted">
              Restaura pacientes, citas, movimientos y mensajes al estado inicial.
            </p>
          </CardHeader>
          <CardContent>
            <form
              action={resetDemoAction}
              className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-rose-700">
                  Esta acción borra los cambios del demo
                </p>
                <p className="text-[11px] text-rose-600/80">
                  Se vuelven a generar datos ficticios, incluyendo cajas abiertas.
                </p>
              </div>
              <SubmitButton variant="danger" pendingLabel="Restaurando…">
                <RotateCcw className="h-4 w-4" /> Restaurar demo
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
