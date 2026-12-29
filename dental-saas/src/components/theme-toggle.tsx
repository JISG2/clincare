"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme, type ThemePreference } from "./theme-provider";

const OPTIONS: readonly {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor },
];

/** Selector compacto de tema (claro / oscuro / sistema) para el escritorio. */
export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const active = OPTIONS.find((option) => option.value === preference);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between px-1">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-faint">
          Tema
        </span>
        <span className="text-[11px] font-medium text-muted">
          {active?.label ?? "Sistema"}
        </span>
      </div>
      <div
        role="group"
        aria-label="Tema de la interfaz"
        className="grid grid-cols-3 gap-1 rounded-lg bg-subtle p-1"
      >
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const selected = preference === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setPreference(value)}
              aria-label={`Tema ${label.toLowerCase()}`}
              aria-pressed={selected}
              title={label}
              className={cn(
                "flex min-w-0 items-center justify-center rounded-md py-1.5 transition",
                selected
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Botón compacto para alternar claro/oscuro en la barra móvil. */
export function ThemeToggleCompact() {
  const { resolved, setPreference } = useTheme();
  const Icon = resolved === "dark" ? Sun : Moon;
  const label =
    resolved === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";

  return (
    <button
      type="button"
      onClick={() => setPreference(resolved === "dark" ? "light" : "dark")}
      aria-label={label}
      title={label}
      className="rounded-md p-1.5 text-muted transition hover:bg-subtle hover:text-ink"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
