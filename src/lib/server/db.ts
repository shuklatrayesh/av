import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { ActivityEntry, StudioDatabase } from "../types";
import { calculateProjectFinancials, todayIST } from "../domain/calculations";
import { buildSeedDatabase } from "./seed";

const DB_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "studio-db.json");

const globalForDb = globalThis as unknown as {
  __avfWriteLock?: Promise<void>;
};

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export function getDataProviderMode(): "local" | "firebase" {
  if (
    process.env.DATA_PROVIDER === "firebase" &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_ADMIN_PROJECT_ID
  ) {
    return "firebase";
  }
  return "local";
}

function ensureFile(): StudioDatabase {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedDatabase();
    writeAtomic(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw) as StudioDatabase;
}

function writeAtomic(db: StudioDatabase): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const tmp = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
}

export function readDB(): StudioDatabase {
  return ensureFile();
}

export async function mutateDB<T>(fn: (db: StudioDatabase) => T | Promise<T>): Promise<T> {
  const previous = globalForDb.__avfWriteLock ?? Promise.resolve();
  let release!: () => void;
  globalForDb.__avfWriteLock = new Promise<void>((resolve) => {
    release = resolve;
  });

  await previous;
  try {
    const db = ensureFile();
    const result = await fn(db);
    writeAtomic(db);
    return result;
  } finally {
    release();
  }
}

export function logActivity(
  db: StudioDatabase,
  entry: Omit<ActivityEntry, "id" | "createdAt">
): void {
  db.activityLog.unshift({
    ...entry,
    id: createId("act"),
    createdAt: new Date().toISOString(),
  });
  if (db.activityLog.length > 300) {
    db.activityLog.length = 300;
  }
}

/**
 * Automatically cancels open payment reminders for a project when its balance reaches <= 0.
 * Never cancels unrelated reminders (like shoots or delivery).
 */
export function syncPaymentRemindersForProject(db: StudioDatabase, projectId: string): number {
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) return 0;

  const fin = calculateProjectFinancials({
    project,
    deliverableLines: db.deliverableLines,
    adjustments: db.deliverableAdjustments,
    payments: db.payments,
    expenses: db.expenses,
    asOfDate: todayIST(),
  });

  let cancelled = 0;
  if (fin.balanceDuePaise <= 0) {
    const now = new Date().toISOString();
    for (const r of db.reminders) {
      if (
        r.projectId === projectId &&
        (r.type === "collect_remaining_payment" || r.type === "collect_advance") &&
        (r.status === "scheduled" || r.status === "due" || r.status === "snoozed")
      ) {
        r.status = "cancelled";
        r.updatedAt = now;
        cancelled += 1;
      }
    }
    for (const ev of db.scheduleEvents) {
      if (ev.projectId === projectId && ev.type === "payment_due" && ev.status !== "cancelled") {
        ev.status = "completed";
        ev.updatedAt = now;
      }
    }
  }
  return cancelled;
}

/**
 * Generates or returns strictly public, safe website payload.
 * Private clients, enquiries, payments, expenses, drafts, and secrets are NEVER included.
 */
export function getPublicSitePayload() {
  const db = readDB();
  const s = db.settings;

  const publishedPortfolio = db.portfolio
    .filter((p) => p.published)
    .sort((a, b) => a.order - b.order)
    .map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      clientName: p.clientApprovedToShow ? p.clientName : undefined,
      category: p.category,
      serviceId: p.serviceId,
      mediaType: p.mediaType,
      description: p.description,
      contribution: p.contribution,
      coverImage: p.coverImage,
      mediaUrl: p.mediaUrl,
      embedUrl: p.embedUrl,
      externalUrl: p.externalUrl,
      aspect: p.aspect,
      year: p.year,
      featured: p.featured,
      likesCount: p.likesCount ?? 0,
      tags: p.tags,
    }));

  const publishedServices = db.services
    .filter((srv) => srv.published)
    .sort((a, b) => a.order - b.order);

  const publishedSpotlights = db.clientSpotlights
    .filter((c) => c.published && c.permissionVerified)
    .sort((a, b) => a.order - b.order);

  const publishedTestimonials = db.testimonials
    .filter((t) => t.published && t.verified);

  // Only expose busy date keys if owner enabled it — zero client names or event titles.
  const bookedDates: string[] = [];
  if (s.showAvailabilityPublicly) {
    const set = new Set<string>(s.unavailablePublicDates);
    for (const b of db.bookings) {
      if (b.status === "confirmed") {
        for (const sess of b.sessions) {
          if (sess.date) set.add(sess.date);
        }
      }
    }
    bookedDates.push(...Array.from(set).sort());
  }

  return {
    site: {
      businessName: s.businessName,
      tagline: s.tagline,
      location: s.location,
      coordinates: s.coordinates,
      primaryPhone: s.primaryPhone,
      primaryWhatsapp: s.primaryWhatsapp,
      secondaryPhone: s.secondaryPhone,
      email: s.email,
      instagramHandle: s.instagramHandle,
      instagramUrl: s.instagramUrl,
      logoUrl: s.logoUrl,
      heroHeadline: s.heroHeadline,
      heroSubheadline: s.heroSubheadline,
      heroShowreelUrl: s.heroShowreelUrl,
      heroPosterImage: s.heroPosterImage,
      aboutStory: s.aboutStory,
      aboutApproach: s.aboutApproach,
      processSteps: s.processSteps,
      btsItems: s.btsItems,
      team: s.team,
      showAvailabilityPublicly: s.showAvailabilityPublicly,
      bookedDates,
    },
    counts: {
      totalPublished: publishedPortfolio.length,
      reelsCount: publishedPortfolio.filter(
        (p) => p.mediaType === "video_vertical" || p.mediaType === "video_landscape"
      ).length,
      stillsCount: publishedPortfolio.filter((p) => p.mediaType === "photo").length,
      servicesCount: publishedServices.length,
    },
    portfolio: publishedPortfolio,
    services: publishedServices,
    clientSpotlights: publishedSpotlights,
    testimonials: publishedTestimonials,
  };
}
