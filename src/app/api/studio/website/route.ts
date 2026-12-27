import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const now = new Date().toISOString();

  const res = await mutateDB((db) => {
    switch (body.entity) {
      case "portfolio": {
        const id = body.id || createId("pf");
        const existing = db.portfolio.find((p) => p.id === id);
        if (existing) {
          Object.assign(existing, {
            title: body.title ?? existing.title,
            category: body.category ?? existing.category,
            description: body.description ?? existing.description,
            contribution: body.contribution ?? existing.contribution,
            clientName: body.clientName !== undefined ? body.clientName : existing.clientName,
            clientApprovedToShow: body.clientApprovedToShow ?? existing.clientApprovedToShow,
            coverImage: body.coverImage ?? existing.coverImage,
            mediaUrl: body.mediaUrl !== undefined ? body.mediaUrl : existing.mediaUrl,
            embedUrl: body.embedUrl !== undefined ? body.embedUrl : existing.embedUrl,
            aspect: body.aspect ?? existing.aspect,
            mediaType: body.mediaType ?? existing.mediaType,
            featured: body.featured ?? existing.featured,
            published: body.published ?? existing.published,
            order: body.order ?? existing.order,
            updatedAt: now,
          });
          logActivity(db, {
            entityType: "website",
            entityId: id,
            action: "portfolio_updated",
            summary: `Updated portfolio item "${existing.title}" (${existing.published ? "published" : "draft"})`,
          });
          return existing;
        }
        const created = {
          id,
          title: String(body.title || "Untitled Project").trim(),
          slug: String(body.title || "project").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          clientName: body.clientName || undefined,
          clientApprovedToShow: Boolean(body.clientApprovedToShow),
          category: body.category || "Commercial",
          mediaType: body.mediaType || "photo",
          description: body.description || "",
          contribution: body.contribution || "Production & Editing",
          coverImage: body.coverImage || "/gallery/frame-4.webp",
          mediaUrl: body.mediaUrl || undefined,
          embedUrl: body.embedUrl || undefined,
          aspect: body.aspect || "landscape",
          year: body.year || String(new Date().getFullYear()),
          featured: Boolean(body.featured),
          published: Boolean(body.published), // defaults to draft until explicitly published
          order: db.portfolio.length + 1,
          tags: Array.isArray(body.tags) ? body.tags : [],
          createdAt: now,
          updatedAt: now,
        };
        db.portfolio.unshift(created);
        logActivity(db, {
          entityType: "website",
          entityId: id,
          action: "portfolio_created",
          summary: `Added portfolio item "${created.title}" (${created.published ? "published" : "draft"})`,
        });
        return created;
      }

      case "service": {
        const id = body.id || createId("srv");
        const existing = db.services.find((s) => s.id === id);
        if (existing) {
          Object.assign(existing, {
            title: body.title ?? existing.title,
            summary: body.summary ?? existing.summary,
            description: body.description ?? existing.description,
            group: body.group ?? existing.group,
            isOngoingManagement: body.isOngoingManagement ?? existing.isOngoingManagement,
            published: body.published ?? existing.published,
          });
          return existing;
        }
        const created = {
          id,
          slug: String(body.title || "service").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          title: String(body.title || "New Service").trim(),
          group: body.group || "production",
          summary: body.summary || "",
          description: body.description || "",
          isOngoingManagement: Boolean(body.isOngoingManagement),
          coverImage: body.coverImage || "/gallery/frame-4.webp",
          sampleDeliverables: Array.isArray(body.sampleDeliverables) ? body.sampleDeliverables : [],
          published: Boolean(body.published ?? true),
          order: db.services.length + 1,
        };
        db.services.push(created);
        return created;
      }

      case "spotlight": {
        const sp = db.clientSpotlights.find((c) => c.id === body.id);
        if (sp) {
          if (body.name !== undefined) sp.name = body.name;
          if (body.projectTitle !== undefined) sp.projectTitle = body.projectTitle;
          if (body.contribution !== undefined) sp.contribution = body.contribution;
          if (body.note !== undefined) sp.note = body.note;
          if (body.permissionVerified !== undefined) sp.permissionVerified = Boolean(body.permissionVerified);
          // Safety: never allow published=true unless permissionVerified is true
          if (body.published !== undefined) {
            sp.published = Boolean(body.published) && sp.permissionVerified;
          }
          return sp;
        }
        return null;
      }

      case "testimonial": {
        const id = body.id || createId("tst");
        const existing = db.testimonials.find((t) => t.id === id);
        if (existing) {
          Object.assign(existing, {
            customerName: body.customerName ?? existing.customerName,
            businessName: body.businessName ?? existing.businessName,
            projectType: body.projectType ?? existing.projectType,
            review: body.review ?? existing.review,
            verified: body.verified ?? existing.verified,
            published: Boolean(body.published ?? existing.published) && Boolean(body.verified ?? existing.verified),
          });
          return existing;
        }
        const created = {
          id,
          customerName: String(body.customerName || "").trim(),
          businessName: body.businessName || undefined,
          projectType: String(body.projectType || "").trim(),
          review: String(body.review || "").trim(),
          photoUrl: body.photoUrl || undefined,
          verified: Boolean(body.verified),
          published: Boolean(body.published) && Boolean(body.verified),
          createdAt: now,
        };
        db.testimonials.unshift(created);
        return created;
      }

      default:
        return null;
    }
  });

  if (!res) return NextResponse.json({ error: "Invalid website content operation." }, { status: 400 });
  revalidatePath("/", "layout");
  return NextResponse.json({ item: res });
}

export async function DELETE(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const entity = searchParams.get("entity");
  const id = searchParams.get("id");
  if (!entity || !id) return NextResponse.json({ error: "Missing parameters." }, { status: 400 });

  await mutateDB((db) => {
    if (entity === "portfolio") db.portfolio = db.portfolio.filter((p) => p.id !== id);
    if (entity === "service") db.services = db.services.filter((s) => s.id !== id);
    if (entity === "testimonial") db.testimonials = db.testimonials.filter((t) => t.id !== id);
  });
  return NextResponse.json({ ok: true });
}
