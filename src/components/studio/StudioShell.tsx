"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bell,
  Briefcase,
  Calendar,
  ExternalLink,
  Globe,
  Home,
  IndianRupee,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { useStudio, type QuickActionKind } from "./StudioContext";
import { QuickCreateModal } from "./QuickCreateModal";
import { formatDateIN, formatINR } from "@/lib/domain/calculations";

const MAIN_NAV = [
  { href: "/studio", label: "Home", icon: Home, exact: true },
  { href: "/studio/work", label: "Work", icon: Briefcase },
  { href: "/studio/clients", label: "Clients", icon: Users },
  { href: "/studio/money", label: "Money", icon: IndianRupee },
  { href: "/studio/reminders", label: "Reminders", icon: Bell },
];

const SECONDARY_NAV = [
  { href: "/studio/website", label: "Manage Website", icon: Globe },
  { href: "/studio/settings", label: "Settings", icon: Settings },
];

export function StudioShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, loading, error, online, openQuickAction } = useStudio();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [newMenu, setNewMenu] = useState(false);

  const unreadCount = useMemo(
    () => (data?.notifications || []).filter((n) => n.status === "unread" || n.status === "prepared").length,
    [data]
  );

  const searchResults = useMemo(() => {
    if (!data || !searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const results: { label: string; sub: string; href: string; type: string }[] = [];

    for (const c of data.clients) {
      if (c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.businessName || "").toLowerCase().includes(q)) {
        results.push({ label: c.name, sub: c.businessName || c.phone, href: `/studio/clients?id=${c.id}`, type: "Client" });
      }
    }
    for (const p of data.projects) {
      if (p.name.toLowerCase().includes(q) || p.serviceName.toLowerCase().includes(q)) {
        results.push({ label: p.name, sub: `${p.serviceName} · ${formatINR(p.baseAgreedAmountPaise)}`, href: `/studio/work/${p.id}`, type: "Project" });
      }
    }
    for (const b of data.bookings) {
      if (b.projectName.toLowerCase().includes(q) || b.sessions.some((s) => s.date.includes(q))) {
        results.push({ label: b.projectName, sub: b.sessions[0] ? formatDateIN(b.sessions[0].date) : "No date", href: `/studio/work?tab=bookings`, type: "Booking" });
      }
    }
    for (const d of data.documents) {
      if (d.number.toLowerCase().includes(q)) {
        results.push({ label: d.number, sub: `${d.kind.toUpperCase()} · ${formatINR(d.totalPaise)}`, href: `/studio/money?tab=docs`, type: "Document" });
      }
    }
    for (const e of data.enquiries) {
      if (e.customerName.toLowerCase().includes(q) || e.phone.includes(q) || e.serviceName.toLowerCase().includes(q)) {
        results.push({ label: e.customerName, sub: `${e.serviceName} · ${e.status}`, href: `/studio/work?tab=enquiries`, type: "Enquiry" });
      }
    }
    return results.slice(0, 12);
  }, [data, searchQuery]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/studio/login");
  }

  function triggerQuick(kind: QuickActionKind) {
    setNewMenu(false);
    openQuickAction(kind);
  }

  return (
    <div className="min-h-screen bg-[#F5F6F7] text-[#202124] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-[#E3E5E7] bg-white sticky top-0 h-screen no-print">
        <div className="px-4 py-3.5 border-b border-[#E3E5E7] flex items-center gap-2.5">
          <img
            src={data?.settings.logoUrl || "/images/logo.png"}
            alt="AV Films Studio"
            className="h-9 w-9 rounded-lg object-contain bg-white border border-[#E3E5E7]"
          />
          <div className="leading-tight min-w-0">
            <p className="text-sm font-semibold text-[#202124] truncate">AV Films Studio</p>
            <p className="text-[11px] text-[#686C73] truncate">Pimpri, Pune</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {MAIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={`flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                  active
                    ? "bg-[#F5F6F7] text-[#202124] font-medium border border-[#E3E5E7]"
                    : "text-[#686C73] hover:bg-[#F5F6F7]/70 hover:text-[#202124]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? "text-accent" : "text-muted"}`} />
                  {item.label}
                </span>
                {item.href === "/studio/reminders" && unreadCount > 0 && (
                  <span className="rounded-full bg-accent text-white text-[10px] font-medium px-1.5 py-0.5 min-w-[18px] text-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-border-warm space-y-1">
            <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted">
              More
            </p>
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${
                    active
                      ? "bg-white text-ink font-medium shadow-xs border border-border-warm"
                      : "text-graphite hover:bg-white/60 hover:text-ink"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-accent" : "text-muted"}`} />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-graphite hover:bg-white/60 hover:text-ink"
            >
              <ExternalLink className="h-4 w-4 text-muted" />
              View Public Site
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-border-warm space-y-2">
          {data?.integrationStatus.dataMode === "local" && (
            <p className="px-2 py-1 rounded bg-linen text-[10px] text-graphite text-center">
              Local Studio Mode · {data.demoSeeded ? "Demo Data Active" : "Clean Data"}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-xs text-graphite hover:bg-white/70 hover:text-danger transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border-warm bg-white/95 backdrop-blur-sm px-4 py-2.5 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md border border-border-warm text-ink"
              aria-label="Open studio navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-border-warm bg-[#F7F5F1] px-3 py-1.5 text-xs text-muted hover:text-ink hover:border-ink/25 transition-colors w-44 sm:w-64 text-left"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search client, phone, shoot...</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!online && (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 text-danger px-2.5 py-1 text-[11px] font-medium">
                <WifiOff className="h-3 w-3" /> Offline — changes won&apos;t save
              </span>
            )}

            <Link
              href="/studio/reminders"
              className="relative h-9 w-9 inline-flex items-center justify-center rounded-md border border-border-warm text-graphite hover:text-ink hover:bg-[#F7F5F1]"
              aria-label="Notifications & Reminders"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 rounded-full bg-accent text-white text-[10px] font-medium px-1.5 leading-4 min-w-[16px] text-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNewMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-paper hover:bg-accent transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New</span>
              </button>
              {newMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNewMenu(false)} />
                  <div className="studio-popover absolute right-0 mt-1.5 z-20 w-48 rounded-lg border border-[#E3E5E7] bg-white shadow-lg py-1 text-sm">
                    {[
                      { k: "event", l: "Add Event" },
                      { k: "booking", l: "New Booking" },
                      { k: "enquiry", l: "New Enquiry" },
                      { k: "payment", l: "Record Payment" },
                      { k: "reminder", l: "Add Reminder" },
                      { k: "client", l: "Add Client" },
                      { k: "expense", l: "Add Expense" },
                    ].map((opt) => (
                      <button
                        key={opt.k}
                        type="button"
                        onClick={() => triggerQuick(opt.k as QuickActionKind)}
                        className="w-full text-left px-3.5 py-2 text-xs text-ink hover:bg-[#F7F5F1] transition-colors"
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Demo data banner */}
        {data?.demoSeeded && data.settings.showDemoBanner && (
          <div className="bg-linen/80 border-b border-border-warm px-4 py-1.5 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-graphite no-print">
            <span>
              Sample demo records are loaded so you can explore every workflow right away. Clear them anytime before live use.
            </span>
            <Link href="/studio/settings" className="text-accent font-medium hover:underline">
              Manage demo data →
            </Link>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="py-20 text-center text-sm text-muted">Loading AV Films Studio...</div>
          ) : error ? (
            <div className="studio-card rounded-lg p-8 text-center space-y-2">
              <p className="text-sm font-medium text-danger">{error}</p>
              <button type="button" onClick={() => window.location.reload()} className="text-xs text-accent hover:underline">
                Retry
              </button>
            </div>
          ) : (
            children
          )}
        </main>

        {/* Mobile bottom nav: Home, Work, Quick Add, Money, More */}
        <nav
          aria-label="Mobile studio navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E3E5E7] bg-white flex items-center justify-around px-1 py-1.5 no-print"
        >
          <Link
            href="/studio"
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] rounded ${
              pathname === "/studio" ? "text-accent font-medium" : "text-[#686C73]"
            }`}
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          <Link
            href="/studio/work"
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] rounded ${
              pathname.startsWith("/studio/work") ? "text-accent font-medium" : "text-[#686C73]"
            }`}
          >
            <Briefcase className="h-4 w-4" />
            Work
          </Link>
          <button
            type="button"
            onClick={() => openQuickAction("event")}
            aria-label="Quick Add"
            className="flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium text-accent"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
              <Plus className="h-3.5 w-3.5" />
            </span>
            Quick Add
          </button>
          <Link
            href="/studio/money"
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] rounded ${
              pathname.startsWith("/studio/money") ? "text-accent font-medium" : "text-[#686C73]"
            }`}
          >
            <IndianRupee className="h-4 w-4" />
            Money
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenu(true)}
            className="relative flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] text-[#686C73]"
          >
            <Menu className="h-4 w-4" />
            More
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-1.5 h-2 w-2 rounded-full bg-accent" />
            )}
          </button>
        </nav>
      </div>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="animate-backdrop fixed inset-0 bg-ink-deep/40" onClick={() => setMobileMenu(false)} />
          <div className="studio-sheet relative w-64 bg-studio-nav h-full flex flex-col p-4 space-y-2 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border-warm">
              <span className="font-semibold text-sm text-ink">AV Films Studio</span>
              <button type="button" onClick={() => setMobileMenu(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            {[...MAIN_NAV, ...SECONDARY_NAV].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenu(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-white"
                >
                  <Icon className="h-4 w-4 text-accent" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-graphite hover:bg-white"
            >
              <ExternalLink className="h-4 w-4" />
              View Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-auto flex items-center gap-2 rounded-md px-3 py-2 text-sm text-danger hover:bg-white"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="animate-backdrop fixed inset-0 z-50 bg-ink-deep/40 flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="studio-modal w-full max-w-lg rounded-xl bg-white border border-border-warm shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border-warm">
              <Search className="h-4 w-4 text-muted" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search client name, phone, project, date, invoice #..."
                className="flex-1 text-sm focus:outline-none text-ink"
              />
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <X className="h-4 w-4 text-muted" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-border-warm">
              {!searchQuery.trim() ? (
                <p className="p-4 text-xs text-muted">Start typing to jump to any client, shoot, project, enquiry, or invoice.</p>
              ) : searchResults.length === 0 ? (
                <p className="p-4 text-xs text-muted">No matching records found.</p>
              ) : (
                searchResults.map((res, i) => (
                  <Link
                    key={`${res.type}-${i}`}
                    href={res.href}
                    onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F7F5F1]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{res.label}</p>
                      <p className="text-xs text-muted truncate">{res.sub}</p>
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-wider bg-linen text-graphite px-2 py-0.5 rounded shrink-0">
                      {res.type}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <QuickCreateModal />
    </div>
  );
}
