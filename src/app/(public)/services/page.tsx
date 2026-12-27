import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/public/Reveal";
import { getPublicSitePayload } from "@/lib/server/db";

const SERVICE_GROUPS = [
  {
    key: "commercial",
    title: "Business Promotions & Advertisements",
    description:
      "Promotional videos for shops, restaurants, showrooms, hotels, real estate, and businesses — built to explain clearly and attract customers.",
    workCategory: "business",
    enquireService: "Business Promotional Videos",
    coverImage: "https://lh3.googleusercontent.com/d/1FDxLkPQQYTe39ZOxs0CRSlIQz5hvfJVc=w800",
    matchGroups: ["commercial"],
    matchPortfolioCats: ["Business Promotions", "Advertisements", "Hospitality & Architecture"],
  },
  {
    key: "products",
    title: "Product Photography & Videos",
    description:
      "Clean product photos, unboxing clips, food visuals, and short product videos for websites, Amazon/Flipkart, menus, and catalogues.",
    workCategory: "products",
    enquireService: "Product Photography",
    coverImage: "/gallery/frame-4.webp",
    matchGroups: ["photography"],
    matchPortfolioCats: ["Product", "Food & Restaurant"],
  },
  {
    key: "reels",
    title: "Reels & Social Media Content",
    description:
      "Vertical Instagram Reels, YouTube Shorts, and cinematic storytelling videos filmed and edited for mobile audiences.",
    workCategory: "reels",
    enquireService: "Instagram Reels",
    coverImage: "https://lh3.googleusercontent.com/d/12YD-HqotPmT_Eb4EtbuYobfrsivPVxJt=w800",
    matchGroups: ["production"],
    matchPortfolioCats: ["Cinematic Reels"],
  },
  {
    key: "events",
    title: "Weddings & Events",
    description:
      "Wedding photography, highlight films, pre-wedding shoots, shop openings, and celebration coverage captured naturally.",
    workCategory: "events",
    enquireService: "Wedding Photography",
    coverImage: "https://lh3.googleusercontent.com/d/1rtf0KbZZz4WSAEvabY9M8Y99HVExN21Y=w800",
    matchGroups: ["events_weddings"],
    matchPortfolioCats: ["Weddings & Events"],
  },
  {
    key: "editing",
    title: "Editing & Post-Production",
    description:
      "Already shot your footage? We handle video editing, colour grading, sound design, and digital creatives.",
    workCategory: "business",
    enquireService: "Video Editing & Post-Production",
    coverImage: "/gallery/frame-32.webp",
    matchGroups: ["editing_design"],
    matchPortfolioCats: ["Editing & Post-Production"],
  },
  {
    key: "management",
    title: "Social Media Management",
    description:
      "Ongoing monthly planning, captions, scheduling, and consistent handling for businesses that want a steady online presence.",
    workCategory: "reels",
    enquireService: "Social Media Management",
    coverImage: "https://lh3.googleusercontent.com/d/16534JXEgQ2q1R98rPEnxF4M2YlBJAoko=w800",
    matchGroups: ["social_media"],
    matchPortfolioCats: ["Food & Restaurant", "Cinematic Reels"],
  },
];

export default function ServicesPage() {
  const { services, portfolio } = getPublicSitePayload();

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-10 sm:py-16 lg:py-20 space-y-12">
      <div className="max-w-2xl space-y-2.5">
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink">
          Services made simple
        </h1>
        <p className="text-sm sm:text-base text-graphite leading-relaxed">
          Not sure what to ask for? Choose a category below, browse real examples, or send us a quick message and we&apos;ll help plan the right shoot.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {SERVICE_GROUPS.map((group, idx) => {
          const included = services.filter((s) => group.matchGroups.includes(s.group));
          const examples = portfolio
            .filter((p) => group.matchPortfolioCats.includes(p.category))
            .slice(0, 2);

          return (
            <Reveal key={group.key} delayMs={idx * 60}>
            <article
              className="surface-card card-lift rounded-xl overflow-hidden flex flex-col h-full"
            >
              <div className="aspect-[16/9] bg-linen overflow-hidden">
                <img
                  src={group.coverImage}
                  alt={group.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col space-y-4">
                <div className="space-y-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                    {group.title}
                  </h2>
                  <p className="text-sm text-graphite leading-relaxed">{group.description}</p>
                </div>

                {/* Included detailed services kept accessible without overwhelming 25 separate cards */}
                {included.length > 0 && (
                  <details className="text-xs text-graphite">
                    <summary className="cursor-pointer font-medium text-ink hover:text-accent">
                      What&apos;s included ({included.length} options)
                    </summary>
                    <ul className="mt-2 space-y-1 pl-3 border-l border-ink/[0.1] text-muted">
                      {included.map((s) => (
                        <li key={s.id}>{s.title}</li>
                      ))}
                    </ul>
                  </details>
                )}

                {/* Direct clickable work examples with reference carry-over */}
                {examples.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-medium text-muted">Related examples</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {examples.map((ex) => (
                        <Link
                          key={ex.id}
                          href={`/work?item=${ex.id}`}
                          className="group flex items-center gap-2 rounded-lg border border-ink/[0.08] bg-paper p-2 hover:border-accent transition-colors"
                        >
                          <img
                            src={ex.coverImage}
                            alt={ex.title}
                            className="h-10 w-10 rounded object-cover shrink-0 bg-linen"
                          />
                          <span className="text-xs font-medium text-ink truncate group-hover:text-accent">
                            {ex.title}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-4 border-t border-ink/[0.08] flex items-center justify-between gap-3 text-sm">
                  <Link
                    href={`/work?cat=${group.workCategory}`}
                    className="font-medium text-graphite hover:text-ink transition-colors"
                  >
                    View Work
                  </Link>
                  <Link
                    href={`/enquire?service=${encodeURIComponent(group.enquireService)}`}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-accent transition-colors"
                  >
                    Enquire <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
