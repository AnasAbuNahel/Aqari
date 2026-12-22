import { BadgeCheck, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { usePrefs } from "../lib/prefs";
import { price } from "../lib/format";
import type { Status } from "../lib/types";

export function Spinner({ label }: { label?: string }) {
  const { t } = usePrefs();
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted" role="status">
      <Loader2 className="size-4 animate-spin" /> {label ?? t.common.loading}
    </div>
  );
}

export function Price({ value, currency, period, className = "" }: { value: string | number; currency: string; period?: string; className?: string }) {
  const { lang, t } = usePrefs();
  return (
    <span className={className}>
      <span className="num">{price(value, currency, lang)}</span>
      {period && <span className="ms-1 text-xs font-normal text-muted">{t.period[period as "yearly" | "monthly"]}</span>}
    </span>
  );
}

export function Verified({ compact = false }: { compact?: boolean }) {
  const { t } = usePrefs();
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-ok" title={t.card.verified}>
      <BadgeCheck className="size-4" /> {!compact && t.card.verified}
    </span>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  draft: "bg-muted/10 text-muted ring-muted/30",
  pending: "bg-gold/10 text-gold ring-gold/30",
  published: "bg-ok/10 text-ok ring-ok/30",
  rejected: "bg-bad/10 text-bad ring-bad/30",
  closed: "bg-brand/10 text-ink ring-line",
};

export function StatusBadge({ status }: { status: Status }) {
  const { t } = usePrefs();
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${STATUS_STYLE[status]}`}>{t.broker.status[status]}</span>;
}

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {lead && <p className="mt-1 max-w-2xl text-sm text-muted">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  const { t } = usePrefs();
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl border border-bad/30 bg-bad/5 px-3 py-2 text-sm text-bad">
      {error instanceof Error ? error.message : t.common.error}
    </p>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Empty({ icon, text, action }: { icon: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center text-sm text-muted">
      <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">{icon}</span>
      {text}
      {action}
    </div>
  );
}
