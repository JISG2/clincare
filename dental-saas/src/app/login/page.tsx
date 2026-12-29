import { redirect } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { quickLoginAction } from "@/lib/actions/auth";
import { LoginForm } from "./login-form";

const FEATURES = [
  {
    icon: CalendarDays,
    title: "Agenda sin choques",
    text: "Citas por día y semana, estados y control de solapamientos.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp automático",
    text: "Confirmaciones y recordatorios con acuse de entrega.",
  },
  {
    icon: Wallet,
    title: "Cobros y caja",
    text: "Cargos, pagos parciales, anticipos y corte de caja diario.",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session) redirect("/dashboard");
  const params = await searchParams;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-teal-900 px-8 py-10 text-white lg:w-[55%] lg:px-16 lg:py-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight">Dentalia</p>
              <p className="text-[11px] text-white/60">
                Gestión odontológica
              </p>
            </div>
          </div>

          <h1 className="mt-12 max-w-md text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">
            Menos llamadas, menos ausencias, más sillas ocupadas.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
            El sistema que ordena la agenda, el expediente y los cobros de tu
            consultorio, y confirma cada cita por WhatsApp.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm"
                >
                  <Icon className="h-5 w-5 text-brand-200" />
                  <p className="mt-3 text-sm font-semibold">{feature.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/60">
                    {feature.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-white/55">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Datos aislados por clínica
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" /> Hecho para México
          </span>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
              Demo comercial
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
              Bienvenida de nuevo
            </h2>
            <p className="mt-1 text-sm text-muted">
              Entra con uno de los usuarios de demostración.
            </p>
          </div>

          {params.error ? (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
              No se encontró ese usuario de demo.
            </p>
          ) : null}

          <LoginForm />

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-elevated" />
            <span className="text-[11px] uppercase tracking-wide text-faint">
              Acceso rápido
            </span>
            <div className="h-px flex-1 bg-elevated" />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <form action={quickLoginAction}>
              <input type="hidden" name="email" value="admin@demo.mx" />
              <button
                type="submit"
                className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-left text-xs shadow-sm transition hover:border-brand-300 hover:bg-brand-50"
              >
                <span className="block font-semibold text-ink">
                  Dra. Valentina
                </span>
                <span className="text-faint">Odontóloga / Admin</span>
              </button>
            </form>
            <form action={quickLoginAction}>
              <input type="hidden" name="email" value="recepcion@demo.mx" />
              <button
                type="submit"
                className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-left text-xs shadow-sm transition hover:border-brand-300 hover:bg-brand-50"
              >
                <span className="block font-semibold text-ink">
                  Ana Gómez
                </span>
                <span className="text-faint">Recepción</span>
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-faint">
            Demo con datos ficticios. Contraseña:{" "}
            <span className="font-mono text-muted">demo123</span>
          </p>
        </div>
      </section>
    </div>
  );
}
