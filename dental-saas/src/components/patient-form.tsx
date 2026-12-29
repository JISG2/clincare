import type { Patient } from "@/lib/store/types";
import { Field, Input, Select, Textarea } from "@/components/ui/input";

export function PatientForm({ patient }: { patient?: Patient }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nombre(s)" className="sm:col-span-1">
        <Input
          name="firstName"
          defaultValue={patient?.firstName ?? ""}
          placeholder="María Fernanda"
          required
        />
      </Field>
      <Field label="Apellidos">
        <Input
          name="lastName"
          defaultValue={patient?.lastName ?? ""}
          placeholder="López García"
          required
        />
      </Field>
      <Field label="Teléfono (WhatsApp)" hint="10 dígitos, con lada local.">
        <Input
          name="phone"
          defaultValue={patient?.phone ?? ""}
          placeholder="55 1234 5678"
          required
        />
      </Field>
      <Field label="Correo electrónico">
        <Input
          name="email"
          type="email"
          defaultValue={patient?.email ?? ""}
          placeholder="paciente@correo.com"
        />
      </Field>
      <Field label="Fecha de nacimiento">
        <Input
          name="birthDate"
          type="date"
          defaultValue={patient?.birthDate ?? ""}
        />
      </Field>
      <Field label="Sexo">
        <Select name="sex" defaultValue={patient?.sex ?? ""}>
          <option value="">Sin especificar</option>
          <option value="female">Femenino</option>
          <option value="male">Masculino</option>
          <option value="other">Otro</option>
        </Select>
      </Field>
      <Field label="Dirección" className="sm:col-span-2">
        <Input
          name="address"
          defaultValue={patient?.address ?? ""}
          placeholder="Calle, número, colonia"
        />
      </Field>
      <Field
        label="Notas de recepción"
        className="sm:col-span-2"
        hint="Visibles para recepción. No son notas clínicas."
      >
        <Textarea
          name="notes"
          rows={3}
          defaultValue={patient?.notes ?? ""}
          placeholder="Preferencias de horario, alergias mencionadas, etc."
        />
      </Field>
      <label className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas/60 p-3 text-xs text-ink-soft sm:col-span-2">
        <input
          type="checkbox"
          name="consent"
          defaultChecked={patient?.consent ?? true}
          className="mt-0.5 h-4 w-4 rounded border-line-strong text-brand-600 focus:ring-brand-500"
        />
        <span>
          El paciente acepta recibir mensajes de WhatsApp relacionados con sus
          citas y atención. Se puede retirar en cualquier momento.
        </span>
      </label>
    </div>
  );
}
