"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  ActivityEntry,
  AutomationRule,
  Booking,
  BusinessDocument,
  BusinessSettings,
  Client,
  ClientSpotlight,
  DeliverableAdjustment,
  DeliverableItem,
  DeliverableLine,
  DeliverableTypeConfig,
  Enquiry,
  ExpenseRecord,
  NotificationRecord,
  PaymentRecord,
  PortfolioProject,
  Project,
  RecurringPackage,
  Reminder,
  ScheduleEvent,
  ServiceCategory,
  TaskItem,
  Testimonial,
} from "@/lib/types";

export interface StudioData {
  user: { uid: string; email: string; name: string; role: string };
  demoSeeded: boolean;
  integrationStatus: {
    dataMode: "local" | "firebase";
    firebaseConfigured: boolean;
    webPushConfigured: boolean;
    googleCalendarConfigured: boolean;
    whatsappApiConfigured: boolean;
    emailConfigured: boolean;
  };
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

export type QuickActionKind =
  | null
  | "event"
  | "enquiry"
  | "booking"
  | "client"
  | "payment"
  | "expense"
  | "reminder";

interface StudioContextValue {
  data: StudioData | null;
  loading: boolean;
  error: string | null;
  online: boolean;
  refresh: () => Promise<void>;
  quickAction: QuickActionKind;
  openQuickAction: (kind: QuickActionKind) => void;
  toast: (msg: string, tone?: "success" | "error" | "info") => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StudioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [quickAction, setQuickAction] = useState<QuickActionKind>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; tone: "success" | "error" | "info" } | null>(null);

  const toast = useCallback((text: string, tone: "success" | "error" | "info" = "success") => {
    setToastMsg({ text, tone });
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/studio/bootstrap", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load studio data.");
      const json = (await res.json()) as StudioData;
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Register service worker quietly for PWA shell & future Web Push
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Load Studio data immediately while checking due reminders in parallel
    refresh();
    fetch("/api/studio/reminders/tick", { method: "POST" }).catch(() => {});

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  return (
    <StudioContext.Provider
      value={{
        data,
        loading,
        error,
        online,
        refresh,
        quickAction,
        openQuickAction: setQuickAction,
        toast,
      }}
    >
      {children}
      {toastMsg && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 right-4 z-[70] rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg border ${
            toastMsg.tone === "error"
              ? "bg-danger text-white border-danger"
              : toastMsg.tone === "info"
              ? "bg-ink text-paper border-ink"
              : "bg-success text-white border-success"
          }`}
        >
          {toastMsg.text}
        </div>
      )}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
