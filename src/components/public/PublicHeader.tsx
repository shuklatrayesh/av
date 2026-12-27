"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/domain/calculations";

interface Props {
  businessName: string;
  logoUrl: string;
  location: string;
  primaryWhatsapp: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/work", label: "Our Work" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/enquire", label: "Contact" },
];

export function PublicHeader({ businessName, logoUrl, location, primaryWhatsapp }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border-warm/90 bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 shrink-0" onClick={() => setOpen(false)}>
          <img
            src={logoUrl}
            alt={businessName}
            className="h-9 w-9 rounded object-contain bg-surface border border-border-warm p-0.5"
          />
          <div className="leading-tight">
            <span className="block font-display text-xl font-semibold tracking-tight text-ink">
              {businessName}
            </span>
            <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              {location}
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm transition-colors ${
                  active ? "text-accent font-medium" : "text-graphite hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <a
            href={buildWhatsAppUrl(primaryWhatsapp, "Hello AV Films, I'd like to discuss a project.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-graphite hover:text-ink border border-border-warm rounded-md bg-surface transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5 text-success" />
            WhatsApp
          </a>
          <Link
            href="/enquire"
            className="inline-flex items-center px-4 py-2 text-xs font-medium bg-ink text-paper rounded-md hover:bg-accent transition-colors"
          >
            Start a Project
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-md border border-border-warm bg-surface text-ink"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-border-warm bg-surface px-4 py-4 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block rounded-md px-3 py-2.5 text-sm ${
                  active ? "bg-linen text-accent font-medium" : "text-ink hover:bg-paper"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-3 mt-2 border-t border-border-warm flex flex-col gap-2">
            <Link
              href="/enquire"
              onClick={() => setOpen(false)}
              className="w-full text-center px-4 py-2.5 text-sm font-medium bg-ink text-paper rounded-md"
            >
              Start a Project / Enquire
            </Link>
            <a
              href={buildWhatsAppUrl(primaryWhatsapp, "Hello AV Films, I'd like to discuss a project.")}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-border-warm rounded-md bg-paper text-ink"
            >
              <MessageCircle className="h-4 w-4 text-success" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
