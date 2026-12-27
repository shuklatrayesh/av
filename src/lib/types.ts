export type ID = string;
export type ISODateTime = string; // ISO string
export type ISODate = string; // YYYY-MM-DD

export type DataMode = "local" | "firebase";

export type EnquirySource =
  | "website"
  | "phone"
  | "whatsapp"
  | "instagram"
  | "returning_client"
  | "referral"
  | "other";

export type EnquiryStatus =
  | "new"
  | "contacted"
  | "discussing"
  | "quotation_sent"
  | "awaiting_confirmation"
  | "converted"
  | "closed"
  | "cancelled";

export type BookingStatus =
  | "tentative"
  | "awaiting_advance"
  | "confirmed"
  | "rescheduled"
  | "completed"
  | "cancelled";

export type BookingType =
  | "full_day"
  | "half_day"
  | "hourly"
  | "multi_day"
  | "recurring"
  | "custom";

export type ProjectStatus =
  | "planning"
  | "scheduled"
  | "shooting"
  | "shoot_completed"
  | "editing"
  | "client_review"
  | "revisions"
  | "ready_for_delivery"
  | "delivered"
  | "completed"
  | "on_hold"
  | "cancelled";

export type DeliverableStatus =
  | "planned"
  | "shot"
  | "editing"
  | "ready"
  | "sent_for_review"
  | "revision_requested"
  | "approved"
  | "delivered"
  | "published";

export type PricingModel =
  | "per_reel"
  | "per_video"
  | "per_photo"
  | "per_clip"
  | "per_hour"
  | "per_day"
  | "monthly_package"
  | "fixed"
  | "included_plus_extras"
  | "custom";

export type PaymentMethod =
  | "upi"
  | "qr_code"
  | "cash"
  | "bank_transfer"
  | "payment_link"
  | "other";

export type PaymentKind =
  | "advance"
  | "partial"
  | "installment"
  | "final"
  | "refund"
  | "adjustment"
  | "credit";

export type PaymentVerification = "recorded" | "pending_verification" | "verified";

export type ExpenseCategory =
  | "travel"
  | "fuel"
  | "equipment_rental"
  | "camera_rental"
  | "assistants"
  | "freelance_editors"
  | "studio_rental"
  | "props"
  | "food"
  | "software_subscriptions"
  | "printing"
  | "marketing"
  | "miscellaneous";

export type CalendarEventType =
  | "shoot"
  | "wedding"
  | "client_meeting"
  | "editing"
  | "delivery"
  | "payment_due"
  | "follow_up"
  | "personal_reminder"
  | "unavailable";

export type ReminderType =
  | "upcoming_shoot"
  | "leave_for_venue"
  | "client_meeting"
  | "equipment_prep"
  | "editing_deadline"
  | "deliver_project"
  | "collect_advance"
  | "collect_remaining_payment"
  | "follow_up_customer"
  | "send_quotation"
  | "monthly_renewal"
  | "custom";

export type ReminderRecipient = "owner" | "customer" | "both";
export type ReminderRepeat = "none" | "daily" | "every_few_days" | "weekly" | "monthly" | "custom";
export type ReminderStatus = "scheduled" | "due" | "snoozed" | "completed" | "paused" | "cancelled";

export type NotificationChannel = "in_app" | "push" | "email" | "whatsapp_manual" | "whatsapp_api";
export type NotificationStatus = "unread" | "read" | "snoozed" | "dismissed" | "failed" | "prepared";

export type DocumentKind = "quotation" | "invoice" | "receipt";

export interface TeamMember {
  id: ID;
  name: string;
  role: string;
  unitLabel: string;
  phone: string;
  whatsapp: string;
  email: string;
  quote: string;
  bio?: string;
}

export interface ServiceCategory {
  id: ID;
  slug: string;
  title: string;
  group: "production" | "photography" | "social_media" | "editing_design" | "events_weddings" | "commercial";
  summary: string;
  description: string;
  isOngoingManagement: boolean;
  coverImage?: string;
  sampleDeliverables: string[];
  published: boolean;
  order: number;
}

export interface PortfolioProject {
  id: ID;
  title: string;
  slug: string;
  clientName?: string;
  clientApprovedToShow: boolean;
  category: string;
  serviceId?: ID;
  mediaType: "photo" | "video_vertical" | "video_landscape" | "gallery";
  description: string;
  contribution: string; // e.g., "Full Production", "Editing & Post-Production Only", "Photography & Direction"
  coverImage: string;
  mediaUrl?: string;
  embedUrl?: string;
  externalUrl?: string;
  aspect: "portrait" | "landscape" | "9:16" | "16:9";
  galleryImages?: string[];
  year: string;
  featured: boolean;
  published: boolean;
  order: number;
  likesCount?: number;
  tags: string[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface ClientSpotlight {
  id: ID;
  name: string;
  projectTitle: string;
  contribution: string;
  note: string;
  logoUrl?: string;
  permissionVerified: boolean;
  published: boolean;
  order: number;
}

export interface Testimonial {
  id: ID;
  customerName: string;
  businessName?: string;
  projectType: string;
  review: string;
  photoUrl?: string;
  verified: boolean;
  published: boolean;
  createdAt: ISODateTime;
}

export interface Client {
  id: ID;
  name: string;
  businessName?: string;
  phone: string;
  normalizedPhone: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  preferredContact: "whatsapp" | "phone" | "email";
  specialRequirements?: string;
  privateNotes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface Enquiry {
  id: ID;
  clientId?: ID;
  customerName: string;
  businessName?: string;
  phone: string;
  normalizedPhone: string;
  email?: string;
  source: EnquirySource;
  serviceId?: ID;
  serviceName: string;
  preferredDate?: ISODate;
  preferredTime?: string;
  dateUndecided: boolean;
  location?: string;
  approxBudget?: string;
  estimatedValuePaise?: number;
  requirements: string;
  preferredContact: "whatsapp" | "phone" | "email";
  referenceId?: ID;
  referenceTitle?: string;
  notes?: string;
  followUpDate?: ISODate;
  status: EnquiryStatus;
  convertedProjectId?: ID;
  convertedBookingId?: ID;
  privacyConsent: boolean;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface ShootSession {
  id: ID;
  date: ISODate;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  prepMinutes?: number;
  travelMinutes?: number;
  location?: string;
  mapsUrl?: string;
  label?: string;
}

export interface Booking {
  id: ID;
  clientId: ID;
  projectId?: ID;
  enquiryId?: ID;
  projectName: string;
  serviceName: string;
  bookingType: BookingType;
  status: BookingStatus;
  sessions: ShootSession[];
  agreedAmountPaise: number;
  advanceExpectedPaise?: number;
  cancellationReason?: string;
  cancellationChargePaise?: number;
  conflictOverridden?: boolean;
  notes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface DeliverableTypeConfig {
  id: ID;
  name: string;
  unitLabel: string;
  defaultRatePaise: number;
  active: boolean;
}

export interface DeliverableLine {
  id: ID;
  projectId: ID;
  deliverableTypeId?: ID;
  name: string; // e.g., "Instagram Reels"
  unitLabel: string; // "reel", "video", "photo", "clip"
  pricingModel: PricingModel;
  includedQuantity: number; // agreed package quantity
  ratePerUnitPaise: number;
  capturedQuantity: number; // RAW / shot footage count (never auto-billed)
  editingCompletedQuantity: number;
  approvedQuantity: number;
  deliveredQuantity: number;
  additionalRequestedQuantity: number;
  approvedChargeableExtraQuantity: number; // ONLY billed once approved by owner
  notes?: string;
  updatedAt: ISODateTime;
}

export interface DeliverableItem {
  id: ID;
  projectId: ID;
  lineId: ID;
  code: string; // "Reel 01"
  title: string; // "Restaurant introduction"
  status: DeliverableStatus;
  isExtra: boolean;
  chargeable: boolean;
  deliveryLink?: string;
  notes?: string;
  updatedAt: ISODateTime;
}

export interface DeliverableAdjustment {
  id: ID;
  projectId: ID;
  label: string;
  amountPaise: number; // positive = approved extra charge, negative = discount
  approvedByOwner: boolean;
  approvedAt: ISODateTime;
  note?: string;
}

export interface TaskItem {
  id: ID;
  projectId: ID;
  title: string;
  dueDate?: ISODate;
  completed: boolean;
  completedAt?: ISODateTime;
}

export interface PaymentMilestone {
  id: ID;
  label: string;
  amountPaise: number;
  dueDate?: ISODate;
}

export interface Project {
  id: ID;
  clientId: ID;
  bookingId?: ID;
  enquiryId?: ID;
  recurringPackageId?: ID;
  billingPeriodLabel?: string; // e.g. "Dec 2026"
  name: string;
  serviceId?: ID;
  serviceName: string;
  status: ProjectStatus;
  pricingModel: PricingModel;
  baseAgreedAmountPaise: number;
  discountPaise: number;
  paymentMilestones: PaymentMilestone[];
  editingDeadline?: ISODate;
  deliveryDeadline?: ISODate;
  requirements?: string;
  deliveryLinks: { label: string; url: string }[];
  notes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface RecurringPackage {
  id: ID;
  clientId: ID;
  title: string;
  serviceName: string;
  monthlyAmountPaise: number;
  billingDay: number; // 1-28
  startDate: ISODate;
  nextRenewalDate: ISODate;
  carryForwardAgreed: boolean;
  promisedSummary: string;
  defaultDeliverables: {
    name: string;
    unitLabel: string;
    quantity: number;
    ratePerUnitPaise: number;
  }[];
  active: boolean;
  lastGeneratedPeriod?: string; // "YYYY-MM"
  notes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface ScheduleEvent {
  id: ID;
  title: string;
  type: CalendarEventType;
  date: ISODate;
  endDate?: ISODate;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  allDay: boolean;
  prepMinutes?: number;
  travelMinutes?: number;
  location?: string;
  mapsUrl?: string;
  clientId?: ID;
  projectId?: ID;
  bookingId?: ID;
  sessionId?: ID;
  recurring?: "none" | "weekly" | "monthly";
  status: "scheduled" | "completed" | "cancelled" | "overdue";
  notes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface PaymentRecord {
  id: ID;
  clientId: ID;
  projectId: ID;
  amountPaise: number; // positive for received payment, negative for refund/reversal
  kind: PaymentKind;
  method: PaymentMethod;
  date: ISODate;
  reference?: string;
  screenshotUrl?: string;
  verificationStatus: PaymentVerification;
  privateNote?: string;
  receiptNumber?: string;
  reversedById?: ID;
  isDemo?: boolean;
  createdAt: ISODateTime;
}

export interface ExpenseRecord {
  id: ID;
  projectId?: ID; // undefined = general business expense
  category: ExpenseCategory;
  title: string;
  amountPaise: number;
  date: ISODate;
  receiptUrl?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
}

export interface DocumentLineItem {
  label: string;
  quantity: number;
  unitLabel: string;
  ratePaise: number;
  amountPaise: number;
}

export interface BusinessDocument {
  id: ID;
  kind: DocumentKind;
  number: string; // AVF-Q-2026-001 / AVF-INV-2026-001 / AVF-REC-2026-001
  version: number;
  clientId: ID;
  projectId?: ID;
  issueDate: ISODate;
  dueDate?: ISODate;
  items: DocumentLineItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxEnabled: boolean;
  taxLabel?: string;
  taxRatePercent?: number;
  taxAmountPaise: number;
  totalPaise: number;
  advanceExpectedPaise?: number;
  amountPaidPaise: number;
  balanceDuePaise: number;
  paymentTerms?: string;
  customerNotes?: string;
  status: "draft" | "sent" | "accepted" | "paid" | "cancelled";
  supersedesId?: ID;
  isDemo?: boolean;
  createdAt: ISODateTime;
}

export interface Reminder {
  id: ID;
  title: string;
  type: ReminderType;
  clientId?: ID;
  projectId?: ID;
  bookingId?: ID;
  enquiryId?: ID;
  eventId?: ID;
  automationRuleId?: ID;
  dueAt: ISODateTime;
  offsetLabel?: string;
  recipient: ReminderRecipient;
  channels: NotificationChannel[];
  repeat: ReminderRepeat;
  repeatIntervalDays?: number;
  repeatCount?: number;
  maxRepeats?: number;
  messageTemplate?: string;
  templateLanguage?: "en" | "hi" | "mr";
  status: ReminderStatus;
  snoozedUntil?: ISODateTime;
  dedupeKey?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface AutomationRule {
  id: ID;
  name: string;
  plainDescription: string;
  trigger:
    | "new_enquiry"
    | "unanswered_enquiry"
    | "shoot_before_1d"
    | "shoot_before_2h"
    | "editing_deadline"
    | "delivery_deadline"
    | "payment_due"
    | "payment_overdue"
    | "monthly_renewal"
    | "booking_confirmed_customer"
    | "payment_due_customer"
    | "feedback_after_delivery";
  enabled: boolean;
  offsetMinutes: number; // negative = before, positive = after
  recipient: ReminderRecipient;
  channel: NotificationChannel;
  repeatIntervalDays?: number;
  templateLanguage: "en" | "hi" | "mr";
  messageTemplate: string;
  sendWindowStart: string; // HH:mm IST
  sendWindowEnd: string; // HH:mm IST
}

export interface NotificationRecord {
  id: ID;
  reminderId?: ID;
  title: string;
  body: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  deliveryVerified: boolean;
  actionUrl?: string;
  whatsappPhone?: string;
  whatsappMessage?: string;
  error?: string;
  createdAt: ISODateTime;
  readAt?: ISODateTime;
}

export interface ActivityEntry {
  id: ID;
  entityType: "enquiry" | "booking" | "project" | "deliverable" | "payment" | "expense" | "document" | "reminder" | "client" | "website" | "settings";
  entityId: ID;
  action: string;
  summary: string;
  createdAt: ISODateTime;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  location: string;
  fullAddress: string;
  coordinates: string;
  primaryPhone: string;
  primaryWhatsapp: string;
  secondaryPhone: string;
  email: string;
  instagramHandle: string;
  instagramUrl: string;
  logoUrl: string;
  brandAccentHex: string;
  brandInkHex: string;
  brandPaperHex: string;
  currency: "INR";
  timezone: "Asia/Kolkata";
  dateFormat: "dd/MM/yyyy";
  paymentReceivingName: string;
  upiId: string;
  upiQrUrl: string;
  bankDetails: string;
  taxEnabled: boolean;
  gstNumber: string;
  gstRatePercent: number;
  quotationPrefix: string;
  invoicePrefix: string;
  receiptPrefix: string;
  nextQuotationSeq: number;
  nextInvoiceSeq: number;
  nextReceiptSeq: number;
  defaultPaymentTerms: string;
  defaultAdvancePercent: number;
  heroHeadline: string;
  heroSubheadline: string;
  heroShowreelUrl: string;
  heroPosterImage: string;
  aboutStory: string;
  aboutApproach: string;
  processSteps: { title: string; description: string }[];
  btsItems: { id: string; title: string; caption: string; image: string; tag: string }[];
  team: TeamMember[];
  showAvailabilityPublicly: boolean;
  unavailablePublicDates: ISODate[];
  reminderWindowStart: string;
  reminderWindowEnd: string;
  showDemoBanner: boolean;
}

export interface AdminUser {
  id: ID;
  email: string;
  name: string;
  role: "owner" | "admin";
  passwordHash: string; // scrypt hash in salt:hash format
  active: boolean;
  createdAt: ISODateTime;
}

export interface StudioDatabase {
  version: number;
  demoSeeded: boolean;
  adminUsers: AdminUser[];
  settings: BusinessSettings;
  services: ServiceCategory[];
  portfolio: PortfolioProject[];
  clientSpotlights: ClientSpotlight[];
  testimonials: Testimonial[];
  deliverableTypes: DeliverableTypeConfig[];
  clients: Client[];
  enquiries: Enquiry[];
  bookings: Booking[];
  projects: Project[];
  deliverableLines: DeliverableLine[];
  deliverableItems: DeliverableItem[];
  deliverableAdjustments: DeliverableAdjustment[];
  tasks: TaskItem[];
  recurringPackages: RecurringPackage[];
  scheduleEvents: ScheduleEvent[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  documents: BusinessDocument[];
  reminders: Reminder[];
  automationRules: AutomationRule[];
  notifications: NotificationRecord[];
  activityLog: ActivityEntry[];
}
