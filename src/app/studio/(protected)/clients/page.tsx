"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MessageCircle, Phone, Plus, Search } from "lucide-react";
import {
  buildWhatsAppUrl,
  calculateProjectFinancials,
  formatINR,
} from "@/lib/domain/calculations";
import { useStudio } from "@/components/studio/StudioContext";

export default function ClientsPage() {
  const { data, openQuickAction } = useStudio();
  const [query, setQuery] = useState("");

  const clientsWithStats = useMemo(() => {
    if (!data) return [];
    const q = query.toLowerCase().trim();
    return data.clients
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          (c.businessName || "").toLowerCase().includes(q) ||
          c.phone.includes(q)
      )
      .map((client) => {
        const projects = data.projects.filter((p) => p.clientId === client.id && p.status !== "cancelled");
        let totalValuePaise = 0;
        let totalReceivedPaise = 0;
        let balancePaise = 0;
        for (const p of projects) {
          const fin = calculateProjectFinancials({
            project: p,
            deliverableLines: data.deliverableLines,
            adjustments: data.deliverableAdjustments,
            payments: data.payments,
            expenses: data.expenses,
          });
          totalValuePaise += fin.updatedTotalPaise;
          totalReceivedPaise += fin.amountReceivedPaise;
          balancePaise += fin.balanceDuePaise;
        }
        return { client, projects, totalValuePaise, totalReceivedPaise, balancePaise };
      });
  }, [data, query]);

  if (!data) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Clients</h1>
          <p className="text-xs text-muted">Permanent client history with automatic phone matching to prevent duplicates.</p>
        </div>
        <button
          type="button"
          onClick={() => openQuickAction("client")}
          className="inline-flex items-center gap-1.5 rounded-md bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-accent self-start"
        >
          <Plus className="h-3.5 w-3.5" /> Add client
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, business, or phone..."
          className="w-full rounded-md border border-border-warm bg-white pl-9 pr-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {clientsWithStats.length === 0 ? (
          <div className="studio-card rounded-lg p-10 text-center text-sm text-muted md:col-span-2">
            No matching clients found.
          </div>
        ) : (
          clientsWithStats.map(({ client, projects, totalValuePaise, totalReceivedPaise, balancePaise }) => (
            <div key={client.id} className="studio-card rounded-lg p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">{client.name}</h2>
                  {client.businessName && <p className="text-xs text-accent font-medium">{client.businessName}</p>}
                  <p className="text-xs text-muted mt-0.5">{client.phone}{client.address ? ` · ${client.address}` : ""}</p>
                </div>
                <div className="flex gap-1.5">
                  <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="h-8 w-8 inline-flex items-center justify-center rounded border border-border-warm hover:bg-linen" aria-label={`Call ${client.name}`}>
                    <Phone className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={buildWhatsAppUrl(client.whatsapp || client.phone, `Hello ${client.name}, checking in from AV Films!`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 w-8 inline-flex items-center justify-center rounded border border-border-warm text-success hover:bg-success/5"
                    aria-label={`WhatsApp ${client.name}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-md bg-[#FAF8F4] border border-border-warm p-2.5 text-center text-xs">
                <div>
                  <p className="text-[10px] text-muted">Projects</p>
                  <p className="font-semibold text-ink">{projects.length}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Paid</p>
                  <p className="font-semibold text-success">{formatINR(totalReceivedPaise)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted">Balance</p>
                  <p className={`font-semibold ${balancePaise > 0 ? "text-warn" : "text-ink"}`}>
                    {formatINR(balancePaise)}
                  </p>
                </div>
              </div>

              {projects.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {projects.slice(0, 3).map((p) => (
                    <Link key={p.id} href={`/studio/work/${p.id}`} className="text-[11px] rounded bg-linen px-2 py-1 text-graphite hover:text-accent">
                      {p.name}
                    </Link>
                  ))}
                </div>
              )}

              {client.privateNotes && (
                <p className="text-[11px] text-muted border-t border-border-warm pt-2">
                  Note: {client.privateNotes}
                </p>
              )}
              <p className="text-[10px] text-muted">Total lifetime value: {formatINR(totalValuePaise)}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
