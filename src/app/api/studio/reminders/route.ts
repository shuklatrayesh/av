import { NextResponse } from "next/server";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (body.entity === "notification_read_all") {
    await mutateDB((db) => {
      const now = new Date().toISOString();
      for (const n of db.notifications) {
        if (n.status === "unread") {
          n.status = "read";
          n.readAt = now;
        }
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (!body.title || !body.dueAt) {
    return NextResponse.json({ error: "Reminder title and date/time are required." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const reminder = await mutateDB((db) => {
    const id = createId("rem");
    const created = {
      id,
      title: String(body.title).trim(),
      type: body.type || "custom",
      clientId: body.clientId || undefined,
      projectId: body.projectId || undefined,
      bookingId: body.bookingId || undefined,
      enquiryId: body.enquiryId || undefined,
      dueAt: body.dueAt,
      offsetLabel: body.offsetLabel || undefined,
      recipient: body.recipient || "owner",
      channels: Array.isArray(body.channels) && body.channels.length > 0 ? body.channels : ["in_app"],
      repeat: body.repeat || "none",
      repeatIntervalDays: body.repeatIntervalDays ? Number(body.repeatIntervalDays) : undefined,
      maxRepeats: body.maxRepeats ? Number(body.maxRepeats) : 10,
      repeatCount: 0,
      messageTemplate: body.messageTemplate || undefined,
      templateLanguage: body.templateLanguage || "en",
      status: "scheduled" as const,
      notes: body.notes || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.reminders.unshift(created);
    logActivity(db, {
      entityType: "reminder",
      entityId: id,
      action: "created",
      summary: `Reminder set: ${created.title}`,
    });
    return created;
  });

  return NextResponse.json({ reminder }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();

  // Update automation rule toggle / timing / language
  if (body.entity === "automation") {
    const rule = await mutateDB((db) => {
      const r = db.automationRules.find((x) => x.id === body.id);
      if (!r) return null;
      if (body.enabled !== undefined) r.enabled = Boolean(body.enabled);
      if (body.offsetMinutes !== undefined) r.offsetMinutes = Number(body.offsetMinutes);
      if (body.recipient) r.recipient = body.recipient;
      if (body.channel) r.channel = body.channel;
      if (body.templateLanguage) r.templateLanguage = body.templateLanguage;
      if (body.messageTemplate !== undefined) r.messageTemplate = body.messageTemplate;
      if (body.repeatIntervalDays !== undefined) r.repeatIntervalDays = Number(body.repeatIntervalDays);
      return r;
    });
    if (!rule) return NextResponse.json({ error: "Rule not found." }, { status: 404 });
    return NextResponse.json({ rule });
  }

  // Update notification status
  if (body.entity === "notification") {
    const note = await mutateDB((db) => {
      const n = db.notifications.find((x) => x.id === body.id);
      if (!n) return null;
      if (body.status) n.status = body.status;
      if (body.status === "read") n.readAt = new Date().toISOString();
      return n;
    });
    if (!note) return NextResponse.json({ error: "Notification not found." }, { status: 404 });
    return NextResponse.json({ notification: note });
  }

  // Update reminder (complete, snooze, pause, cancel, reschedule)
  const reminder = await mutateDB((db) => {
    const r = db.reminders.find((x) => x.id === body.id);
    if (!r) return null;
    if (body.status) r.status = body.status;
    if (body.dueAt) r.dueAt = body.dueAt;
    if (body.snoozeMinutes) {
      const next = new Date(Date.now() + Number(body.snoozeMinutes) * 60 * 1000).toISOString();
      r.snoozedUntil = next;
      r.dueAt = next;
      r.status = "snoozed";
    }
    if (body.title) r.title = String(body.title).trim();
    r.updatedAt = new Date().toISOString();
    return r;
  });

  if (!reminder) return NextResponse.json({ error: "Reminder not found." }, { status: 404 });
  return NextResponse.json({ reminder });
}
