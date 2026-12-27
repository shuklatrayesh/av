import { NextResponse } from "next/server";
import {
  addDays,
  detectScheduleConflicts,
  rupeesToPaise,
  toISTTimestamp,
} from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import type { BookingStatus, ShootSession } from "@/lib/types";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  const result = await mutateDB((db) => {
    const enq = db.enquiries.find((e) => e.id === id);
    if (!enq) return { error: "Enquiry not found.", status: 404 as const };

    const now = new Date().toISOString();
    const shootDate = body.date || enq.preferredDate || "";
    const startTime = body.startTime || enq.preferredTime || "10:00";
    const endTime = body.endTime || "14:00";

    const sessions: ShootSession[] = shootDate
      ? [
          {
            id: createId("sess"),
            date: shootDate,
            startTime,
            endTime,
            prepMinutes: Number(body.prepMinutes ?? 30),
            travelMinutes: Number(body.travelMinutes ?? 30),
            location: body.location || enq.location || undefined,
            mapsUrl:
              body.location || enq.location
                ? `https://maps.google.com/?q=${encodeURIComponent(body.location || enq.location || "")}`
                : undefined,
          },
        ]
      : [];

    // Check conflicts unless owner intentionally overrode
    if (sessions.length > 0 && !body.overrideConflict) {
      const conflicts = detectScheduleConflicts({
        sessions,
        existingBookings: db.bookings,
        existingEvents: db.scheduleEvents,
      });
      if (conflicts.length > 0) {
        return { error: "Schedule conflict detected.", conflicts, status: 409 as const };
      }
    }

    // Reuse existing matching client or create new client
    let client = db.clients.find(
      (c) => c.id === enq.clientId || c.normalizedPhone === enq.normalizedPhone
    );
    if (!client) {
      client = {
        id: createId("cli"),
        name: enq.customerName,
        businessName: enq.businessName,
        phone: enq.phone,
        normalizedPhone: enq.normalizedPhone,
        whatsapp: enq.normalizedPhone,
        email: enq.email,
        address: enq.location,
        preferredContact: enq.preferredContact,
        createdAt: now,
        updatedAt: now,
      };
      db.clients.unshift(client);
    }

    const agreedPaise = body.agreedAmountRupees
      ? rupeesToPaise(body.agreedAmountRupees)
      : enq.estimatedValuePaise || 0;
    const bookingId = createId("bk");
    const projectId = createId("proj");
    const projectName =
      body.projectName?.trim() ||
      `${enq.businessName || enq.customerName} — ${enq.serviceName}`;
    const bookingStatus: BookingStatus = body.status || (shootDate ? "confirmed" : "tentative");

    const project = {
      id: projectId,
      clientId: client.id,
      bookingId,
      enquiryId: enq.id,
      name: projectName,
      serviceId: enq.serviceId,
      serviceName: enq.serviceName,
      status: shootDate ? ("scheduled" as const) : ("planning" as const),
      pricingModel: body.pricingModel || ("fixed" as const),
      baseAgreedAmountPaise: agreedPaise,
      discountPaise: 0,
      paymentMilestones: [],
      requirements: enq.requirements,
      deliveryLinks: [],
      notes: enq.notes,
      createdAt: now,
      updatedAt: now,
    };
    db.projects.unshift(project);

    const booking = {
      id: bookingId,
      clientId: client.id,
      projectId,
      enquiryId: enq.id,
      projectName,
      serviceName: enq.serviceName,
      bookingType: body.bookingType || ("half_day" as const),
      status: bookingStatus,
      sessions,
      agreedAmountPaise: agreedPaise,
      advanceExpectedPaise: body.advanceRupees ? rupeesToPaise(body.advanceRupees) : undefined,
      conflictOverridden: Boolean(body.overrideConflict),
      notes: enq.requirements,
      createdAt: now,
      updatedAt: now,
    };
    db.bookings.unshift(booking);

    // Sync calendar events & reminders
    for (const sess of sessions) {
      const evId = createId("ev");
      db.scheduleEvents.push({
        id: evId,
        title: projectName,
        type: enq.serviceName.toLowerCase().includes("wedding") ? "wedding" : "shoot",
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

      // Automatic 1-day-before owner reminder (deduplicated)
      if (db.automationRules.some((r) => r.trigger === "shoot_before_1d" && r.enabled)) {
        db.reminders.unshift({
          id: createId("rem"),
          title: `Tomorrow: ${projectName}`,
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

    enq.status = "converted";
    enq.clientId = client.id;
    enq.convertedBookingId = bookingId;
    enq.convertedProjectId = projectId;
    enq.updatedAt = now;

    logActivity(db, {
      entityType: "booking",
      entityId: bookingId,
      action: "converted_from_enquiry",
      summary: `Converted enquiry from ${enq.customerName} into ${bookingStatus} booking "${projectName}"`,
    });

    return { status: 201 as const, booking, project, client };
  });

  if ("error" in result) {
    return NextResponse.json(result, { status: result.status });
  }
  return NextResponse.json(result, { status: 201 });
}
