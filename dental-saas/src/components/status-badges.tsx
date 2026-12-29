import { Badge } from "@/components/ui/badge";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_TONE,
  LEDGER_KIND_LABELS,
  LEDGER_KIND_TONE,
  WHATSAPP_STATUS_LABELS,
  WHATSAPP_STATUS_TONE,
} from "@/lib/labels";
import type {
  AppointmentStatus,
  LedgerKind,
  WhatsAppStatus,
} from "@/lib/store/types";

export function AppointmentStatusBadge({
  status,
}: {
  status: AppointmentStatus;
}) {
  return (
    <Badge tone={APPOINTMENT_STATUS_TONE[status]}>
      {APPOINTMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function WhatsAppStatusBadge({ status }: { status: WhatsAppStatus }) {
  return (
    <Badge tone={WHATSAPP_STATUS_TONE[status]}>
      {WHATSAPP_STATUS_LABELS[status]}
    </Badge>
  );
}

export function LedgerKindBadge({ kind }: { kind: LedgerKind }) {
  return (
    <Badge tone={LEDGER_KIND_TONE[kind]}>{LEDGER_KIND_LABELS[kind]}</Badge>
  );
}
