import { cn } from "@/lib/utils";

export type BadgeTone =
  | "gray"
  | "green"
  | "amber"
  | "blue"
  | "red"
  | "teal"
  | "violet"
  | "slate";

const TONES: Record<BadgeTone, string> = {
  gray: "bg-subtle text-ink-soft ring-line",
  slate: "bg-slate-800 text-white ring-slate-800",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  blue: "bg-sky-50 text-sky-700 ring-sky-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  teal: "bg-brand-50 text-brand-700 ring-brand-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({
  tone = "gray",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
