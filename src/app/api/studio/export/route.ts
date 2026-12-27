import { NextResponse } from "next/server";
import { paiseToRupees } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { readDB } from "@/lib/server/db";

function csvEscape(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "backup";
  const db = readDB();

  if (type === "payments_csv") {
    const header = "Receipt,Date,Client,Project,Kind,Method,Amount INR,Status,Reference\n";
    const rows = db.payments.map((p) => {
      const cli = db.clients.find((c) => c.id === p.clientId)?.name || "";
      const proj = db.projects.find((x) => x.id === p.projectId)?.name || "";
      return [p.receiptNumber, p.date, cli, proj, p.kind, p.method, paiseToRupees(p.amountPaise), p.verificationStatus, p.reference]
        .map(csvEscape)
        .join(",");
    });
    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="av-films-payments-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (type === "expenses_csv") {
    const header = "Date,Category,Title,Project,Amount INR,Notes\n";
    const rows = db.expenses.map((e) => {
      const proj = e.projectId ? db.projects.find((x) => x.id === e.projectId)?.name || "" : "General";
      return [e.date, e.category, e.title, proj, paiseToRupees(e.amountPaise), e.notes]
        .map(csvEscape)
        .join(",");
    });
    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="av-films-expenses-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  // Full backup JSON excluding password hashes
  const { adminUsers, ...safe } = db;
  void adminUsers;
  return new NextResponse(JSON.stringify(safe, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="av-films-studio-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
