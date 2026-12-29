export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];

  for (const raw of candidates) {
    const val = (raw || "").trim().replace(/\/+$/, "");
    if (!val) continue;
    if (/localhost|127\.0\.0\.1/i.test(val)) continue;
    if (/\.vercel\.app$/i.test(val)) continue;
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
  ctaTitle: string;
  ctaDescription: string;
  ctaLabel: string;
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
    ctaTitle: "Track Sunday attendance with zero double-counting",
    ctaDescription:
      "Launch a free REDDOX workspace for your ushers and pastors with multi-zone live headcounts, contactless QR check-in, and instant weekly demographic summaries.",
    ctaLabel: "Create Your Free Church Workspace on REDDOX",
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
    ctaTitle: "Never let a first-time guest slip away again",
    ctaDescription:
      "Capture clean +234 guest numbers at the door and empower your follow-up team with a structured 5-day WhatsApp outreach workflow inside REDDOX.",
    ctaLabel: "Create Your Free Church Workspace on REDDOX",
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
  {
    slug: "church-tithes-offerings-bank-transfer-tracking-nigeria",
    title:
      "How Nigerian Churches Track Tithes, Offerings, and Bank Transfers Without Excel Errors",
    metaDescription:
      "Stop reconciling Sunday cash offerings and bank transfer alerts across scattered notebooks and spreadsheets. Learn a simple system for transparent church treasury management in Nigeria.",
    category: "Treasury & Giving",
    readingTime: "4 min read",
    publishedAt: "2026-12-29T09:00:00+01:00",
    publishedLabel: "December 29, 2026",
    author: "REDDOX Editorial Team",
    keywords: [
      "church treasury management Nigeria",
      "track church tithes and offerings",
      "church bank transfer tracking Nigeria",
      "church finance ledger software",
      "REDDOX church management",
    ],
    ctaTitle: "Bring Peace of Mind to Your Church Treasury",
    ctaDescription:
      "REDDOX gives Nigerian pastors and church treasurers a dedicated Giving & Treasury Ledger with bank transfer slip attachments, expense tracking, automatic monthly summaries, and one-click CSV/PDF exports—completely free with role-based access control.",
    ctaLabel: "Create Your Free Church Workspace on REDDOX",
    blocks: [
      {
        type: "p",
        text: "Every Sunday across churches in Lagos, Abuja, Port Harcourt, and Ibadan, the finance and treasury team faces the same post-service headache: counting cash envelopes, matching POS receipts, scrolling through bank alert screenshots on WhatsApp, and trying to make everything balance in a notebook or Excel sheet before Tuesday.",
      },
      {
        type: "p",
        text: "When giving records live in three different places, small mistakes become inevitable—and in church administration, financial clarity is non-negotiable.",
      },
      {
        type: "h2",
        text: "Why Manual Church Treasury Tracking Breaks Down",
      },
      {
        type: "p",
        text: "Most growing parishes start with a simple hardcover ledger or a shared spreadsheet. That works when a congregation has 40 members, but cracks quickly appear as the church grows:",
      },
      {
        type: "ul",
        items: [
          {
            label: "Unmatched Bank Transfers",
            text: "Members transfer tithes, seed offerings, or building fund pledges during the week or mid-service, leaving treasurers guessing who sent what when narration fields are blank.",
          },
          {
            label: "Scattered Receipt Slips",
            text: "Bank tellers, POS printouts, and transfer receipts get shared in WhatsApp chats and buried under hundreds of messages by month-end.",
          },
          {
            label: "Manual Addition Errors",
            text: "Copying figures from paper offering sheets into Excel at the end of a long Sunday leads to transposed digits and stressful monthly reconciliations.",
          },
          {
            label: "Delayed Pastor & Board Reports",
            text: "Preparing a clean monthly summary of income versus church expenses takes hours of manual tallying.",
          },
        ],
      },
      {
        type: "h2",
        text: "A Cleaner Way to Manage Church Finances",
      },
      {
        type: "p",
        text: "Transparent church accounting does not require hiring a full-time accountant or buying expensive corporate ERP software. A reliable church treasury workflow needs four simple habits:",
      },
      {
        type: "h3",
        text: "1. Log Every Collection by Category Immediately",
      },
      {
        type: "p",
        text: "Separate Sunday general offerings, tithes, welfare/building pledges, and midweek collections right at the point of entry so you always know how much belongs to each fund.",
      },
      {
        type: "h3",
        text: "2. Attach Bank Transfer Slips to the Record",
      },
      {
        type: "p",
        text: "Instead of leaving transfer screenshots inside personal phones, attach the payment slip directly to the tithe or offering entry. Months later, anyone reviewing the ledger can verify the transaction in seconds.",
      },
      {
        type: "h3",
        text: "3. Track Expenses Alongside Income",
      },
      {
        type: "p",
        text: "Record generator fuel, welfare support, media equipment, and facility maintenance in the same ledger so your net monthly balance updates automatically.",
      },
      {
        type: "h3",
        text: "4. Give Treasurers a Dedicated, Scoped Workspace",
      },
      {
        type: "p",
        text: "Your treasury team needs full access to financial records without clutter from ushering rosters, while ushers and media workers should never see sensitive member giving history.",
      },
    ],
  },
  {
    slug: "digitize-church-member-directory-nigeria",
    title:
      "Moving Your Church Member Register from Paper Notebooks and WhatsApp to One Organized Directory",
    metaDescription:
      "Tired of searching old notebooks and WhatsApp groups for member phone numbers and birthdays? See how Nigerian churches digitize member rosters and coordinate ministry teams in minutes.",
    category: "Member Care & Teams",
    readingTime: "4 min read",
    publishedAt: "2026-12-29T09:00:00+01:00",
    publishedLabel: "December 29, 2026",
    author: "REDDOX Editorial Team",
    keywords: [
      "church member directory software Nigeria",
      "digitize church register",
      "church department roster software",
      "AI church roster import",
      "REDDOX church workspace",
    ],
    ctaTitle: "Start Shepherding with Clarity Today",
    ctaDescription:
      "REDDOX is built specifically for Nigerian churches—combining AI-assisted PDF/photo roster import, live Sunday QR check-in, 5-day visitor follow-up, and scoped staff workspaces in one calm, mobile-ready platform.",
    ctaLabel: "Set Up Your Church Directory Free on REDDOX",
    blocks: [
      {
        type: "p",
        text: "Ask any church administrator or pastoral assistant to pull up the phone number of a member who joined six months ago, or list everyone celebrating a birthday this week, and you will often see the same routine: flipping through three attendance registers, checking a Google Form from last year's convention, and asking in the workers' WhatsApp group.",
      },
      {
        type: "p",
        text: "Shepherding people well starts with knowing who is in your flock—and making sure every department head has the right information at their fingertips.",
      },
      {
        type: "h2",
        text: "The Hidden Cost of Fragmented Member Records",
      },
      {
        type: "p",
        text: "When member data is spread across paper books and personal phones, churches quietly lose touch with their own congregation:",
      },
      {
        type: "ul",
        items: [
          {
            label: "Missed Birthdays & Milestones",
            text: "Without automated reminders, loyal members feel overlooked on special days.",
          },
          {
            label: "Department Silos",
            text: "The Choir, Ushering, Children's Ministry, and Media teams each keep their own separate lists, creating duplicate or outdated phone numbers.",
          },
          {
            label: "Painful Leadership Handovers",
            text: "When a church secretary or department coordinator relocates or steps down, institutional memory walks out the door with their notebooks.",
          },
          {
            label: "Hours Lost Typing Old Lists",
            text: "Many churches delay digitizing their records because typing 300+ names from paper registers feels overwhelming.",
          },
        ],
      },
      {
        type: "h2",
        text: "How to Digitize Your Church Directory in Under 10 Minutes",
      },
      {
        type: "p",
        text: "Modern church administration tools eliminate the heavy manual work that used to hold parishes back:",
      },
      {
        type: "h3",
        text: "1. Import Existing Paper or PDF Rosters Automatically",
      },
      {
        type: "p",
        text: "You do not have to retype years of handwritten records. Snap a clear photo of your printed church register or upload your existing Excel, CSV, or PDF list, and let smart roster import extract names, phone numbers, and departments cleanly.",
      },
      {
        type: "h3",
        text: "2. Organize by Branch, Department, and Life Stage",
      },
      {
        type: "p",
        text: "Tag every member under their service unit—such as Ushering, Choir, Media, Protocol, or Children's Church—so department leads can filter their team in one tap.",
      },
      {
        type: "h3",
        text: "3. Invite Workers with Role-Scoped Access",
      },
      {
        type: "p",
        text: "Instead of sharing one master admin password across the church, invite ushers, treasurers, and media leads via WhatsApp links where each worker only sees the exact tools assigned to their role.",
      },
      {
        type: "h3",
        text: "4. Preserve Church Memory & Weekly Reports",
      },
      {
        type: "p",
        text: "Keep meeting minutes, leadership decisions, SOPs, and Saturday weekly reports stored in one searchable workspace so every handover is seamless.",
      },
    ],
  },
];

export function getBlogArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}
