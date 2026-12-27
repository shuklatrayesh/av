import { NextResponse } from "next/server";
import { getPublicSitePayload } from "@/lib/server/db";

export const dynamic = "force-dynamic";

function extractDriveId(item: { mediaUrl?: string; embedUrl?: string }): string | null {
  const source = item.mediaUrl || item.embedUrl || "";
  const m = source.match(/\/file\/d\/([a-zA-Z0-9_-]{10,80})/);
  return m ? m[1] : null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { portfolio } = getPublicSitePayload();
  const item = portfolio.find((p) => p.id === id);
  if (!item) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const driveId = extractDriveId(item);
  if (!driveId) {
    return NextResponse.json({ error: "No Drive video ID found." }, { status: 400 });
  }

  const upstreamUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
    driveId
  )}&export=download&confirm=t`;

  const headers = new Headers();
  const range = req.headers.get("range");
  if (range) {
    headers.set("Range", range);
  }
  headers.set("User-Agent", "Mozilla/5.0");

  try {
    const upstream = await fetch(upstreamUrl, {
      headers,
      redirect: "follow",
    });

    const contentType = upstream.headers.get("content-type") || "";
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json({ error: "Upstream unavailable." }, { status: 502 });
    }
    if (!contentType.startsWith("video/") && !contentType.includes("octet-stream")) {
      return NextResponse.json({ error: "Unsupported media stream." }, { status: 502 });
    }

    const resHeaders = new Headers();
    resHeaders.set("Content-Type", contentType.startsWith("video/") ? contentType : "video/mp4");
    resHeaders.set("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");
    resHeaders.set("Cache-Control", "public, max-age=3600");

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) resHeaders.set("Content-Range", contentRange);

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) resHeaders.set("Content-Length", contentLength);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    return NextResponse.json({ error: "Failed to stream video." }, { status: 502 });
  }
}
