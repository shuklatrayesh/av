"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, Plus, ShieldCheck, Star, Trash2 } from "lucide-react";
import { useStudio } from "@/components/studio/StudioContext";

export default function WebsiteManagerPage() {
  const { data, refresh, toast } = useStudio();
  const [tab, setTab] = useState<"portfolio" | "services" | "clients" | "testimonials">("portfolio");

  // Add portfolio form
  const [pfTitle, setPfTitle] = useState("");
  const [pfCategory, setPfCategory] = useState("Product");
  const [pfType, setPfType] = useState("photo");
  const [pfCover, setPfCover] = useState("/gallery/frame-4.webp");
  const [pfEmbed, setPfEmbed] = useState("");
  const [pfContrib, setPfContrib] = useState("Production & Editing");
  const [pfPublished, setPfPublished] = useState(false);

  // Add service form
  const [srvTitle, setSrvTitle] = useState("");
  const [srvGroup, setSrvGroup] = useState("production");
  const [srvSummary, setSrvSummary] = useState("");
  const [srvOngoing, setSrvOngoing] = useState(false);

  // Add genuine testimonial form
  const [tName, setTName] = useState("");
  const [tBiz, setTBiz] = useState("");
  const [tType, setTType] = useState("");
  const [tReview, setTReview] = useState("");
  const [tVerified, setTVerified] = useState(false);

  if (!data) return null;

  async function save(payload: Record<string, unknown>, msg: string) {
    const res = await fetch("/api/studio/website", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refresh();
      toast(msg);
    } else {
      toast("Could not save change.", "error");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Manage Website</h1>
        <p className="text-xs text-muted">
          Edit portfolio work, services, verified client collaborations, and genuine reviews without touching source code. Private Studio client records never publish automatically.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border-warm">
        {[
          { k: "portfolio", l: `Portfolio (${data.portfolio.filter((p) => p.published).length} published)` },
          { k: "services", l: `Services (${data.services.length})` },
          { k: "clients", l: `Client Spotlights (${data.clientSpotlights.length})` },
          { k: "testimonials", l: `Reviews (${data.testimonials.filter((t) => t.published).length} live)` },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k as typeof tab)}
            className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
              tab === t.k ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {/* Portfolio */}
      {tab === "portfolio" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await save(
                {
                  entity: "portfolio",
                  title: pfTitle,
                  category: pfCategory,
                  mediaType: pfType,
                  aspect: pfType === "video_vertical" ? "9:16" : pfType === "video_landscape" ? "16:9" : "landscape",
                  coverImage: pfCover,
                  embedUrl: pfEmbed || undefined,
                  contribution: pfContrib,
                  published: pfPublished,
                },
                pfPublished ? "Published to portfolio!" : "Saved as draft."
              );
              setPfTitle("");
              setPfEmbed("");
            }}
            className="studio-card rounded-lg p-5 grid sm:grid-cols-3 gap-3 text-xs"
          >
            <input required value={pfTitle} onChange={(e) => setPfTitle(e.target.value)} placeholder="Project / reel title *" className="rounded border border-border-warm px-3 py-2" />
            <input value={pfCategory} onChange={(e) => setPfCategory(e.target.value)} placeholder="Category (e.g., Product, Weddings)" className="rounded border border-border-warm px-3 py-2" />
            <select value={pfType} onChange={(e) => setPfType(e.target.value)} className="rounded border border-border-warm px-3 py-2">
              <option value="photo">Photograph</option>
              <option value="video_vertical">Vertical Reel (9:16)</option>
              <option value="video_landscape">Landscape Film (16:9)</option>
            </select>
            <input value={pfCover} onChange={(e) => setPfCover(e.target.value)} placeholder="Poster / image URL" className="rounded border border-border-warm px-3 py-2" />
            <input value={pfEmbed} onChange={(e) => setPfEmbed(e.target.value)} placeholder="Video embed URL (optional)" className="rounded border border-border-warm px-3 py-2" />
            <input value={pfContrib} onChange={(e) => setPfContrib(e.target.value)} placeholder="AV Films contribution" className="rounded border border-border-warm px-3 py-2" />
            <label className="inline-flex items-center gap-2 text-graphite">
              <input type="checkbox" checked={pfPublished} onChange={(e) => setPfPublished(e.target.checked)} className="accent-accent" />
              Publish immediately
            </label>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1 rounded bg-ink text-paper px-4 py-2 font-medium hover:bg-accent">
                <Plus className="h-3.5 w-3.5" /> Add Portfolio Item
              </button>
            </div>
          </form>

          <div className="studio-card rounded-lg divide-y divide-border-warm">
            {data.portfolio.slice(0, 25).map((item) => (
              <div key={item.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={item.coverImage} alt={item.title} className="h-11 w-11 rounded object-cover bg-linen shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-ink truncate">{item.title}</p>
                    <p className="text-muted truncate">{item.category} · {item.contribution}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => save({ entity: "portfolio", id: item.id, featured: !item.featured }, item.featured ? "Removed from featured." : "Added to featured homepage work.")}
                    className={`p-1.5 rounded border ${item.featured ? "border-gold text-gold bg-gold/10" : "border-border-warm text-muted"}`}
                    aria-label="Toggle featured"
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => save({ entity: "portfolio", id: item.id, published: !item.published }, item.published ? "Unpublished (draft)." : "Published to live site!")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border ${item.published ? "border-success/30 text-success bg-success/5" : "border-border-warm text-muted"}`}
                  >
                    {item.published ? <><Eye className="h-3 w-3" /> Live</> : <><EyeOff className="h-3 w-3" /> Draft</>}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete "${item.title}"?`)) return;
                      await fetch(`/api/studio/website?entity=portfolio&id=${item.id}`, { method: "DELETE" });
                      await refresh();
                    }}
                    className="p-1 text-muted hover:text-danger"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Services */}
      {tab === "services" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await save({ entity: "service", title: srvTitle, group: srvGroup, summary: srvSummary, description: srvSummary, isOngoingManagement: srvOngoing }, "Service category added!");
              setSrvTitle("");
              setSrvSummary("");
            }}
            className="studio-card rounded-lg p-5 grid sm:grid-cols-4 gap-3 text-xs"
          >
            <input required value={srvTitle} onChange={(e) => setSrvTitle(e.target.value)} placeholder="New service name *" className="rounded border border-border-warm px-3 py-2" />
            <select value={srvGroup} onChange={(e) => setSrvGroup(e.target.value)} className="rounded border border-border-warm px-3 py-2">
              <option value="production">Video & Production</option>
              <option value="photography">Photography</option>
              <option value="commercial">Commercial</option>
              <option value="events_weddings">Weddings & Events</option>
              <option value="social_media">Social Media</option>
              <option value="editing_design">Editing & Design</option>
            </select>
            <input required value={srvSummary} onChange={(e) => setSrvSummary(e.target.value)} placeholder="Short plain-language summary *" className="rounded border border-border-warm px-3 py-2" />
            <button type="submit" className="rounded bg-ink text-paper px-4 py-2 font-medium hover:bg-accent">Add Service</button>
            <label className="sm:col-span-4 inline-flex items-center gap-2 text-graphite">
              <input type="checkbox" checked={srvOngoing} onChange={(e) => setSrvOngoing(e.target.checked)} className="accent-accent" />
              Mark as ongoing monthly management (clearly separated from one-time shoots)
            </label>
          </form>

          <div className="studio-card rounded-lg divide-y divide-border-warm">
            {data.services.map((s) => (
              <div key={s.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-ink">
                    {s.title} {s.isOngoingManagement && <span className="ml-1 text-[10px] text-accent bg-accent/10 px-1.5 py-0.5 rounded">Ongoing</span>}
                  </p>
                  <p className="text-muted">{s.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => save({ entity: "service", id: s.id, published: !s.published }, s.published ? "Hidden from website." : "Visible on website.")}
                  className={`px-2.5 py-1 rounded border shrink-0 ${s.published ? "border-success/30 text-success" : "border-border-warm text-muted"}`}
                >
                  {s.published ? "Visible" : "Hidden"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Client Spotlights */}
      {tab === "clients" && (
        <div className="space-y-3">
          <div className="rounded-md bg-linen/70 border border-border-warm px-4 py-3 text-xs text-graphite">
            <strong>Permission safety rule:</strong> Client spotlights (including Chitale, Lakshmi Narayan Chivda, and the Delhi science-institution project) cannot be published publicly until you verify exact project scope and display permission.
          </div>
          <div className="studio-card rounded-lg divide-y divide-border-warm">
            {data.clientSpotlights.map((c) => (
              <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-ink">{c.name}</p>
                  <p className="text-graphite">{c.projectTitle} — Contribution: {c.contribution}</p>
                  <p className="text-muted">{c.note}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => save({ entity: "spotlight", id: c.id, permissionVerified: !c.permissionVerified }, c.permissionVerified ? "Permission unchecked." : "Permission & scope verified!")}
                    className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 ${c.permissionVerified ? "border-success/30 text-success bg-success/5" : "border-border-warm text-graphite"}`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> {c.permissionVerified ? "Verified" : "Verify permission"}
                  </button>
                  <button
                    type="button"
                    disabled={!c.permissionVerified}
                    onClick={() => save({ entity: "spotlight", id: c.id, published: !c.published }, c.published ? "Unpublished." : "Published to homepage!")}
                    className="rounded bg-ink text-paper px-3 py-1.5 font-medium disabled:opacity-40"
                  >
                    {c.published ? "Unpublish" : "Publish"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Testimonials */}
      {tab === "testimonials" && (
        <div className="space-y-4">
          <div className="rounded-md bg-linen/70 border border-border-warm px-4 py-3 text-xs text-graphite">
            The public Testimonials section automatically stays hidden until at least one <strong>genuine, verified</strong> review is published here.
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await save({ entity: "testimonial", customerName: tName, businessName: tBiz, projectType: tType, review: tReview, verified: tVerified, published: tVerified }, tVerified ? "Genuine review published!" : "Saved as unverified draft.");
              setTName(""); setTBiz(""); setTType(""); setTReview(""); setTVerified(false);
            }}
            className="studio-card rounded-lg p-5 space-y-3 text-xs"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input required value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Customer name *" className="rounded border border-border-warm px-3 py-2" />
              <input value={tBiz} onChange={(e) => setTBiz(e.target.value)} placeholder="Business name (optional)" className="rounded border border-border-warm px-3 py-2" />
              <input required value={tType} onChange={(e) => setTType(e.target.value)} placeholder="Project type (e.g., Product shoot) *" className="rounded border border-border-warm px-3 py-2" />
            </div>
            <textarea required rows={2} value={tReview} onChange={(e) => setTReview(e.target.value)} placeholder="Exact genuine feedback from customer..." className="w-full rounded border border-border-warm px-3 py-2" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-graphite">
                <input type="checkbox" checked={tVerified} onChange={(e) => setTVerified(e.target.checked)} className="accent-accent" />
                I confirm this is a genuine customer review with permission to publish.
              </label>
              <button type="submit" className="rounded bg-ink text-paper px-4 py-2 font-medium hover:bg-accent">Save review</button>
            </div>
          </form>

          {data.testimonials.length > 0 && (
            <div className="studio-card rounded-lg divide-y divide-border-warm">
              {data.testimonials.map((t) => (
                <div key={t.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-ink">{t.customerName} <span className="text-muted">({t.projectType})</span></p>
                    <p className="text-graphite">&ldquo;{t.review}&rdquo;</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="h-3.5 w-3.5" /> {t.published ? "Live" : "Draft"}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/studio/website?entity=testimonial&id=${t.id}`, { method: "DELETE" });
                        await refresh();
                      }}
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
