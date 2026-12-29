import { z } from "zod";
import { PERMANENT_FDI } from "@/lib/odontogram";

export const patientSchema = z.object({
  firstName: z.string().trim().min(1, "El nombre es obligatorio").max(80),
  lastName: z.string().trim().min(1, "El apellido es obligatorio").max(80),
  phone: z
    .string()
    .trim()
    .min(10, "El teléfono debe tener al menos 10 dígitos")
    .max(20),
  email: z.string().trim().max(120),
  birthDate: z.string().trim(),
  sex: z.enum(["female", "male", "other", ""]),
  address: z.string().trim().max(200),
  notes: z.string().trim().max(1000),
  consent: z.string().optional(),
});

export const appointmentSchema = z.object({
  patientId: z.string().trim().min(1, "Selecciona un paciente"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  duration: z.coerce.number().int().min(10, "Duración mínima 10 min").max(240),
  reason: z.string().trim().min(1, "Escribe el motivo").max(160),
  notes: z.string().trim().max(500).optional().default(""),
  redirectTo: z.string().trim().optional().default("/agenda"),
});

export const noteSchema = z.object({
  patientId: z.string().trim().min(1),
  appointmentId: z.string().trim().optional().default(""),
  reason: z.string().trim().min(1, "El motivo es obligatorio").max(200),
  observations: z.string().trim().max(2000),
  diagnosis: z.string().trim().max(2000),
  procedures: z.string().trim().max(2000),
  plan: z.string().trim().max(2000),
  evolution: z.string().trim().max(2000),
  redirectTo: z.string().trim().optional().default(""),
});

export const odontogramEventSchema = z.object({
  patientId: z.string().trim().min(1),
  tooth: z
    .string()
    .trim()
    .refine((value) => PERMANENT_FDI.includes(value), "Pieza dental inválida"),
  condition: z.enum([
    "healthy",
    "caries",
    "restoration",
    "missing",
    "endodontics",
    "crown",
    "implant",
    "extraction_indicated",
    "sealant",
    "other",
  ]),
  stage: z.enum(["observed", "planned", "performed"]),
  note: z.string().trim().max(500).optional().default(""),
});

export const collaboratorSchema = z.object({
  fullName: z.string().trim().min(3, "Escribe el nombre completo").max(80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(5, "El correo es obligatorio")
    .max(120)
    .email("Escribe un correo válido"),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(72, "La contraseña es demasiado larga"),
  role: z.enum(["admin", "reception"]),
});

export const passwordResetSchema = z.object({
  userId: z.string().trim().min(1, "Selecciona un colaborador"),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(72, "La contraseña es demasiado larga"),
});

export function formObject(formData: FormData): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Datos inválidos";
}
