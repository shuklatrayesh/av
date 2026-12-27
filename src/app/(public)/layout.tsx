import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PageTransition } from "@/components/public/PageTransition";
import { getPublicSitePayload } from "@/lib/server/db";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { site } = getPublicSitePayload();

  return (
    <div className="relative min-h-screen flex flex-col bg-paper text-ink">
      {/* Ambient warm studio backdrop & subtle architectural grid matching AV Films aesthetic */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none">
        <div
          className="absolute inset-0 studio-drift"
          style={{
            background:
              "radial-gradient(circle at 78% 24%, rgba(230, 142, 54, 0.18) 0%, rgba(235, 178, 102, 0.08) 42%, transparent 68%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(31, 27, 22, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(31, 27, 22, 0.035) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse 88% 82% at 50% 42%, #000 35%, transparent 96%)",
            WebkitMaskImage: "radial-gradient(ellipse 88% 82% at 50% 42%, #000 35%, transparent 96%)",
          }}
        />
      </div>

      <PublicHeader
        businessName={site.businessName}
        logoUrl={site.logoUrl}
        location={site.location}
      />
      <main className="relative z-10 flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <div className="relative z-10">
        <PublicFooter site={site} />
      </div>
    </div>
  );
}
