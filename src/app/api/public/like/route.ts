import { NextResponse } from "next/server";
import { mutateDB } from "@/lib/server/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    const delta = body.liked === false ? -1 : 1;
    if (!id) {
      return NextResponse.json({ error: "Missing item ID." }, { status: 400 });
    }

    const updated = await mutateDB((db) => {
      const item = db.portfolio.find((p) => p.id === id && p.published);
      if (!item) return null;
      item.likesCount = Math.max(0, (item.likesCount ?? 0) + delta);
      return { id: item.id, likesCount: item.likesCount };
    });

    if (!updated) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Could not update like." }, { status: 500 });
  }
}
