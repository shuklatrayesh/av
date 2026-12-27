import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireStudioAuth } from "@/lib/server/auth";
import { logActivity, mutateDB } from "@/lib/server/db";
import { buildDemoStudioRecords } from "@/lib/server/seed";

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();

  if (body.action === "clear_demo_data") {
    await mutateDB((db) => {
      db.clients = db.clients.filter((x) => !x.isDemo);
      db.enquiries = db.enquiries.filter((x) => !x.isDemo);
      db.bookings = db.bookings.filter((x) => !x.isDemo);
      db.projects = db.projects.filter((x) => !x.isDemo);
      db.deliverableLines = db.deliverableLines.filter((l) => db.projects.some((p) => p.id === l.projectId));
      db.deliverableItems = db.deliverableItems.filter((i) => db.projects.some((p) => p.id === i.projectId));
      db.tasks = db.tasks.filter((t) => db.projects.some((p) => p.id === t.projectId));
      db.recurringPackages = db.recurringPackages.filter((x) => !x.isDemo);
      db.scheduleEvents = db.scheduleEvents.filter((x) => !x.isDemo);
      db.payments = db.payments.filter((x) => !x.isDemo);
      db.expenses = db.expenses.filter((x) => !x.isDemo);
      db.documents = db.documents.filter((x) => !x.isDemo);
      db.reminders = db.reminders.filter((x) => !x.isDemo);
      db.notifications = db.notifications.filter((n) => !n.id.startsWith("demo_"));
      db.demoSeeded = false;
      db.settings.showDemoBanner = false;
      logActivity(db, {
        entityType: "settings",
        entityId: "demo",
        action: "cleared",
        summary: "Demo sample records removed. Studio is now running with clean production data.",
      });
    });
    return NextResponse.json({ ok: true, demoSeeded: false });
  }

  if (body.action === "restore_demo_data") {
    await mutateDB((db) => {
      const demo = buildDemoStudioRecords();
      db.clients = [...demo.clients, ...db.clients.filter((x) => !x.isDemo)];
      db.enquiries = [...demo.enquiries, ...db.enquiries.filter((x) => !x.isDemo)];
      db.bookings = [...demo.bookings, ...db.bookings.filter((x) => !x.isDemo)];
      db.projects = [...demo.projects, ...db.projects.filter((x) => !x.isDemo)];
      db.deliverableLines = [...demo.deliverableLines, ...db.deliverableLines];
      db.deliverableItems = [...demo.deliverableItems, ...db.deliverableItems];
      db.tasks = [...demo.tasks, ...db.tasks];
      db.recurringPackages = [...demo.recurringPackages, ...db.recurringPackages.filter((x) => !x.isDemo)];
      db.scheduleEvents = [...demo.scheduleEvents, ...db.scheduleEvents.filter((x) => !x.isDemo)];
      db.payments = [...demo.payments, ...db.payments.filter((x) => !x.isDemo)];
      db.expenses = [...demo.expenses, ...db.expenses.filter((x) => !x.isDemo)];
      db.documents = [...demo.documents, ...db.documents.filter((x) => !x.isDemo)];
      db.reminders = [...demo.reminders, ...db.reminders.filter((x) => !x.isDemo)];
      db.demoSeeded = true;
      db.settings.showDemoBanner = true;
    });
    return NextResponse.json({ ok: true, demoSeeded: true });
  }

  const updated = await mutateDB((db) => {
    const allowedKeys = [
      "businessName",
      "tagline",
      "location",
      "fullAddress",
      "primaryPhone",
      "primaryWhatsapp",
      "secondaryPhone",
      "email",
      "instagramHandle",
      "instagramUrl",
      "logoUrl",
      "brandAccentHex",
      "brandInkHex",
      "brandPaperHex",
      "paymentReceivingName",
      "upiId",
      "upiQrUrl",
      "bankDetails",
      "taxEnabled",
      "gstNumber",
      "gstRatePercent",
      "quotationPrefix",
      "invoicePrefix",
      "receiptPrefix",
      "defaultPaymentTerms",
      "defaultAdvancePercent",
      "heroHeadline",
      "heroSubheadline",
      "heroShowreelUrl",
      "heroPosterImage",
      "aboutStory",
      "aboutApproach",
      "team",
      "showAvailabilityPublicly",
      "unavailablePublicDates",
      "reminderWindowStart",
      "reminderWindowEnd",
    ] as const;

    for (const k of allowedKeys) {
      if (body[k] !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (db.settings as any)[k] = body[k];
      }
    }
    logActivity(db, {
      entityType: "settings",
      entityId: "business",
      action: "updated",
      summary: "Business settings updated",
    });
    return db.settings;
  });

  revalidatePath("/", "layout");
  return NextResponse.json({ settings: updated });
}
