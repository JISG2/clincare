import { randomUUID } from "node:crypto";
import { addDaysToDateStr, localDateTimeToISO, todayInTz } from "@/lib/dates";
import type {
  Appointment,
  AppointmentStatus,
  ClinicalNote,
  DemoDb,
  LedgerEntry,
  MedicalHistory,
  OdontogramEvent,
  Patient,
  PaymentAllocation,
  User,
  WhatsAppMessage,
} from "./types";

interface PatientSeed {
  firstName: string;
  lastName: string;
  phone: string;
  birthDate: string;
  sex: "female" | "male";
  email: string;
  address: string;
}

const PATIENTS: PatientSeed[] = [
  { firstName: "María Fernanda", lastName: "López García", phone: "5551234567", birthDate: "1990-03-14", sex: "female", email: "maria.lopez@example.com", address: "Av. Reforma 120, CDMX" },
  { firstName: "Jorge", lastName: "Ramírez Solís", phone: "5552345678", birthDate: "1985-07-22", sex: "male", email: "jorge.ramirez@example.com", address: "Calle Durango 45, Roma Norte" },
  { firstName: "Ana Sofía", lastName: "Hernández Cruz", phone: "5553456789", birthDate: "1998-11-02", sex: "female", email: "ana.hernandez@example.com", address: "Av. Insurgentes 890, Del Valle" },
  { firstName: "Luis Alberto", lastName: "Martínez Ruiz", phone: "5554567890", birthDate: "1979-01-30", sex: "male", email: "luis.martinez@example.com", address: "Calle 5 de Mayo 12, Centro" },
  { firstName: "Gabriela", lastName: "Sánchez Vega", phone: "5555678901", birthDate: "1993-09-18", sex: "female", email: "gabriela.sanchez@example.com", address: "Av. Universidad 300, Coyoacán" },
  { firstName: "Roberto", lastName: "Díaz Ortega", phone: "5556789012", birthDate: "1968-05-09", sex: "male", email: "roberto.diaz@example.com", address: "Calle Ámsterdam 77, Condesa" },
  { firstName: "Paola", lastName: "Morales Jiménez", phone: "5557890123", birthDate: "2001-12-25", sex: "female", email: "paola.morales@example.com", address: "Av. Chapultepec 210, Juárez" },
  { firstName: "Fernando", lastName: "Castillo Reyes", phone: "5558901234", birthDate: "1988-04-11", sex: "male", email: "fernando.castillo@example.com", address: "Calle Orizaba 33, Roma Sur" },
  { firstName: "Daniela", lastName: "Torres Flores", phone: "5559012345", birthDate: "1995-08-07", sex: "female", email: "daniela.torres@example.com", address: "Av. Patriotismo 88, Escandón" },
  { firstName: "Miguel Ángel", lastName: "Vargas Peña", phone: "5550123456", birthDate: "1972-02-19", sex: "male", email: "miguel.vargas@example.com", address: "Calle Zapata 15, Portales" },
  { firstName: "Valeria", lastName: "Romero Aguilar", phone: "5551122334", birthDate: "1999-06-28", sex: "female", email: "valeria.romero@example.com", address: "Av. División del Norte 450" },
  { firstName: "Andrés", lastName: "Gutiérrez Lara", phone: "5552233445", birthDate: "1982-10-05", sex: "male", email: "andres.gutierrez@example.com", address: "Calle Xola 180, Narvarte" },
  { firstName: "Camila", lastName: "Medina Rojas", phone: "5553344556", birthDate: "2004-01-16", sex: "female", email: "camila.medina@example.com", address: "Av. Tláhuac 620, Iztapalapa" },
  { firstName: "Ricardo", lastName: "Navarro Silva", phone: "5554455667", birthDate: "1976-03-03", sex: "male", email: "ricardo.navarro@example.com", address: "Calle Sinaloa 41, Roma Norte" },
  { firstName: "Sofía", lastName: "Castro Molina", phone: "5555566778", birthDate: "1991-07-12", sex: "female", email: "sofia.castro@example.com", address: "Av. Revolución 900, Mixcoac" },
  { firstName: "Emilio", lastName: "Rojas Ponce", phone: "5556677889", birthDate: "1987-11-29", sex: "male", email: "emilio.rojas@example.com", address: "Calle Colima 60, Roma Norte" },
  { firstName: "Regina", lastName: "Ibarra Núñez", phone: "5557788990", birthDate: "2000-05-21", sex: "female", email: "regina.ibarra@example.com", address: "Av. Coyoacán 210, Del Valle" },
  { firstName: "Héctor", lastName: "Ortiz Cabrera", phone: "5558899001", birthDate: "1965-09-08", sex: "male", email: "hector.ortiz@example.com", address: "Calle Morelos 22, Tlalpan" },
  { firstName: "Ximena", lastName: "Delgado Suárez", phone: "5559900112", birthDate: "1996-12-13", sex: "female", email: "ximena.delgado@example.com", address: "Av. Universidad 1200, Copilco" },
  { firstName: "Diego", lastName: "Campos Herrera", phone: "5551011123", birthDate: "1983-06-02", sex: "male", email: "diego.campos@example.com", address: "Calle Cuauhtémoc 90, Centro" },
];

const REASONS = [
  "Consulta de valoración",
  "Limpieza dental",
  "Revisión de ortodoncia",
  "Dolor dental",
  "Resina compuesta",
  "Extracción",
  "Blanqueamiento",
  "Endodoncia",
];

function iso(dateStr: string, time: string): string {
  return localDateTimeToISO(dateStr, time);
}

function endOf(startISO: string, minutes: number): string {
  return new Date(new Date(startISO).getTime() + minutes * 60_000).toISOString();
}

export function buildSeed(): DemoDb {
  const clinicId = randomUUID();
  const today = todayInTz();
  const yesterday = addDaysToDateStr(today, -1);
  const tomorrow = addDaysToDateStr(today, 1);
  const twoDaysAgo = addDaysToDateStr(today, -2);
  const threeDaysAgo = addDaysToDateStr(today, -3);
  const nextWeek = addDaysToDateStr(today, 7);

  const admin: User = {
    id: randomUUID(),
    clinicId,
    fullName: "Dra. Valentina Ríos",
    email: "admin@demo.mx",
    password: "demo123",
    role: "admin",
    active: true,
  };
  const reception: User = {
    id: randomUUID(),
    clinicId,
    fullName: "Ana Gómez",
    email: "recepcion@demo.mx",
    password: "demo123",
    role: "reception",
    active: true,
  };

  const patients: Patient[] = PATIENTS.map((p, index) => ({
    id: randomUUID(),
    clinicId,
    firstName: p.firstName,
    lastName: p.lastName,
    phone: p.phone,
    email: p.email,
    birthDate: p.birthDate,
    sex: p.sex,
    address: p.address,
    notes:
      index === 0
        ? "Paciente con seguro dental. Prefiere citas por la mañana."
        : index === 5
          ? "Sensibilidad dental en molares inferiores."
          : "",
    consent: index !== 17,
    status: "active",
    createdAt: new Date(Date.now() - (30 - index) * 86_400_000).toISOString(),
  }));

  const appointments: Appointment[] = [];
  const pushAppointment = (
    patientIndex: number,
    dateStr: string,
    time: string,
    minutes: number,
    reason: string,
    status: AppointmentStatus,
    notes = "",
  ) => {
    const startsAt = iso(dateStr, time);
    const appointment: Appointment = {
      id: randomUUID(),
      clinicId,
      patientId: patients[patientIndex].id,
      practitionerId: admin.id,
      startsAt,
      endsAt: endOf(startsAt, minutes),
      reason,
      status,
      notes,
      createdAt: new Date(new Date(startsAt).getTime() - 2 * 86_400_000).toISOString(),
    };
    appointments.push(appointment);
    return appointment;
  };

  const a1 = pushAppointment(0, today, "09:00", 45, REASONS[0], "confirmed");
  const a2 = pushAppointment(1, today, "10:00", 30, REASONS[1], "arrived");
  pushAppointment(2, today, "10:30", 30, REASONS[2], "scheduled");  const a4 = pushAppointment(3, today, "11:30", 60, REASONS[4], "confirmed", "Paciente con sensibilidad.");
  pushAppointment(4, today, "13:00", 45, REASONS[3], "completed");
  pushAppointment(5, today, "16:00", 45, REASONS[0], "scheduled");
  pushAppointment(6, today, "17:00", 30, REASONS[7], "in_progress");
  pushAppointment(7, tomorrow, "09:30", 30, REASONS[1], "scheduled");
  pushAppointment(8, tomorrow, "11:00", 45, REASONS[0], "scheduled");
  pushAppointment(9, tomorrow, "12:30", 60, REASONS[5], "confirmed");
  pushAppointment(10, tomorrow, "16:30", 30, REASONS[2], "scheduled");
  const past1 = pushAppointment(11, yesterday, "10:00", 45, REASONS[0], "completed");
  const past2 = pushAppointment(12, twoDaysAgo, "11:00", 30, REASONS[1], "completed");
  pushAppointment(13, threeDaysAgo, "17:00", 30, REASONS[3], "no_show");
  pushAppointment(14, threeDaysAgo, "09:30", 60, REASONS[6], "completed");
  pushAppointment(15, nextWeek, "10:00", 45, REASONS[2], "scheduled");

  // Historias clínicas de ejemplo
  const medicalHistories: MedicalHistory[] = patients.slice(0, 6).map((patient, index) => ({
    patientId: patient.id,
    reason: index % 2 === 0 ? "Revisión rutinaria" : "Dolor al masticar",
    medicalBackground: index === 1 ? "Hipertensión controlada" : "",
    dentalBackground:
      index === 2 ? "Ortodoncia hace 5 años" : index === 4 ? "Extracción de tercer molar" : "",
    allergies: index === 3 ? "Penicilina" : "Ninguna conocida",
    medications: index === 1 ? "Losartán 50 mg" : "",
    conditions: index === 1 ? "Hipertensión" : "",
    surgeries: index === 4 ? "Apendicectomía (2010)" : "",
    habits: index === 2 ? "Bruxismo nocturno" : "",
    incomplete: index === 5,
    updatedAt: new Date(Date.now() - index * 86_400_000).toISOString(),
  }));

  // Notas clínicas de citas pasadas
  const clinicalNotes: ClinicalNote[] = [
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[11].id,
      appointmentId: past1.id,
      authorId: admin.id,
      status: "final",
      reason: "Dolor en molar superior derecho",
      observations: "Sensibilidad a la percusión, sin inflamación visible.",
      diagnosis: "Caries oclusal en pieza 16.",
      procedures: "Resina compuesta en pieza 16.",
      plan: "Control en 6 meses.",
      evolution: "Buena respuesta, sin dolor posterior.",
      finalizedAt: new Date(Date.now() - 86_400_000).toISOString(),
      createdAt: new Date(Date.now() - 86_500_000).toISOString(),
    },
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[12].id,
      appointmentId: past2.id,
      authorId: admin.id,
      status: "final",
      reason: "Limpieza semestral",
      observations: "Sarro ligero en sector anterior.",
      diagnosis: "Gingivitis leve.",
      procedures: "Profilaxis y aplicación de flúor.",
      plan: "Reforzar técnica de cepillado.",
      evolution: "Sin complicaciones.",
      finalizedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      createdAt: new Date(Date.now() - 2 * 86_400_000 + 3_600_000).toISOString(),
    },
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[4].id,
      appointmentId: appointments[4].id,
      authorId: admin.id,
      status: "draft",
      reason: "Dolor dental",
      observations: "Dolor provocado en pieza 36.",
      diagnosis: "",
      procedures: "",
      plan: "",
      evolution: "",
      finalizedAt: null,
      createdAt: new Date(Date.now() - 3_600_000).toISOString(),
    },
  ];

  // Caja: una sola caja del día (compartida) y un corte de ayer para historial
  const todayCashId = randomUUID();
  const yesterdayCashId = randomUUID();
  const openedAt = iso(today, "09:00");
  const cashSessions: DemoDb["cashSessions"] = [
    {
      id: todayCashId,
      clinicId,
      openedBy: reception.id,
      openedAt,
      openingAmountCents: 50_000,
      closedBy: null,
      closedAt: null,
      countedAmountCents: null,
      expectedAmountCents: null,
      differenceCents: null,
      status: "open",
      note: "",
    },
    {
      id: yesterdayCashId,
      clinicId,
      openedBy: reception.id,
      openedAt: iso(yesterday, "09:00"),
      openingAmountCents: 50_000,
      closedBy: reception.id,
      closedAt: iso(yesterday, "19:00"),
      countedAmountCents: 100_000,
      expectedAmountCents: 100_000,
      differenceCents: 0,
      status: "closed",
      note: "Corte sin diferencias.",
    },
  ];

  const ledgerEntries: LedgerEntry[] = [];
  const addEntry = (
    entry: Omit<LedgerEntry, "id" | "clinicId" | "currency" | "reference" | "relatedEntryId" | "voidedAt" | "voidReason"> &
      Partial<Pick<LedgerEntry, "reference" | "relatedEntryId" | "voidedAt" | "voidReason">>,
  ) => {
    const full: LedgerEntry = {
      id: randomUUID(),
      clinicId,
      currency: "MXN",
      reference: "",
      relatedEntryId: null,
      voidedAt: null,
      voidReason: "",
      ...entry,
    };
    ledgerEntries.push(full);
    return full;
  };

  const paymentAllocations: PaymentAllocation[] = [];

  // Paciente 0: cargo 800, pago parcial 500 (ayer, efectivo, recepción)
  const charge1 = addEntry({
    patientId: patients[0].id,
    appointmentId: null,
    kind: "charge",
    amountCents: 80_000,
    concept: "Consulta de valoración",
    method: null,
    cashSessionId: null,
    createdBy: reception.id,
    createdAt: iso(yesterday, "10:05"),
    note: "",
  });
  const pay1 = addEntry({
    patientId: patients[0].id,
    appointmentId: null,
    kind: "payment",
    amountCents: -50_000,
    concept: "Pago parcial en efectivo",
    method: "cash",
    cashSessionId: yesterdayCashId,
    createdBy: reception.id,
    createdAt: iso(yesterday, "10:10"),
    note: "",
  });
  paymentAllocations.push({
    id: randomUUID(),
    clinicId,
    paymentEntryId: pay1.id,
    chargeEntryId: charge1.id,
    amountCents: 50_000,
    createdAt: pay1.createdAt,
    voidedAt: null,
  });

  // Paciente 1: dos cargos, pago total por transferencia
  const charge2a = addEntry({
    patientId: patients[1].id,
    appointmentId: null,
    kind: "charge",
    amountCents: 120_000,
    concept: "Resina compuesta",
    method: null,
    cashSessionId: null,
    createdBy: admin.id,
    createdAt: iso(twoDaysAgo, "11:40"),
    note: "",
  });
  const charge2b = addEntry({
    patientId: patients[1].id,
    appointmentId: null,
    kind: "charge",
    amountCents: 60_000,
    concept: "Profilaxis",
    method: null,
    cashSessionId: null,
    createdBy: admin.id,
    createdAt: iso(twoDaysAgo, "11:45"),
    note: "",
  });
  const pay2 = addEntry({
    patientId: patients[1].id,
    appointmentId: null,
    kind: "payment",
    amountCents: -180_000,
    concept: "Pago total por transferencia",
    method: "transfer",
    cashSessionId: null,
    createdBy: reception.id,
    createdAt: iso(twoDaysAgo, "12:10"),
    reference: "SPEI 88213",
    note: "",
  });
  paymentAllocations.push(
    {
      id: randomUUID(),
      clinicId,
      paymentEntryId: pay2.id,
      chargeEntryId: charge2a.id,
      amountCents: 120_000,
      createdAt: pay2.createdAt,
      voidedAt: null,
    },
    {
      id: randomUUID(),
      clinicId,
      paymentEntryId: pay2.id,
      chargeEntryId: charge2b.id,
      amountCents: 60_000,
      createdAt: pay2.createdAt,
      voidedAt: null,
    },
  );

  // Paciente 2: anticipo sin cargo
  addEntry({
    patientId: patients[2].id,
    appointmentId: null,
    kind: "payment",
    amountCents: -50_000,
    concept: "Anticipo para tratamiento",
    method: "cash",
    cashSessionId: yesterdayCashId,
    createdBy: reception.id,
    createdAt: iso(yesterday, "16:20"),
    note: "Se aplicará al siguiente cargo.",
  });

  // Paciente 4: cobro de hoy (cita completada) en efectivo
  const charge3 = addEntry({
    patientId: patients[4].id,
    appointmentId: appointments[4].id,
    kind: "charge",
    amountCents: 80_000,
    concept: "Consulta de valoración",
    method: null,
    cashSessionId: null,
    createdBy: reception.id,
    createdAt: iso(today, "13:50"),
    note: "",
  });
  const pay3 = addEntry({
    patientId: patients[4].id,
    appointmentId: appointments[4].id,
    kind: "payment",
    amountCents: -80_000,
    concept: "Pago en efectivo",
    method: "cash",
    cashSessionId: todayCashId,
    createdBy: reception.id,
    createdAt: iso(today, "13:52"),
    note: "",
  });
  paymentAllocations.push({
    id: randomUUID(),
    clinicId,
    paymentEntryId: pay3.id,
    chargeEntryId: charge3.id,
    amountCents: 80_000,
    createdAt: pay3.createdAt,
    voidedAt: null,
  });

  // Paciente 3: cargo de hoy pendiente (para demostrar cobro)
  addEntry({
    patientId: patients[3].id,
    appointmentId: a4.id,
    kind: "charge",
    amountCents: 145_000,
    concept: "Resina compuesta + revisión",
    method: null,
    cashSessionId: null,
    createdBy: admin.id,
    createdAt: iso(today, "11:55"),
    note: "Pendiente de cobro.",
  });

  // Odontograma: eventos append-only de ejemplo
  const odontogramEvents: OdontogramEvent[] = [
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[0].id,
      tooth: "16",
      condition: "caries",
      stage: "observed",
      note: "Caries oclusal profunda",
      authorId: admin.id,
      createdAt: iso(twoDaysAgo, "10:15"),
    },
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[0].id,
      tooth: "16",
      condition: "restoration",
      stage: "performed",
      note: "Resina compuesta",
      authorId: admin.id,
      createdAt: iso(twoDaysAgo, "11:30"),
    },
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[0].id,
      tooth: "36",
      condition: "endodontics",
      stage: "planned",
      note: "Proponer endodoncia",
      authorId: admin.id,
      createdAt: iso(yesterday, "12:00"),
    },
    {
      id: randomUUID(),
      clinicId,
      patientId: patients[1].id,
      tooth: "11",
      condition: "crown",
      stage: "performed",
      note: "Corona de porcelana",
      authorId: admin.id,
      createdAt: iso(twoDaysAgo, "11:50"),
    },
  ];

  // Mensajes de WhatsApp
  const waMessages: WhatsAppMessage[] = [];
  const waBase = new Date(Date.now() - 3 * 3_600_000).toISOString();
  const addWa = (
    appointment: Appointment,
    patientIndex: number,
    template: string,
    body: string,
    status: WhatsAppMessage["status"],
    offsetMinutes: number,
  ) => {
    const createdAt = new Date(new Date(waBase).getTime() + offsetMinutes * 60_000).toISOString();
    waMessages.push({
      id: randomUUID(),
      clinicId,
      patientId: patients[patientIndex].id,
      appointmentId: appointment.id,
      to: patients[patientIndex].phone,
      template,
      body,
      provider: "deep_link",
      status,
      externalId: "",
      error: "",
      direction: "outbound",
      createdAt,
      updatedAt: createdAt,
    });
  };
  addWa(a1, 0, "confirmacion_cita", `Hola María Fernanda, su cita en Clínica Dental Sonrisa Viva es hoy a las 09:00. ¿Nos confirma su asistencia?`, "replied", 0);
  addWa(a2, 1, "confirmacion_cita", `Hola Jorge, su cita en Clínica Dental Sonrisa Viva es hoy a las 10:00. ¿Nos confirma su asistencia?`, "read", 15);
  addWa(a4, 3, "confirmacion_cita", `Hola Luis Alberto, su cita en Clínica Dental Sonrisa Viva es hoy a las 11:30. ¿Nos confirma su asistencia?`, "delivered", 30);
  const t1 = appointments[7];
  addWa(t1, 7, "recordatorio_cita", `Hola Fernando, le recordamos su cita de mañana a las 09:30 en Clínica Dental Sonrisa Viva.`, "sent", 45);
  waMessages.push({
    id: randomUUID(),
    clinicId,
    patientId: patients[0].id,
    appointmentId: a1.id,
    to: patients[0].phone,
    template: "respuesta_paciente",
    body: "Sí, confirmo. ¡Gracias!",
    provider: "deep_link",
    status: "replied",
    externalId: "",
    error: "",
    direction: "inbound",
    createdAt: new Date(new Date(waBase).getTime() + 20 * 60_000).toISOString(),
    updatedAt: new Date(new Date(waBase).getTime() + 20 * 60_000).toISOString(),
  });

  return {
    version: 2,
    clinic: {
      id: clinicId,
      name: "Clínica Dental Sonrisa Viva",
      timezone: "America/Mexico_City",
      phone: "55 5555 1234",
      address: "Av. Reforma 120, Col. Juárez, CDMX",
      openingHours: { start: "09:00", end: "19:00" },
      consultationPriceCents: 80_000,
    },
    users: [admin, reception],
    patients,
    medicalHistories,
    appointments,
    clinicalNotes,
    odontogramEvents,
    ledgerEntries,
    paymentAllocations,
    cashSessions,
    whatsappMessages: waMessages,
    auditEvents: [],
  };
}
