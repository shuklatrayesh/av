import { NextResponse } from "next/server";
import { formatINR, rupeesToPaise } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import { expenseSchema } from "@/lib/server/validation";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = expenseSchema.safeParse({
    ...body,
    amountRupees: Number(body.amountRupees),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid expense data." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const expense = await mutateDB((db) => {
    const id = createId("exp");
    const created = {
      id,
      projectId: d.projectId || undefined,
      category: d.category,
      title: d.title,
      amountPaise: rupeesToPaise(d.amountRupees),
      date: d.date,
      receiptUrl: d.receiptUrl || undefined,
      notes: d.notes || undefined,
      createdAt: new Date().toISOString(),
    };
    db.expenses.unshift(created);
    logActivity(db, {
      entityType: "expense",
      entityId: id,
      action: "created",
      summary: `Expense added: ${created.title} (${formatINR(created.amountPaise)})`,
    });
    return created;
  });

  return NextResponse.json({ expense }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID." }, { status: 400 });

  await mutateDB((db) => {
    db.expenses = db.expenses.filter((e) => e.id !== id);
  });
  return NextResponse.json({ ok: true });
}
