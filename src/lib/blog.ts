export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    const val = (raw || "").trim().replace(/\/+$/, "");
    if (!val) continue;
    if (/^https?:\/\/(your-site\.)?vercel\.app$/i.test(val)) continue;
    if (val.startsWith("http://") || val.startsWith("https://")) {
      return val;
    }
  }

  return "https://reddox.app";
}

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: { label?: string; text: string }[] }
  | { type: "ol"; items: { label?: string; text: string }[] };

export interface BlogArticle {
  slug: string;
  title: string;
  metaDescription: string;
  category: string;
  readingTime: string;
  publishedAt: string;
  publishedLabel: string;
  author: string;
  keywords: string[];
  blocks: BlogBlock[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: "church-attendance-software-nigeria",
    title:
      "How Growing Nigerian Churches Track Sunday Attendance Without Paper Registers or Double-Counting",
    metaDescription:
      "Discover how growing Nigerian churches replace manual paper registers with multi-zone live headcount tracking, QR check-in, and instant demographic reports.",
    category: "Attendance & Operations",
    readingTime: "4 min read",
    publishedAt: "2026-12-28T09:00:00+01:00",
    publishedLabel: "December 28, 2026",
    author: "REDDOX Editorial Team",
    keywords: [
      "church attendance software Nigeria",
      "live headcount counter church",
      "QR church check-in Nigeria",
      "RCCG attendance report software",
      "REDDOX church management",
    ],
    blocks: [
      {
        type: "p",
        text: "Every Sunday morning across Lagos, Abeokuta, Abuja, and Port Harcourt, the same scene plays out in growing congregations: services are expanding, multiple entrances and overflow halls are filling up, and the Head Usher is scrambling with scraps of paper to tally attendance before the pastor asks for the final figures.",
      },
      {
        type: "p",
        text: "When a church relies solely on manual paper registers and mental headcounts, three costly problems happen every single week:",
      },
      {
        type: "h2",
        text: "1. Double-Counting Across Entrances and Overflow Halls",
      },
      {
        type: "p",
        text: "In churches with a main sanctuary, gallery, children's church, and overflow tent, ushers counting independently often overlap—or miss entire sections when people move between doors during praise and worship. By the time figures reach the church office, nobody is 100% sure whether attendance was 420 or 495.",
      },
      {
        type: "h2",
        text: "2. Delayed Weekly and Denominational Reports",
      },
      {
        type: "p",
        text: "For parishes in denominations like RCCG, Living Faith (Winners Chapel), MFM, and Baptist conventions, leadership needs accurate demographic breakdowns—Adult Males, Adult Females, Male Children, and Female Children—submitted promptly for Area, Zonal, and Provincial reporting. Reconciling paper sheets manually wastes hours every week.",
      },
      {
        type: "h2",
        text: "3. Zero Visibility Into Quietly Drifting Members",
      },
      {
        type: "p",
        text: "A raw headcount tells you how many people came to church, but not who stopped coming. Without digital check-in history, a regular member can miss four Sundays in a row before any pastor or cell leader notices.",
      },
      {
        type: "h2",
        text: "How Modern Nigerian Churches Solve This with REDDOX",
      },
      {
        type: "p",
        text: "REDDOX replaces scattered paper sheets with a unified, phone-first attendance system built specifically for Nigerian congregations:",
      },
      {
        type: "ul",
        items: [
          {
            label: "Multi-Zone Live Headcount Counter",
            text: "Ushers assigned to the Main Sanctuary, Balcony, Overflow, and Children's Church tap live counters on their phones. Totals sync in real time with zero double-counting.",
          },
          {
            label: "Instant Demographic Breakdown",
            text: "Automatically separates Adult Males, Adult Females, Male Children, and Female Children for instant weekly executive briefs.",
          },
          {
            label: "Contactless QR Check-In",
            text: "Members scan a single QR code at the entrance to mark themselves present in under 5 seconds—no app download required.",
          },
        ],
      },
    ],
  },
  {
    slug: "first-timer-follow-up-system-nigeria",
    title:
      "Why Nigerian Churches Lose 60% of First-Time Visitors (And How a 5-Day WhatsApp Follow-Up System Fixes It)",
    metaDescription:
      "Learn why paper visitor cards fail in Nigerian churches and how an automated 5-day WhatsApp follow-up workflow helps retain more first-time Sunday guests.",
    category: "Visitor Retention",
    readingTime: "4 min read",
    publishedAt: "2026-12-28T09:00:00+01:00",
    publishedLabel: "December 28, 2026",
    author: "REDDOX Editorial Team",
    keywords: [
      "church first-timer follow-up Nigeria",
      "WhatsApp church follow-up system",
      "church visitor retention Nigeria",
      "first-time guest management church",
      "REDDOX church software",
    ],
    blocks: [
      {
        type: "p",
        text: "Most Nigerian churches invest heavily in evangelism, publicity, and welcoming Sunday services—yet fewer than 3 out of 10 first-time visitors ever return for a second Sunday.",
      },
      {
        type: "p",
        text: "The reason is rarely the sermon or the choir. It is a broken follow-up workflow.",
      },
      {
        type: "h2",
        text: "Where Paper Visitor Slips Fail",
      },
      {
        type: "h3",
        text: "1. Unreadable Handwriting & Wrong Digits",
      },
      {
        type: "p",
        text: "Visitors rushing out after service scribble their phone numbers on small paper cards. Half the time, a 0803 looks like 0808, or a digit is missing altogether.",
      },
      {
        type: "h3",
        text: "2. Follow-Up Happens Too Late",
      },
      {
        type: "p",
        text: "Paper slips sit in the protocol office until Wednesday or Thursday. By the time someone finally calls, the warmth of Sunday morning has faded.",
      },
      {
        type: "h3",
        text: "3. No Accountability for the Follow-Up Team",
      },
      {
        type: "p",
        text: "Once slips are shared among welfare workers, the pastor has no way to see who was actually contacted, who requested prayers, or who plans to return next Sunday.",
      },
      {
        type: "h2",
        text: "The 5-Day WhatsApp Follow-Up Formula",
      },
      {
        type: "p",
        text: "In Nigeria, WhatsApp has a near-100% open rate compared to SMS or email. Churches that retain the highest percentage of first-timers follow a structured 5-day rhythm:",
      },
      {
        type: "ul",
        items: [
          {
            label: "Sunday Afternoon (Within 4 Hours)",
            text: "A warm, personalized WhatsApp welcome message while the service is still fresh in their mind.",
          },
          {
            label: "Tuesday / Wednesday",
            text: "A mid-week check-in and prayer message from the follow-up coordinator.",
          },
          {
            label: "Saturday Morning",
            text: "A friendly reminder of Sunday service times and directions.",
          },
        ],
      },
      {
        type: "h2",
        text: "Automating Visitor Retention with REDDOX",
      },
      {
        type: "p",
        text: "With REDDOX, first-time visitors scan a QR code (or have an usher enter their details directly on a phone) so phone numbers are captured cleanly with valid Nigerian +234 formatting. The follow-up team gets an instant dashboard showing every new guest, their 5-day follow-up status, and 1-click WhatsApp outreach—ensuring no soul slips through the cracks.",
      },
    ],
  },
];

export function getBlogArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}
