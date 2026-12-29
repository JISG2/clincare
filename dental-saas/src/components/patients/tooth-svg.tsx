import type {
  OdontogramCondition,
  OdontogramStage,
} from "@/lib/store/types";
import { CONDITION_META } from "@/lib/odontogram";
import { cn } from "@/lib/utils";

/**
 * Siluetas anatómicas por tipo de pieza FDI, dibujadas con corona hacia abajo
 * (maxilar). Para la mandíbula se rota el grupo 180°.
 */
function crownPath(position: number): string {
  switch (position) {
    case 1: // Incisivo central
      return "M 11 25 C 11 17 14 9 16 4 C 17.5 2 22.5 2 24 4 C 26 9 29 17 29 25 C 31 33 32 43 31 49 C 30 52 10 52 9 49 C 8 43 9 33 11 25 Z";
    case 2: // Incisivo lateral
      return "M 13 25 C 13 18 15 10 17 5 C 18 3 22 3 23 5 C 25 10 27 18 27 25 C 29 33 30 43 29 49 C 28 52 12 52 11 49 C 10 43 11 33 13 25 Z";
    case 3: // Canino
      return "M 11 24 C 11 16 14 9 16 3 C 17.5 1 22.5 1 24 3 C 26 9 29 16 29 24 C 32 32 31 41 26 47 L 20 54 L 14 47 C 9 41 8 32 11 24 Z";
    case 4: // Primer premolar
    case 5: // Segundo premolar
      return "M 8 24 C 8 17 11 11 13 5 C 15 2 18 3 19 8 L 20 19 L 21 8 C 22 3 25 2 27 5 C 29 11 32 17 32 24 C 34 31 33 41 30 47 L 24 51 L 20 47 L 16 51 L 10 47 C 7 41 6 31 8 24 Z";
    case 6: // Primer molar
    case 7: // Segundo molar
      return "M 6 23 C 6 16 9 10 11 5 C 13 2 17 3 18 8 L 20 19 L 22 8 C 23 3 27 2 29 5 C 31 10 34 16 34 23 C 36 30 36 40 33 46 L 29 50 L 24 47 L 20 51 L 16 47 L 11 50 L 7 46 C 4 40 4 30 6 23 Z";
    default: // Tercer molar
      return "M 8 24 C 8 18 10 12 12 8 C 14 5 17 5 18 9 L 20 19 L 22 9 C 23 5 26 5 28 8 C 30 12 32 18 32 24 C 34 30 33 39 31 45 L 27 49 L 23 46 L 20 50 L 17 46 L 13 49 L 9 45 C 7 39 6 30 8 24 Z";
  }
}

function ConditionMark({ condition }: { condition: OdontogramCondition }) {
  const cls = CONDITION_META[condition].markClass;
  switch (condition) {
    case "caries":
      return <circle cx={20} cy={40} r={3.5} className={cls} />;
    case "restoration":
      return (
        <rect
          x={14}
          y={37}
          width={12}
          height={7}
          rx={2}
          className={cls}
        />
      );
    case "missing":
      return (
        <path
          d="M 9 9 L 31 47 M 31 9 L 9 47"
          fill="none"
          strokeWidth={1.6}
          className={cls}
        />
      );
    case "endodontics":
      return (
        <g className={cls}>
          <path
            d="M 20 45 L 20 9"
            fill="none"
            strokeWidth={1.6}
          />
          <circle cx={20} cy={8} r={1.8} />
        </g>
      );
    case "crown":
      return (
        <path
          d="M 8 31 C 8 27 12 25 20 25 C 28 25 32 27 32 31 L 31 47 L 24 51 L 20 47 L 16 51 L 9 47 Z"
          fill="none"
          strokeWidth={1.8}
          className={cls}
        />
      );
    case "implant":
      return (
        <path
          d="M 15 10 L 25 10 M 15 14 L 25 14 M 16 18 L 24 18"
          fill="none"
          strokeWidth={1.4}
          className={cls}
        />
      );
    case "extraction_indicated":
      return (
        <path
          d="M 14 34 L 26 44 M 26 34 L 14 44"
          fill="none"
          strokeWidth={1.8}
          className={cls}
        />
      );
    case "sealant":
      return (
        <path
          d="M 12 40 Q 16 37 20 40 Q 24 37 28 40"
          fill="none"
          strokeWidth={1.6}
          className={cls}
        />
      );
    case "other":
      return <circle cx={20} cy={38} r={2.2} className={cls} />;
    default:
      return null;
  }
}

export function ToothSvg({
  tooth,
  condition = "healthy",
  stage,
  className,
}: {
  tooth: string;
  condition?: OdontogramCondition;
  stage?: OdontogramStage;
  className?: string;
}) {
  const quadrant = Number(tooth[0]);
  const position = Number(tooth[1]);
  const lower = quadrant >= 3;
  const meta = CONDITION_META[condition];

  return (
    <svg
      viewBox="0 0 40 56"
      className={cn("h-12 w-full", className)}
      role="img"
      aria-label={`Diente ${tooth}`}
    >
      <g transform={lower ? "rotate(180 20 28)" : undefined}>
        <path
          d={crownPath(position)}
          className={meta.svgClass}
          strokeLinejoin="round"
          strokeWidth={stage === "performed" ? 2.2 : 1.4}
          strokeDasharray={stage === "planned" ? "3 2" : undefined}
        />
        <ConditionMark condition={condition} />
      </g>
    </svg>
  );
}
