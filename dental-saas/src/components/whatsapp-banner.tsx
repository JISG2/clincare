import { CheckCircle2, ExternalLink, MessageCircle, XCircle } from "lucide-react";

export function WhatsAppBanner({
  wa,
  sent,
  error,
}: {
  wa?: string;
  sent?: string;
  error?: string;
}) {
  if (!wa && !sent && !error) return null;

  if (error) {
    return (
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (wa) {
    return (
      <div className="mb-4 flex flex-col gap-2 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <div className="text-sm text-brand-800">
            <p className="font-semibold">Mensaje listo para enviar</p>
            <p className="text-xs text-brand-700/80">
              Se registró en la bitácora. En modo demo se abre WhatsApp con el
              texto prellenado.
            </p>
          </div>
        </div>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Abrir WhatsApp
        </a>
      </div>
    );
  }

  return (
    <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>Mensaje enviado por la API de WhatsApp correctamente.</span>
    </div>
  );
}
