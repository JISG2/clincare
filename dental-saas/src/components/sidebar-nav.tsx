"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Settings,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/labels";
import type { SessionUser } from "@/lib/store/types";
import { logoutAction } from "@/lib/actions/auth";
import { ThemeToggle, ThemeToggleCompact } from "./theme-toggle";

const NAV = [
  { href: "/dashboard", label: "Hoy", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/pacientes", label: "Pacientes", icon: Users },
  { href: "/caja", label: "Caja", icon: Wallet },
  { href: "/whatsapp", label: "WhatsApp", icon: MessageCircle },
];

export function SidebarNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();

  const items = [...NAV];
  if (user.role === "admin") {
    items.push({ href: "/configuracion", label: "Configuración", icon: Settings });
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface md:flex">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold tracking-tight text-ink">
            Dentalia
          </p>
          <p className="text-[11px] text-faint">Gestión odontológica</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {items.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-50 text-brand-800"
                  : "text-ink-soft hover:bg-subtle hover:text-ink",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  active ? "text-brand-600" : "text-faint",
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <div className="mb-3">
          <ThemeToggle />
        </div>
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {initials(user.fullName)}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium text-ink">
              {user.fullName}
            </p>
            <p className="truncate text-[11px] text-faint">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Cerrar sesión"
              className="rounded-md p-1.5 text-faint transition hover:bg-subtle hover:text-ink-soft"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}

export function MobileNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const items = [...NAV];
  if (user.role === "admin") {
    items.push({ href: "/configuracion", label: "Ajustes", icon: Settings });
  }

  return (
    <div className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur md:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold">Dentalia</span>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggleCompact />
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-muted transition hover:bg-subtle hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" /> Salir
            </button>
          </form>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-2 pb-2 scroll-thin">
        {items.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
                active
                  ? "bg-brand-50 text-brand-800"
                  : "text-muted hover:bg-subtle",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
