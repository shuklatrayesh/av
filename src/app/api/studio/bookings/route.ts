import { NextResponse } from "next/server";
import {
  addDays,
  detectScheduleConflicts,
  normalizePhone,
  rupeesToPaise,
  toISTTimestamp,
} from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import type { ShootSession } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.projectName || !body.serviceName || (!body.clientId && (!body.clientName || !body.phone))) {
    return NextResponse.json(
      { error: "Client details, project name, and service are required." },
      { status: 400 }
    );
  }

  const result = await mutateDB((db) => {
    const now = new Date().toISOString();
    const sessions: ShootSession[] = Array.isArray(body.sessions) && body.sessions.length > 0
      ? body.sessions.map((s: Partial<ShootSession>) => ({
          id: createId("sess"),
          date: s.date || "",
          startTime: s.startTime || "10:00",
          endTime: s.endTime || "14:00",
          prepMinutes: Number(s.prepMinutes ?? 30),
          travelMinutes: Number(s.travelMinutes ?? 30),
          location: s.location || undefined,
          mapsUrl: s.location ? `https://maps.google.com/?q=${encodeURIComponent(s.location)}` : undefined,
          label: s.label || undefined,
        })).filter((s: ShootSession) => Boolean(s.date))
      : body.date
      ? [
          {
            id: createId("sess"),
            date: body.date,
            startTime: body.startTime || "10:00",
            endTime: body.endTime || "14:00",
            prepMinutes: Number(body.prepMinutes ?? 30),
            travelMinutes: Number(body.travelMinutes ?? 30),
            location: body.location || undefined,
            mapsUrl: body.location ? `https://maps.google.com/?q=${encodeURIComponent(body.location)}` : undefined,
          },
        ]
      : [];

    if (sessions.length > 0 && !body.overrideConflict) {
      const conflicts = detectScheduleConflicts({
        sessions,
        existingBookings: db.bookings,
        existingEvents: db.scheduleEvents,
      });
      if (conflicts.length > 0) {
        return { status: 409 as const, error: "Schedule conflict detected.", conflicts };
      }
    }

    let client = body.clientId ? db.clients.find((c) => c.id === body.clientId) : undefined;
    if (!client) {
      const norm = normalizePhone(body.phone || "");
      client = db.clients.find((c) => c.normalizedPhone === norm);
      if (!client) {
        client = {
          id: createId("cli"),
          name: String(body.clientName).trim(),
          businessName: body.businessName?.trim() || undefined,
          phone: String(body.phone).trim(),
          normalizedPhone: norm,
          whatsapp: norm,
          preferredContact: "whatsapp",
          createdAt: now,
          updatedAt: now,
        };
        db.clients.unshift(client);
      }
    }

    const agreedPaise = body.agreedAmountRupees ? rupeesToPaise(body.agreedAmountRupees) : 0;
    const advancePaise = body.advanceReceivedRupees ? rupeesToPaise(body.advanceReceivedRupees) : 0;
    const bookingId = createId("bk");
    const projectId = createId("proj");

    const project = {
      id: projectId,
      clientId: client.id,
      bookingId,
      name: String(body.projectName).trim(),
      serviceName: String(body.serviceName).trim(),
      status: sessions.length > 0 ? ("scheduled" as const) : ("planning" as const),
      pricingModel: body.pricingModel || ("fixed" as const),
      baseAgreedAmountPaise: agreedPaise,
      discountPaise: 0,
      paymentMilestones: [],
      deliveryLinks: [],
      notes: body.notes || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.projects.unshift(project);

    const booking = {
      id: bookingId,
      clientId: client.id,
      projectId,
      projectName: project.name,
      serviceName: project.serviceName,
      bookingType: body.bookingType || ("half_day" as const),
      status: body.status || (sessions.length > 0 ? "confirmed" : "tentative"),
      sessions,
      agreedAmountPaise: agreedPaise,
      advanceExpectedPaise: body.advanceExpectedRupees ? rupeesToPaise(body.advanceExpectedRupees) : undefined,
      conflictOverridden: Boolean(body.overrideConflict),
      notes: body.notes || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.bookings.unshift(booking);

    if (advancePaise > 0) {
      const seq = db.settings.nextReceiptSeq++;
      const receiptNumber = `${db.settings.receiptPrefix}-${new Date().getFullYear()}-${String(seq).padStart(3, "0")}`;
      db.payments.unshift({
        id: createId("pay"),
        clientId: client.id,
        projectId,
        amountPaise: advancePaise,
        kind: "advance",
        method: body.advanceMethod || "upi",
        date: new Date().toISOString().slice(0, 10),
        verificationStatus: "verified",
        receiptNumber,
        privateNote: "Recorded with booking creation",
        createdAt: now,
      });
    }

    for (const sess of sessions) {
      const evId = createId("ev");
      db.scheduleEvents.push({
        id: evId,
        title: booking.projectName,
        type: booking.serviceName.toLowerCase().includes("wedding") ? "wedding" : "shoot",
        date: sess.date,
        startTime: sess.startTime,
        endTime: sess.endTime,
        allDay: false,
        prepMinutes: sess.prepMinutes,
        travelMinutes: sess.travelMinutes,
        location: sess.location,
        mapsUrl: sess.mapsUrl,
        clientId: client.id,
        projectId,
        bookingId,
        sessionId: sess.id,
        status: "scheduled",
        createdAt: now,
        updatedAt: now,
      });

      if (body.createReminders !== false) {
        db.reminders.unshift({
          id: createId("rem"),
          title: `Tomorrow: ${booking.projectName}`,
          type: "upcoming_shoot",
          clientId: client.id,
          projectId,
          bookingId,
          eventId: evId,
          dueAt: toISTTimestamp(addDays(sess.date, -1), "09:00"),
          offsetLabel: "1 day before",
          recipient: "owner",
          channels: ["in_app"],
          repeat: "none",
          status: "scheduled",
          dedupeKey: `booking:${bookingId}:${sess.id}:1d`,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    logActivity(db, {
      entityType: "booking",
      entityId: bookingId,
      action: "created",
      summary: `Booking created: ${booking.projectName} (${booking.status})`,
    });

    return { status: 201 as const, booking, project, client };
  });

  if ("error" in result) {
    return NextResponse.json(result, { status: result.status });
  }
  return NextResponse.json(result, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Missing booking ID." }, { status: 400 });

  const result = await mutateDB((db) => {
    const bk = db.bookings.find((b) => b.id === body.id);
    if (!bk) return null;
    const now = new Date().toISOString();
    const prevStatus = bk.status;

    if (body.status) bk.status = body.status;
    if (body.notes !== undefined) bk.notes = body.notes;
    if (body.cancellationReason !== undefined) bk.cancellationReason = body.cancellationReason;
    if (body.cancellationChargeRupees !== undefined) {
      bk.cancellationChargePaise = rupeesToPaise(body.cancellationChargeRupees);
    }
    bk.updatedAt = now;

    // When a booking is cancelled, cancel future reminders and calendar events linked to it!
    if (body.status === "cancelled" && prevStatus !== "cancelled") {
      for (const ev of db.scheduleEvents) {
        if (ev.bookingId === bk.id) {
          ev.status = "cancelled";
          ev.updatedAt = now;
        }
      }
      for (const r of db.reminders) {
        if (
          r.bookingId === bk.id &&
          (r.status === "scheduled" || r.status === "snoozed" || r.status === "due")
        ) {
          r.status = "cancelled";
          r.updatedAt = now;
        }
      }
      if (bk.projectId) {
        const proj = db.projects.find((p) => p.id === bk.projectId);
        if (proj) {
          proj.status = "cancelled";
          proj.updatedAt = now;
        }
      }
      logActivity(db, {
        entityType: "booking",
        entityId: bk.id,
        action: "cancelled",
        summary: `Booking cancelled: ${bk.projectName}. Future reminders & events cancelled.`,
      });
    } else {
      logActivity(db, {
        entityType: "booking",
        entityId: bk.id,
        action: "updated",
        summary: `Booking status updated to ${bk.status} for ${bk.projectName}`,
      });
    }

    return bk;
  });

  if (!result) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  return NextResponse.json({ booking: result });
}
