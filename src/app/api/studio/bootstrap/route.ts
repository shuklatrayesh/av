import { NextResponse } from "next/server";
import { requireStudioAuth } from "@/lib/server/auth";
import { getDataProviderMode, readDB } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const db = readDB();
  const integrationStatus = {
    dataMode: getDataProviderMode(),
    firebaseConfigured: Boolean(
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && process.env.FIREBASE_ADMIN_PROJECT_ID
    ),
    webPushConfigured: Boolean(
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ),
    googleCalendarConfigured: Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ),
    whatsappApiConfigured: Boolean(
      process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN
    ),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
  };

  // Never send password hashes to client.
  return NextResponse.json({
    user: auth.session,
    demoSeeded: db.demoSeeded,
    integrationStatus,
    settings: db.settings,
    services: db.services,
    portfolio: db.portfolio,
    clientSpotlights: db.clientSpotlights,
    testimonials: db.testimonials,
    deliverableTypes: db.deliverableTypes,
    clients: db.clients,
    enquiries: db.enquiries,
    bookings: db.bookings,
    projects: db.projects,
    deliverableLines: db.deliverableLines,
    deliverableItems: db.deliverableItems,
    deliverableAdjustments: db.deliverableAdjustments,
    tasks: db.tasks,
    recurringPackages: db.recurringPackages,
    scheduleEvents: db.scheduleEvents,
    payments: db.payments,
    expenses: db.expenses,
    documents: db.documents,
    reminders: db.reminders,
    automationRules: db.automationRules,
    notifications: db.notifications,
    activityLog: db.activityLog.slice(0, 60),
  });
}
