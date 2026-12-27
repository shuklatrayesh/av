import type {
  Booking,
  DeliverableAdjustment,
  DeliverableLine,
  ExpenseRecord,
  PaymentMilestone,
  PaymentRecord,
  Project,
  ScheduleEvent,
  ShootSession,
} from "../types";

// ---------------------------------------------------------------------------
// Money helpers — strictly integer paise (no floating point drift)
// ---------------------------------------------------------------------------

export function rupeesToPaise(rupees: number | string): number {
  const num = typeof rupees === "string" ? Number(rupees.replace(/[^\d.-]/g, "")) : rupees;
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatINR(paise: number, options?: { showPaise?: boolean }): string {
  const value = paise / 100;
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: options?.showPaise ? 2 : 0,
    maximumFractionDigits: options?.showPaise ? 2 : 0,
  }).format(Math.abs(value));
  return paise < 0 ? `-${formatted}` : formatted;
}

// ---------------------------------------------------------------------------
// Indian / international phone normalization & validation
// ---------------------------------------------------------------------------

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  // Standard Indian 10-digit mobile
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return true;
  // Indian with +91 or 0
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]\d{9}$/.test(digits.slice(2))) return true;
  if (digits.length === 11 && digits.startsWith("0") && /^[6-9]\d{9}$/.test(digits.slice(1))) return true;
  // International (E.164 range 8–15 digits)
  if (raw.trim().startsWith("+") && digits.length >= 8 && digits.length <= 15) return true;
  return false;
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const normalized = normalizePhone(phone);
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

// ---------------------------------------------------------------------------
// Asia/Kolkata date helpers
// ---------------------------------------------------------------------------

export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatDateIN(dateStr?: string): string {
  if (!dateStr) return "Date undecided";
  const d = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTimeIN(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function toISTTimestamp(date: string, time = "09:00"): string {
  const hhmm = /^\d{2}:\d{2}$/.test(time) ? time : "09:00";
  return new Date(`${date}T${hhmm}:00+05:30`).toISOString();
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() + days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

// ---------------------------------------------------------------------------
// Deliverable & project financial calculations
// ---------------------------------------------------------------------------

export interface DeliverableLineSummary {
  includedBasePaise: number;
  approvedExtrasPaise: number;
  totalLinePaise: number;
  remainingIncluded: number;
  remainingTotal: number;
  progressPercent: number;
}

export function calculateDeliverableLine(line: DeliverableLine): DeliverableLineSummary {
  const includedBasePaise = line.includedQuantity * line.ratePerUnitPaise;
  // RAW / captured clips are NEVER auto-billed. Only approved chargeable extras are billed.
  const approvedExtrasPaise = line.approvedChargeableExtraQuantity * line.ratePerUnitPaise;
  const totalLinePaise = includedBasePaise + approvedExtrasPaise;
  const totalPromised = line.includedQuantity + line.approvedChargeableExtraQuantity;
  const remainingIncluded = Math.max(0, line.includedQuantity - line.deliveredQuantity);
  const remainingTotal = Math.max(0, totalPromised - line.deliveredQuantity);
  const progressPercent =
    totalPromised > 0 ? Math.min(100, Math.round((line.deliveredQuantity / totalPromised) * 100)) : 0;

  return {
    includedBasePaise,
    approvedExtrasPaise,
    totalLinePaise,
    remainingIncluded,
    remainingTotal,
    progressPercent,
  };
}

export interface ProjectFinancialSummary {
  originalAgreedPaise: number;
  approvedDeliverableExtrasPaise: number;
  approvedAdjustmentsPaise: number;
  discountPaise: number;
  updatedTotalPaise: number;
  amountReceivedPaise: number; // net of refunds
  refundedPaise: number;
  balanceDuePaise: number; // may be negative (overpayment / credit)
  overpaymentCreditPaise: number;
  totalExpensesPaise: number;
  projectMarginPaise: number; // updatedTotal - expenses
  actualCashNetPaise: number; // cash received - expenses
  paymentState: "unpaid" | "partially_paid" | "paid" | "overpaid" | "overdue" | "refunded";
  overdueAmountPaise: number;
  nextDueDate?: string;
}

export function calculateProjectFinancials(params: {
  project: Project;
  deliverableLines: DeliverableLine[];
  adjustments: DeliverableAdjustment[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  asOfDate?: string;
}): ProjectFinancialSummary {
  const { project, deliverableLines, adjustments, payments, expenses } = params;
  const asOf = params.asOfDate || todayIST();

  const lines = deliverableLines.filter((l) => l.projectId === project.id);
  const projAdjustments = adjustments.filter(
    (a) => a.projectId === project.id && a.approvedByOwner
  );
  const projPayments = payments.filter((p) => p.projectId === project.id);
  const projExpenses = expenses.filter((e) => e.projectId === project.id);

  // If project has priced deliverable lines, use sum of included lines when baseAgreedAmount is 0 or match explicitly.
  const linesIncludedSum = lines.reduce((acc, l) => acc + l.includedQuantity * l.ratePerUnitPaise, 0);
  const originalAgreedPaise =
    project.baseAgreedAmountPaise > 0 ? project.baseAgreedAmountPaise : linesIncludedSum;

  const approvedDeliverableExtrasPaise = lines.reduce(
    (acc, l) => acc + l.approvedChargeableExtraQuantity * l.ratePerUnitPaise,
    0
  );

  const approvedAdjustmentsPaise = projAdjustments.reduce((acc, a) => acc + a.amountPaise, 0);
  const discountPaise = Math.max(0, project.discountPaise || 0);

  const updatedTotalPaise = Math.max(
    0,
    originalAgreedPaise + approvedDeliverableExtrasPaise + approvedAdjustmentsPaise - discountPaise
  );

  const grossPositive = projPayments
    .filter((p) => p.amountPaise > 0)
    .reduce((acc, p) => acc + p.amountPaise, 0);
  const refundedPaise = projPayments
    .filter((p) => p.amountPaise < 0)
    .reduce((acc, p) => acc + Math.abs(p.amountPaise), 0);
  const amountReceivedPaise = grossPositive - refundedPaise;

  const balanceDuePaise = updatedTotalPaise - amountReceivedPaise;
  const overpaymentCreditPaise = balanceDuePaise < 0 ? Math.abs(balanceDuePaise) : 0;

  const totalExpensesPaise = projExpenses.reduce((acc, e) => acc + e.amountPaise, 0);
  const projectMarginPaise = updatedTotalPaise - totalExpensesPaise;
  const actualCashNetPaise = amountReceivedPaise - totalExpensesPaise;

  // Determine overdue amount ONLY based on milestones whose agreed due date has passed.
  const { overdueAmountPaise, nextDueDate } = evaluateMilestones(
    project.paymentMilestones,
    amountReceivedPaise,
    balanceDuePaise,
    asOf
  );

  let paymentState: ProjectFinancialSummary["paymentState"] = "unpaid";
  if (refundedPaise > 0 && amountReceivedPaise <= 0 && grossPositive > 0) {
    paymentState = "refunded";
  } else if (balanceDuePaise < 0) {
    paymentState = "overpaid";
  } else if (updatedTotalPaise > 0 && balanceDuePaise === 0) {
    paymentState = "paid";
  } else if (overdueAmountPaise > 0) {
    paymentState = "overdue";
  } else if (amountReceivedPaise > 0) {
    paymentState = "partially_paid";
  }

  return {
    originalAgreedPaise,
    approvedDeliverableExtrasPaise,
    approvedAdjustmentsPaise,
    discountPaise,
    updatedTotalPaise,
    amountReceivedPaise,
    refundedPaise,
    balanceDuePaise,
    overpaymentCreditPaise,
    totalExpensesPaise,
    projectMarginPaise,
    actualCashNetPaise,
    paymentState,
    overdueAmountPaise,
    nextDueDate,
  };
}

function evaluateMilestones(
  milestones: PaymentMilestone[],
  receivedPaise: number,
  balanceDuePaise: number,
  asOfDate: string
): { overdueAmountPaise: number; nextDueDate?: string } {
  if (balanceDuePaise <= 0 || !milestones || milestones.length === 0) {
    return { overdueAmountPaise: 0 };
  }
  const sorted = [...milestones]
    .filter((m) => m.dueDate)
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));

  let remainingReceived = Math.max(0, receivedPaise);
  let overdue = 0;
  let nextDueDate: string | undefined;

  for (const m of sorted) {
    const unpaidOnMilestone = Math.max(0, m.amountPaise - remainingReceived);
    remainingReceived = Math.max(0, remainingReceived - m.amountPaise);
    if (unpaidOnMilestone > 0) {
      if (m.dueDate! < asOfDate) {
        overdue += unpaidOnMilestone;
      } else if (!nextDueDate) {
        nextDueDate = m.dueDate;
      }
    }
  }

  return { overdueAmountPaise: Math.min(overdue, Math.max(0, balanceDuePaise)), nextDueDate };
}

// ---------------------------------------------------------------------------
// Booking & calendar conflict detection
// ---------------------------------------------------------------------------

function toMinutes(hhmm?: string): number | null {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export interface ConflictMatch {
  bookingId?: string;
  eventId?: string;
  title: string;
  date: string;
  startTime?: string;
  endTime?: string;
  type: string;
}

export function detectScheduleConflicts(params: {
  sessions: ShootSession[];
  existingBookings: Booking[];
  existingEvents: ScheduleEvent[];
  excludeBookingId?: string;
}): ConflictMatch[] {
  const conflicts: ConflictMatch[] = [];

  for (const session of params.sessions) {
    if (!session.date) continue;
    const sStart = (toMinutes(session.startTime) ?? 0) - (session.prepMinutes ?? 0) - (session.travelMinutes ?? 0);
    const sEnd = toMinutes(session.endTime) ?? 24 * 60;

    for (const b of params.existingBookings) {
      if (b.id === params.excludeBookingId || b.status === "cancelled") continue;
      for (const other of b.sessions) {
        if (other.date !== session.date) continue;
        const oStart = (toMinutes(other.startTime) ?? 0) - (other.prepMinutes ?? 0) - (other.travelMinutes ?? 0);
        const oEnd = toMinutes(other.endTime) ?? 24 * 60;
        if (sStart < oEnd && oStart < sEnd) {
          conflicts.push({
            bookingId: b.id,
            title: b.projectName,
            date: other.date,
            startTime: other.startTime,
            endTime: other.endTime,
            type: "booking",
          });
        }
      }
    }

    for (const ev of params.existingEvents) {
      if (ev.status === "cancelled" || ev.bookingId === params.excludeBookingId) continue;
      if (ev.type !== "unavailable" && ev.type !== "shoot" && ev.type !== "wedding") continue;
      const inRange = ev.endDate
        ? session.date >= ev.date && session.date <= ev.endDate
        : ev.date === session.date;
      if (!inRange) continue;
      if (ev.allDay || ev.type === "unavailable") {
        if (!conflicts.some((c) => c.bookingId && c.bookingId === ev.bookingId)) {
          conflicts.push({ eventId: ev.id, title: ev.title, date: ev.date, type: ev.type });
        }
      } else {
        const eStart = toMinutes(ev.startTime) ?? 0;
        const eEnd = toMinutes(ev.endTime) ?? 24 * 60;
        if (sStart < eEnd && eStart < sEnd && !conflicts.some((c) => c.bookingId && c.bookingId === ev.bookingId)) {
          conflicts.push({
            eventId: ev.id,
            title: ev.title,
            date: ev.date,
            startTime: ev.startTime,
            endTime: ev.endTime,
            type: ev.type,
          });
        }
      }
    }
  }

  return conflicts;
}

// ---------------------------------------------------------------------------
// Message templates (English, Hindi, Marathi)
// ---------------------------------------------------------------------------

export function renderMessageTemplate(
  template: string,
  vars: Record<string, string | undefined>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
}

export const WHATSAPP_TEMPLATES = {
  booking_confirm: {
    en: "Hello {{clientName}}, your shoot with AV Films for {{projectName}} is confirmed on {{date}} at {{time}} ({{location}}). Please reach out if anything changes. — AV Films, Pimpri, Pune",
    hi: "नमस्ते {{clientName}}, {{projectName}} के लिए AV Films के साथ आपका शूट {{date}} को {{time}} बजे ({{location}}) कन्फर्म हो गया है। कोई भी बदलाव हो तो कृपया बताएं। — AV Films, पिंपरी, पुणे",
    mr: "नमस्कार {{clientName}}, {{projectName}} साठी AV Films सोबत तुमचे शूट {{date}} रोजी {{time}} वाजता ({{location}}) कन्फर्म झाले आहे. काही बदल असल्यास कृपया कळवा. — AV Films, पिंपरी, पुणे",
  },
  payment_reminder: {
    en: "Hello {{clientName}}, friendly reminder regarding {{projectName}}. Remaining balance: {{amount}}. You can pay via UPI ({{upiId}}). Thank you! — AV Films",
    hi: "नमस्ते {{clientName}}, {{projectName}} के भुगतान से संबंधित रिमाइंडर। शेष राशि: {{amount}}। आप UPI ({{upiId}}) द्वारा भुगतान कर सकते हैं। धन्यवाद! — AV Films",
    mr: "नमस्कार {{clientName}}, {{projectName}} च्या पेमेंटबाबत आठवण. उर्वरित रक्कम: {{amount}}. तुम्ही UPI ({{upiId}}) द्वारे पेमेंट करू शकता. धन्यवाद! — AV Films",
  },
  follow_up: {
    en: "Hello {{clientName}}, thank you for contacting AV Films about {{serviceName}}. Would you like to discuss your requirements and dates? — AV Films, Pune",
    hi: "नमस्ते {{clientName}}, {{serviceName}} के लिए AV Films से संपर्क करने के लिए धन्यवाद। क्या आप अपनी आवश्यकता और तारीखों पर बात करना चाहेंगे? — AV Films, पुणे",
    mr: "नमस्कार {{clientName}}, {{serviceName}} साठी AV Films शी संपर्क साधल्याबद्दल धन्यवाद. तुमच्या गरजा आणि तारखांबाबत चर्चा करूया का? — AV Films, पुणे",
  },
  feedback: {
    en: "Hello {{clientName}}, we hope you loved the final visuals for {{projectName}}! If you have a moment, we would truly appreciate a short genuine review of working with AV Films.",
    hi: "नमस्ते {{clientName}}, उम्मीद है आपको {{projectName}} के फाइनल विज़ुअल्स पसंद आए होंगे! समय हो तो कृपया AV Films के साथ अपने अनुभव पर एक छोटा रिव्यू साझा करें।",
    mr: "नमस्कार {{clientName}}, तुम्हाला {{projectName}} चे फायनल व्हिज्युअल्स आवडले असतील अशी आशा आहे! वेळ असल्यास कृपया AV Films सोबतच्या अनुभवाबद्दल छोटा रिव्ह्यू द्या.",
  },
};
