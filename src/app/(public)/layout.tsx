import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicHeader } from "@/components/public/PublicHeader";
import { getPublicSitePayload } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { site } = getPublicSitePayload();

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <PublicHeader
        businessName={site.businessName}
        logoUrl={site.logoUrl}
        location={site.location}
        primaryWhatsapp={site.primaryWhatsapp}
      />
      <main className="flex-1">{children}</main>
      <PublicFooter site={site} />
    </div>
  );
}
