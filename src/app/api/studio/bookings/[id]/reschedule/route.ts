import { NextResponse } from "next/server";
import { addDays, detectScheduleConflicts, toISTTimestamp } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { logActivity, mutateDB } from "@/lib/server/db";

/**
 * Reschedules a booking and automatically updates linked calendar events & reminders
 * so nothing goes out of sync or creates duplicate reminders.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  if (!body.date) {
    return NextResponse.json({ error: "New date is required." }, { status: 400 });
  }

  const result = await mutateDB((db) => {
    const bk = db.bookings.find((b) => b.id === id);
    if (!bk) return { error: "Booking not found.", status: 404 as const };

    const targetSession = body.sessionId
      ? bk.sessions.find((s) => s.id === body.sessionId)
      : bk.sessions[0];

    const updatedSession = {
      id: targetSession?.id || `sess_${Date.now()}`,
      date: String(body.date),
      startTime: body.startTime || targetSession?.startTime || "10:00",
      endTime: body.endTime || targetSession?.endTime || "14:00",
      prepMinutes: targetSession?.prepMinutes ?? 30,
      travelMinutes: targetSession?.travelMinutes ?? 30,
      location: body.location ?? targetSession?.location,
      mapsUrl:
        body.location ?? targetSession?.location
          ? `https://maps.google.com/?q=${encodeURIComponent(body.location ?? targetSession?.location ?? "")}`
          : undefined,
    };

    if (!body.overrideConflict) {
      const conflicts = detectScheduleConflicts({
        sessions: [updatedSession],
        existingBookings: db.bookings,
        existingEvents: db.scheduleEvents,
        excludeBookingId: bk.id,
      });
      if (conflicts.length > 0) {
        return { error: "New date conflicts with another event.", conflicts, status: 409 as const };
      }
    }

    const oldDate = targetSession?.date || "unscheduled";
    if (targetSession) {
      Object.assign(targetSession, updatedSession);
    } else {
      bk.sessions.push(updatedSession);
    }

    const now = new Date().toISOString();
    bk.status = "rescheduled";
    bk.updatedAt = now;

    // Update linked calendar event(s)
    let updatedEvents = 0;
    for (const ev of db.scheduleEvents) {
      if (ev.bookingId === bk.id && (!body.sessionId || ev.sessionId === body.sessionId)) {
        ev.date = updatedSession.date;
        ev.startTime = updatedSession.startTime;
        ev.endTime = updatedSession.endTime;
        ev.location = updatedSession.location;
        ev.mapsUrl = updatedSession.mapsUrl;
        ev.status = "scheduled";
        ev.updatedAt = now;
        updatedEvents += 1;
      }
    }

    // Update linked future reminders automatically (preventing duplicates)
    let updatedReminders = 0;
    for (const r of db.reminders) {
      if (
        r.bookingId === bk.id &&
        (r.type === "upcoming_shoot" || r.type === "leave_for_venue") &&
        (r.status === "scheduled" || r.status === "due" || r.status === "snoozed")
      ) {
        if (r.type === "upcoming_shoot") {
          r.dueAt = toISTTimestamp(addDays(updatedSession.date, -1), "09:00");
        } else {
          // 1 hour before new start time
          const [h, m] = updatedSession.startTime.split(":").map(Number);
          const leaveHour = Math.max(0, h - 1);
          r.dueAt = toISTTimestamp(
            updatedSession.date,
            `${String(leaveHour).padStart(2, "0")}:${String(m || 0).padStart(2, "0")}`
          );
        }
        r.status = "scheduled";
        r.updatedAt = now;
        updatedReminders += 1;
      }
    }

    logActivity(db, {
      entityType: "booking",
      entityId: bk.id,
      action: "rescheduled",
      summary: `Rescheduled "${bk.projectName}" from ${oldDate} to ${updatedSession.date} (${updatedEvents} event(s), ${updatedReminders} reminder(s) synced)`,
    });

    return {
      status: 200 as const,
      booking: bk,
      updatedEvents,
      updatedReminders,
    };
  });

  if ("error" in result) {
    return NextResponse.json(result, { status: result.status });
  }
  return NextResponse.json(result);
}
