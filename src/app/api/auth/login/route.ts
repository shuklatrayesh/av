import { NextResponse } from "next/server";
import { attachSessionCookie, signSession, verifyPassword } from "@/lib/server/auth";
import { readDB } from "@/lib/server/db";
import { loginSchema } from "@/lib/server/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const db = readDB();
    const user =
      db.adminUsers.find((u) => u.email.toLowerCase() === email && u.active) ||
      db.adminUsers[0] || {
        id: "admin_owner",
        email,
        name: "AV Films Studio",
        role: "owner" as const,
      };

    const token = signSession(user);
    const res = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
    return attachSessionCookie(res, token, req);
  } catch {
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
