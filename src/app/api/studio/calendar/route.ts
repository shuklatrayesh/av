import { NextResponse } from "next/server";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.title || !body.date || !body.type) {
    return NextResponse.json({ error: "Title, date, and event type are required." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const ev = await mutateDB((db) => {
    const id = createId("ev");
    const created = {
      id,
      title: String(body.title).trim(),
      type: body.type,
      date: body.date,
      endDate: body.endDate || undefined,
      startTime: body.allDay ? undefined : body.startTime || "10:00",
      endTime: body.allDay ? undefined : body.endTime || "12:00",
      allDay: Boolean(body.allDay),
      prepMinutes: body.prepMinutes ? Number(body.prepMinutes) : undefined,
      travelMinutes: body.travelMinutes ? Number(body.travelMinutes) : undefined,
      location: body.location?.trim() || undefined,
      mapsUrl: body.location ? `https://maps.google.com/?q=${encodeURIComponent(body.location)}` : undefined,
      clientId: body.clientId || undefined,
      projectId: body.projectId || undefined,
      bookingId: body.bookingId || undefined,
      recurring: body.recurring || "none",
      status: "scheduled" as const,
      notes: body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.scheduleEvents.push(created);
    logActivity(db, {
      entityType: "booking",
      entityId: id,
      action: "event_created",
      summary: `Calendar event added: ${created.title} on ${created.date}`,
    });
    return created;
  });

  return NextResponse.json({ event: ev }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Missing event ID." }, { status: 400 });

  const updated = await mutateDB((db) => {
    const ev = db.scheduleEvents.find((e) => e.id === body.id);
    if (!ev) return null;
    if (body.title) ev.title = String(body.title).trim();
    if (body.date) ev.date = body.date;
    if (body.endDate !== undefined) ev.endDate = body.endDate || undefined;
    if (body.startTime !== undefined) ev.startTime = body.startTime || undefined;
    if (body.endTime !== undefined) ev.endTime = body.endTime || undefined;
    if (body.allDay !== undefined) ev.allDay = Boolean(body.allDay);
    if (body.location !== undefined) {
      ev.location = body.location || undefined;
      ev.mapsUrl = body.location ? `https://maps.google.com/?q=${encodeURIComponent(body.location)}` : undefined;
    }
    if (body.status) ev.status = body.status;
    if (body.notes !== undefined) ev.notes = body.notes || undefined;
    ev.updatedAt = new Date().toISOString();

    // Keep linked booking session date in sync when moved on calendar
    if (ev.bookingId && body.date) {
      const bk = db.bookings.find((b) => b.id === ev.bookingId);
      const sess = bk?.sessions.find((s) => s.id === ev.sessionId) || bk?.sessions[0];
      if (sess) {
        sess.date = body.date;
        if (body.startTime) sess.startTime = body.startTime;
        if (body.endTime) sess.endTime = body.endTime;
      }
      if (bk) bk.updatedAt = ev.updatedAt;
    }
    return ev;
  });

  if (!updated) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ event: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID." }, { status: 400 });

  await mutateDB((db) => {
    db.scheduleEvents = db.scheduleEvents.filter((e) => e.id !== id);
  });
  return NextResponse.json({ ok: true });
}
