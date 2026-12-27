import { NextResponse } from "next/server";
import { normalizePhone } from "@/lib/domain/calculations";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import { publicEnquirySchema } from "@/lib/server/validation";

// Lightweight in-memory rate limiter (complemented by Firebase App Check / WAF in production)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (bucket.count >= 12) return false;
  bucket.count += 1;
  return true;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many enquiries sent recently. Please chat with us on WhatsApp instead." },
        { status: 429 }
      );
    }

    const raw = await req.json();
    const parsed = publicEnquirySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your details and try again." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    // Honeypot triggered silently
    if (data.website_url && data.website_url.length > 0) {
      return NextResponse.json({ ok: true, id: "received" });
    }

    const normalized = normalizePhone(data.phone);
    const now = new Date();
    const nowIso = now.toISOString();

    const result = await mutateDB((db) => {
      // Duplicate protection: same phone + same service within 15 minutes
      const duplicate = db.enquiries.find((e) => {
        if (e.normalizedPhone !== normalized) return false;
        if (e.serviceName.toLowerCase() !== data.serviceName.toLowerCase()) return false;
        const diffMs = now.getTime() - new Date(e.createdAt).getTime();
        return diffMs < 15 * 60 * 1000;
      });

      if (duplicate) {
        return { duplicate: true, id: duplicate.id };
      }

      const existingClient = db.clients.find((c) => c.normalizedPhone === normalized);
      const id = createId("enq");

      db.enquiries.unshift({
        id,
        clientId: existingClient?.id,
        customerName: data.customerName,
        businessName: data.businessName || undefined,
        phone: data.phone,
        normalizedPhone: normalized,
        email: data.email || undefined,
        source: "website",
        serviceId: data.serviceId,
        serviceName: data.serviceName,
        preferredDate: data.dateUndecided || !data.preferredDate ? undefined : data.preferredDate,
        preferredTime: data.dateUndecided || !data.preferredTime ? undefined : data.preferredTime,
        dateUndecided: Boolean(data.dateUndecided || !data.preferredDate),
        location: data.location || undefined,
        approxBudget: data.approxBudget || undefined,
        requirements: data.requirements || "",
        preferredContact: data.preferredContact,
        referenceId: data.referenceId || undefined,
        referenceTitle: data.referenceTitle || undefined,
        status: "new",
        privacyConsent: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      // Notify owner immediately if automation is enabled
      const newEnqRule = db.automationRules.find((r) => r.trigger === "new_enquiry" && r.enabled);
      if (newEnqRule) {
        db.notifications.unshift({
          id: createId("not"),
          title: `New website enquiry — ${data.customerName}`,
          body: `${data.serviceName}${data.location ? ` · ${data.location}` : ""}${data.preferredDate && !data.dateUndecided ? ` · Preferred: ${data.preferredDate}` : " · Date undecided"}`,
          channel: "in_app",
          status: "unread",
          deliveryVerified: true,
          actionUrl: "/studio/work?tab=enquiries",
          whatsappPhone: normalized,
          whatsappMessage: `Hello ${data.customerName}, thank you for contacting AV Films about ${data.serviceName}. Let's discuss your requirements!`,
          createdAt: nowIso,
        });
      }

      logActivity(db, {
        entityType: "enquiry",
        entityId: id,
        action: "created",
        summary: `Website enquiry received from ${data.customerName} for ${data.serviceName}${data.referenceTitle ? ` (ref: ${data.referenceTitle})` : ""}`,
      });

      return { duplicate: false, id };
    });

    if (result.duplicate) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        id: result.id,
        message: "We already received this enquiry a moment ago. Our team will get back to you shortly.",
      });
    }

    return NextResponse.json(
      {
        ok: true,
        id: result.id,
        message: "Thank you! Your enquiry has been sent to AV Films. We'll reach out shortly.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Something went wrong saving your enquiry. Please message us on WhatsApp." },
      { status: 500 }
    );
  }
}
