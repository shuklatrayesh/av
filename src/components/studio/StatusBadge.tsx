import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  PauseCircle,
  XCircle,
} from "lucide-react";

const LABELS: Record<string, { label: string; cls: string; icon: "ok" | "warn" | "bad" | "info" | "muted" }> = {
  // Enquiries
  new: { label: "New", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  contacted: { label: "Contacted", cls: "bg-linen text-ink border-border-warm", icon: "info" },
  discussing: { label: "Discussing", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  quotation_sent: { label: "Quote sent", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  awaiting_confirmation: { label: "Awaiting confirmation", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  converted: { label: "Converted", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  closed: { label: "Closed", cls: "bg-linen text-muted border-border-warm", icon: "muted" },
  // Bookings
  tentative: { label: "Tentative", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  awaiting_advance: { label: "Awaiting advance", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  confirmed: { label: "Confirmed", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  rescheduled: { label: "Rescheduled", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  // Projects
  planning: { label: "Planning", cls: "bg-linen text-graphite border-border-warm", icon: "muted" },
  scheduled: { label: "Scheduled", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  shooting: { label: "Shooting", cls: "bg-accent/10 text-accent border-accent/25", icon: "info" },
  shoot_completed: { label: "Shoot done", cls: "bg-info/10 text-info border-info/20", icon: "ok" },
  editing: { label: "Editing", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  client_review: { label: "Client review", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  revisions: { label: "Revisions", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  ready_for_delivery: { label: "Ready", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  delivered: { label: "Delivered", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  completed: { label: "Completed", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  on_hold: { label: "On hold", cls: "bg-linen text-muted border-border-warm", icon: "muted" },
  cancelled: { label: "Cancelled", cls: "bg-danger/10 text-danger border-danger/20", icon: "bad" },
  // Payments
  unpaid: { label: "Unpaid", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  partially_paid: { label: "Partially paid", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  paid: { label: "Paid", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  overpaid: { label: "Credit / Overpaid", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  overdue: { label: "Overdue", cls: "bg-danger/10 text-danger border-danger/25", icon: "bad" },
  refunded: { label: "Refunded", cls: "bg-linen text-graphite border-border-warm", icon: "muted" },
  // Reminders
  due: { label: "Due now", cls: "bg-danger/10 text-danger border-danger/25", icon: "bad" },
  snoozed: { label: "Snoozed", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  paused: { label: "Paused", cls: "bg-linen text-muted border-border-warm", icon: "muted" },
  // Deliverables
  planned: { label: "Planned", cls: "bg-linen text-graphite border-border-warm", icon: "muted" },
  shot: { label: "Shot", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  ready: { label: "Ready", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  sent_for_review: { label: "Sent for review", cls: "bg-info/10 text-info border-info/20", icon: "info" },
  revision_requested: { label: "Revision asked", cls: "bg-warn/10 text-warn border-warn/25", icon: "warn" },
  approved: { label: "Approved", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
  published: { label: "Published", cls: "bg-success/10 text-success border-success/25", icon: "ok" },
};

export function StatusBadge({ status, customLabel }: { status: string; customLabel?: string }) {
  const cfg = LABELS[status] || {
    label: status.replace(/_/g, " "),
    cls: "bg-linen text-graphite border-border-warm",
    icon: "muted" as const,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${cfg.cls}`}
    >
      {cfg.icon === "ok" && <CheckCircle2 className="h-3 w-3 shrink-0" />}
      {cfg.icon === "warn" && <Clock className="h-3 w-3 shrink-0" />}
      {cfg.icon === "bad" && <AlertCircle className="h-3 w-3 shrink-0" />}
      {cfg.icon === "info" && <CalendarClock className="h-3 w-3 shrink-0" />}
      {cfg.icon === "muted" && (status === "cancelled" ? <XCircle className="h-3 w-3 shrink-0" /> : <PauseCircle className="h-3 w-3 shrink-0" />)}
      {customLabel || cfg.label}
    </span>
  );
}
