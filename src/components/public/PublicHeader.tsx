"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

interface Props {
  businessName: string;
  logoUrl: string;
  location: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/work", label: "Our Work" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/enquire", label: "Contact" },
];

export function PublicHeader({ businessName, logoUrl, location }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/85 backdrop-blur-md border-b border-ink/[0.08] shadow-[0_2px_18px_rgba(31,27,22,0.05)]">
      <div className="h-14 md:h-16 max-w-[1320px] w-full mx-auto px-4 sm:px-8 lg:px-14 flex items-center justify-between gap-3">
        <Link
          href="/"
          prefetch={true}
          className="inline-flex items-center gap-2.5 min-h-[42px] rounded-lg shrink-0"
          onClick={() => setOpen(false)}
        >
          <span className="h-10 w-10 bg-white rounded-lg border border-ink/[0.08] overflow-hidden flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(31,27,22,0.08)]">
            <img src={logoUrl} alt={`${businessName} mark`} className="h-full w-full object-contain scale-105" />
          </span>
          <span className="font-medium text-base text-ink tracking-tight">{businessName}</span>
          <span aria-hidden="true" className="hidden sm:inline-block w-px h-3.5 bg-ink/15" />
          <span className="hidden sm:inline text-xs text-muted">{location}</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-linen/80 border border-ink/[0.06] shadow-[inset_0_1px_2px_rgba(31,27,22,0.03)]"
        >
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={`min-h-[34px] px-3.5 rounded-lg text-sm font-medium inline-flex items-center transition-all duration-150 ${
                  active
                    ? "bg-surface text-ink shadow-[0_1px_3px_rgba(31,27,22,0.08)]"
                    : "text-graphite hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center">
          <Link
            href="/enquire"
            prefetch={true}
            className="min-h-[38px] px-4 rounded-[10px] bg-ink text-surface text-xs font-medium inline-flex items-center shadow-[0_2px_10px_rgba(31,27,22,0.15)] hover:bg-accent hover:shadow-[0_6px_18px_rgba(184,74,39,0.28)] transition-all duration-150 active:scale-[0.97]"
          >
            Book a Shoot
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-ink/[0.08] bg-surface text-ink shadow-xs"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-ink/[0.08] bg-surface px-4 py-4 space-y-1 studio-popover shadow-lg">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => setOpen(false)}
                className={`block rounded-[10px] px-3 py-2.5 text-sm ${
                  active ? "bg-linen text-accent font-medium" : "text-ink hover:bg-paper"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-3 mt-2 border-t border-ink/[0.08]">
            <Link
              href="/enquire"
              prefetch={true}
              onClick={() => setOpen(false)}
              className="w-full block text-center px-4 py-2.5 text-sm font-medium bg-ink text-surface rounded-[10px] shadow-[0_2px_10px_rgba(31,27,22,0.14)]"
            >
              Book a Shoot
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
