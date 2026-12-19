export const ALL_VIEW_IDS = [
  "dashboard",
  "members",
  "attendance",
  "events",
  "finances",
  "visitors",
  "sermons",
  "reports",
  "church-memory",
  "staff",
  "notifications",
  "settings",
] as const;

export type ViewId = (typeof ALL_VIEW_IDS)[number];

export const ROLE_DEFAULT_VIEWS: Record<string, string[]> = {
  admin: [...ALL_VIEW_IDS],
  pastor: [...ALL_VIEW_IDS],
  finance: ["dashboard", "finances", "reports", "settings"],
  usher: ["dashboard", "members", "visitors", "events", "attendance", "settings"],
  media: ["dashboard", "sermons", "events", "church-memory", "settings"],
  Administrator: [...ALL_VIEW_IDS],
  Admin: [...ALL_VIEW_IDS],
  "Resident Pastor": ["dashboard", "members", "attendance", "events", "visitors", "sermons", "reports", "notifications"],
  "Associate Pastor": ["dashboard", "members", "attendance", "events", "visitors", "sermons", "notifications"],
  "Youth Pastor": ["members", "attendance", "events", "visitors", "notifications"],
  Leader: ["members", "attendance", "events", "notifications"],
  Treasurer: ["finances", "reports", "notifications"],
  Usher: ["attendance", "visitors", "notifications"],
  "Head Usher": ["attendance", "visitors", "reports", "notifications"],
  "Choir Director": ["members", "attendance", "events", "notifications"],
  "Media & Sound Director": ["sermons", "events", "notifications"],
  "Sunday School Teacher": ["members", "attendance", "events", "notifications"],
  "Welfare Coordinator": ["members", "visitors", "notifications"],
};

export function isAdminRoleName(role?: string | null): boolean {
  const r = (role || "").trim().toLowerCase();
  return r === "administrator" || r === "admin" || r === "primary admin" || r === "general admin";
}

export function isLeadershipRoleName(role?: string | null): boolean {
  const r = (role || "").trim().toLowerCase();
  return isAdminRoleName(r) || r === "pastor" || r === "resident pastor";
}

export function getDefaultViewsForRole(role?: string | null): string[] {
  const raw = (role || "").trim();
  if (!raw) return [];
  if (isAdminRoleName(raw)) return [...ALL_VIEW_IDS];
  if (ROLE_DEFAULT_VIEWS[raw]) return [...ROLE_DEFAULT_VIEWS[raw]];

  const lower = raw.toLowerCase();
  if (ROLE_DEFAULT_VIEWS[lower]) return [...ROLE_DEFAULT_VIEWS[lower]];
  if (lower.includes("usher") || lower.includes("attend")) {
    return ["dashboard", "members", "visitors", "events", "attendance", "settings"];
  }
  if (lower.includes("treas") || lower.includes("finan") || lower.includes("account")) {
    return ["dashboard", "finances", "reports", "settings"];
  }
  if (lower.includes("media") || lower.includes("sound") || lower.includes("sermon")) {
    return ["dashboard", "sermons", "events", "church-memory", "settings"];
  }
  if (
    lower.includes("leader") ||
    lower.includes("coordinator") ||
    lower.includes("director") ||
    lower.includes("head") ||
    lower.includes("pastor")
  ) {
    return ["dashboard", "members", "visitors", "events", "attendance", "reports", "church-memory", "notifications", "settings"];
  }
  if (lower.includes("welfare") || lower.includes("visit") || lower.includes("guest")) {
    return ["members", "visitors", "church-memory", "notifications"];
  }
  if (lower.includes("event") || lower.includes("protocol")) {
    return ["events", "attendance", "notifications"];
  }
  return ["attendance", "events", "notifications"];
}

export function resolveAllowedViews(
  role?: string | null,
  roleLabel?: string | null,
  explicitAllowedViews?: string[] | null
): string[] {
  if (isAdminRoleName(role) || isAdminRoleName(roleLabel)) {
    return [...ALL_VIEW_IDS];
  }
  if (Array.isArray(explicitAllowedViews) && explicitAllowedViews.length > 0) {
    const validSet = new Set<string>(ALL_VIEW_IDS);
    const filtered = explicitAllowedViews.filter((v) => validSet.has(v));
    if (filtered.length > 0) return filtered;
  }
  const byLabel = roleLabel ? getDefaultViewsForRole(roleLabel) : [];
  if (byLabel.length > 0) return byLabel;
  return getDefaultViewsForRole(role);
}
