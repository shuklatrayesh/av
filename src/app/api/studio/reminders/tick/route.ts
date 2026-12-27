import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/server/auth";
import { createId, mutateDB } from "@/lib/server/db";

/**
 * Reliable backend scheduler endpoint.
 * Call via Vercel Cron / Cloud Scheduler with `Authorization: Bearer <CRON_SECRET>`
 * OR from an authenticated Studio session to process due reminders into Notifications.
 * Does NOT claim unverified external delivery (WhatsApp/Email) when not configured.
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const session = isCron ? null : await getServerSession();

  if (!isCron && !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const processed = await mutateDB((db) => {
    let triggered = 0;

    for (const r of db.reminders) {
      if (r.status !== "scheduled" && r.status !== "snoozed") continue;
      if (new Date(r.dueAt).getTime() > now.getTime()) continue;

      r.status = "due";
      r.updatedAt = nowIso;

      // Prevent duplicate unread notification for same reminder
      const exists = db.notifications.some(
        (n) => n.reminderId === r.id && (n.status === "unread" || n.status === "prepared")
      );
      if (!exists) {
        const client = r.clientId ? db.clients.find((c) => c.id === r.clientId) : undefined;
        const isManualWa = r.channels.includes("whatsapp_manual");
        db.notifications.unshift({
          id: createId("not"),
          reminderId: r.id,
          title: r.title,
          body: r.notes || `Reminder due (${r.recipient === "customer" ? "review before sending" : "personal"})`,
          channel: isManualWa ? "whatsapp_manual" : "in_app",
          status: isManualWa ? "prepared" : "unread",
          deliveryVerified: !isManualWa,
          actionUrl: r.projectId ? `/studio/work/${r.projectId}` : "/studio/reminders",
          whatsappPhone: client?.normalizedPhone,
          whatsappMessage: r.messageTemplate,
          createdAt: nowIso,
        });
        triggered += 1;
      }
    }

    return { triggered, checkedAt: nowIso };
  });

  return NextResponse.json(processed);
}
