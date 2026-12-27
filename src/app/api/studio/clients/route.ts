import { NextResponse } from "next/server";
import { normalizePhone } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import { clientSchema } from "@/lib/server/validation";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = clientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid client data." }, { status: 400 });
  }

  const norm = normalizePhone(parsed.data.phone);
  const now = new Date().toISOString();

  const result = await mutateDB((db) => {
    const existing = db.clients.find((c) => c.normalizedPhone === norm);
    if (existing && !body.allowDuplicate) {
      return {
        status: 409 as const,
        error: `A client with this phone number already exists (${existing.name}).`,
        existingClient: existing,
      };
    }

    const id = createId("cli");
    const client = {
      id,
      name: parsed.data.name,
      businessName: parsed.data.businessName || undefined,
      phone: parsed.data.phone,
      normalizedPhone: norm,
      whatsapp: parsed.data.whatsapp ? normalizePhone(parsed.data.whatsapp) : norm,
      email: parsed.data.email || undefined,
      address: parsed.data.address || undefined,
      preferredContact: parsed.data.preferredContact,
      specialRequirements: parsed.data.specialRequirements || undefined,
      privateNotes: parsed.data.privateNotes || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.clients.unshift(client);
    logActivity(db, {
      entityType: "client",
      entityId: id,
      action: "created",
      summary: `Client added: ${client.name}`,
    });
    return { status: 201 as const, client };
  });

  return NextResponse.json(result, { status: result.status });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Missing client ID." }, { status: 400 });

  const updated = await mutateDB((db) => {
    const cli = db.clients.find((c) => c.id === body.id);
    if (!cli) return null;
    if (body.name) cli.name = String(body.name).trim();
    if (body.businessName !== undefined) cli.businessName = body.businessName || undefined;
    if (body.phone) {
      cli.phone = String(body.phone).trim();
      cli.normalizedPhone = normalizePhone(cli.phone);
    }
    if (body.whatsapp !== undefined) cli.whatsapp = body.whatsapp ? normalizePhone(body.whatsapp) : cli.normalizedPhone;
    if (body.email !== undefined) cli.email = body.email || undefined;
    if (body.address !== undefined) cli.address = body.address || undefined;
    if (body.preferredContact) cli.preferredContact = body.preferredContact;
    if (body.specialRequirements !== undefined) cli.specialRequirements = body.specialRequirements || undefined;
    if (body.privateNotes !== undefined) cli.privateNotes = body.privateNotes || undefined;
    cli.updatedAt = new Date().toISOString();
    return cli;
  });

  if (!updated) return NextResponse.json({ error: "Client not found." }, { status: 404 });
  return NextResponse.json({ client: updated });
}
