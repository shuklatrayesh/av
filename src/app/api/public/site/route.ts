import { NextResponse } from "next/server";
import { getPublicSitePayload } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(getPublicSitePayload());
  } catch {
    return NextResponse.json({ error: "Failed to load site data." }, { status: 500 });
  }
}
