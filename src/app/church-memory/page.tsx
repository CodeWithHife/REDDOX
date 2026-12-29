"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import "../portal/portal-dashboard.css";

function Icon({
  name,
  size = 18,
  className = "portal-i",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const paths: Record<string, React.ReactNode> = {
    landmark: (
      <>
        <path d="M3 21h18M5 18h14M6 10v8M10 10v8M14 10v8M18 10v8M12 3l9 5H3l9-5z" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    scale: (
      <>
        <path d="M12 3v18M5 7h14M5 7l-3 7h6L5 7zm14 0l-3 7h6l-3-7zM8 21h8" />
      </>
    ),
    library: (
      <>
        <path d="M4 19.5A2.5 2.5 0 016.5 17H20V4H6.5A2.5 2.5 0 004 6.5v13zM8 7h8M8 11h8" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm7-1a3 3 0 010 6M21 21v-2a4 4 0 00-3-3.87" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 00-2 2v16h16V8l-6-6zM14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    book: (
      <>
        <path d="M4 19.5A2.5 2.5 0 016.5 17H20V4H6.5A2.5 2.5 0 004 6.5v13zM8 7h8M8 11h8" />
      </>
    ),
    menu: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </>
    ),
    arrowLeft: (
      <>
        <path d="M19 12H5M11 18l-6-6 6-6" />
      </>
    ),
    upload: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </>
    ),
    x: (
      <>
        <path d="M18 6L6 18M6 6l12 12" />
      </>
    ),
    check: (
      <>
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <path d="M22 4 12 14.01l-3-3" />
      </>
    ),
  };

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const Landmark = (props: { size?: number; className?: string }) => <Icon name="landmark" {...props} />;
const CalendarDays = (props: { size?: number; className?: string }) => <Icon name="calendar" {...props} />;
const Scale = (props: { size?: number; className?: string }) => <Icon name="scale" {...props} />;
const Library = (props: { size?: number; className?: string }) => <Icon name="library" {...props} />;
const UsersRound = (props: { size?: number; className?: string }) => <Icon name="users" {...props} />;
const FileText = (props: { size?: number; className?: string }) => <Icon name="file" {...props} />;
const Clock3 = (props: { size?: number; className?: string }) => <Icon name="clock" {...props} />;
const BookOpen = (props: { size?: number; className?: string }) => <Icon name="book" {...props} />;

const tabs = [
  { id: "overview", label: "Overview", icon: Landmark },
  { id: "meetings", label: "Meetings & Decisions", icon: CalendarDays },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "library", label: "Knowledge Library", icon: Library },
  { id: "handovers", label: "Handovers", icon: UsersRound },
  { id: "reports", label: "Saturday Report", icon: Scale },
] as const;

type TabId = (typeof tabs)[number]["id"];

function getInitials(name: string) {
  return (name || "CM")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "CM";
}

function formatShortDate(dateValue?: string) {
  if (!dateValue) return { month: "ARC", day: "—" };
  const parsed = new Date(dateValue.includes("T") ? dateValue : `${dateValue}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return { month: "ARC", day: "—" };
  return {
    month: parsed.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: String(parsed.getDate()),
  };
}

export default function ChurchMemoryPage() {
  return (
    <Suspense
      fallback={
        <div className="portal-root" suppressHydrationWarning>
          <div className="portal-glow">
            <i />
            <i />
          </div>
          <div className="portal-vw" style={{ maxWidth: 960, margin: "0 auto", paddingTop: 80 }}>
            <div className="portal-cd portal-emp">
              <div className="portal-ico">
                <BookOpen size={22} />
              </div>
              <h3>Loading Church Memory...</h3>
              <p>Fetching meetings, decisions, timeline milestones, and preserved archives.</p>
            </div>
          </div>
        </div>
      }
    >
      <ChurchMemoryContent />
    </Suspense>
  );
}

function ChurchMemoryContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const initialTabParam = searchParams.get("tab") as TabId | null;
  const validTab = tabs.some((t) => t.id === initialTabParam) ? (initialTabParam as TabId) : "overview";

  const [activeTab, setActiveTab] = useState<TabId>(validTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [records, setRecords] = useState<any>({
    meetings: [],
    decisions: [],
    timeline: [],
    documents: [],
    handovers: [],
    "weekly-reports": [],
  });
  const [busy, setBusy] = useState(false);
  const didMountRef = useRef(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  useEffect(() => {
    const paramTab = searchParams.get("tab") as TabId | null;
    if (paramTab && tabs.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const loadResource = useCallback(async (resource: string, query: string) => {
    const response = await fetch(
      `/api/church-memory/${resource}${query ? `?search=${encodeURIComponent(query)}` : ""}`,
      { cache: "no-store" }
    );
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Could not load ${resource}.`);
    return result.records || [];
  }, []);

  const loadAll = useCallback(
    async (query = search) => {
      setLoading(true);
      setError("");
      try {
        const resources = ["meetings", "decisions", "timeline", "documents", "handovers", "weekly-reports"];
        const values = await Promise.all(resources.map((resource) => loadResource(resource, query.trim())));
        setRecords(Object.fromEntries(resources.map((resource, index) => [resource, values[index]])));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load Church Memory.");
      } finally {
        setLoading(false);
      }
    },
    [loadResource, search]
  );

  useEffect(() => {
    void loadAll("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const timeout = window.setTimeout(() => {
      void loadAll(search);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search, loadAll]);

  const updateRecord = async (resource: string, payload: Record<string, unknown>, successMsg?: string) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/church-memory/${resource}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update record.");
      await loadAll(search);
      if (successMsg) showToast(successMsg);
      return result.record;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update record.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const deleteRecord = async (resource: string, id: string, successMsg = "Record removed.") => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/church-memory/${resource}?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not archive or remove record.");
      await loadAll(search);
      showToast(successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive or remove record.");
    } finally {
      setBusy(false);
    }
  };

  const saveRecord = async (resource: string, payload: Record<string, unknown>, successMsg = "Record saved.") => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/church-memory/${resource}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save record.");
      await loadAll(search);
      showToast(successMsg);
      return result.record;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save record.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const switchTab = (tabId: TabId) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
    if (typeof window !== "undefined") {
      const nextUrl = tabId === "overview" ? "/church-memory" : `/church-memory?tab=${tabId}`;
      window.history.replaceState(null, "", nextUrl);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const totalRecords =
    records.meetings.length +
    records.decisions.length +
    records.timeline.length +
    records.documents.length +
    records.handovers.length;

  const ongoingResponsibilities = records.decisions.filter(
    (decision: any) => decision.status !== "Completed"
  ).length;

  const completedDecisions = records.decisions.filter(
    (decision: any) => decision.status === "Completed"
  ).length;

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const query = search.toLowerCase();
    const groups = [
      ["Meeting", records.meetings, (item: any) => item.title || item.notes],
      ["Decision", records.decisions, (item: any) => `${item.title} ${item.description || ""}`],
      ["Timeline", records.timeline, (item: any) => `${item.title} ${item.description || ""}`],
      ["Document", records.documents, (item: any) => `${item.title} ${item.file_name || ""}`],
      [
        "Handover",
        records.handovers,
        (item: any) => `${item.outgoing_leader_name} ${item.incoming_leader_name} ${item.department_or_role}`,
      ],
    ] as const;

    return groups
      .flatMap(([type, items, text]) =>
        (items as any[])
          .filter((item) => String(text(item)).toLowerCase().includes(query))
          .map((item) => ({ type, item }))
      )
      .slice(0, 12);
  }, [search, records]);

  const recentActivity = useMemo(() => {
    return [
      ...records.decisions.map((item: any) => ({ ...item, _kind: "Decision", _tab: "meetings" as TabId })),
      ...records.meetings.map((item: any) => ({ ...item, _kind: "Meeting", _tab: "meetings" as TabId })),
      ...records.timeline.map((item: any) => ({ ...item, _kind: "Timeline", _tab: "timeline" as TabId })),
      ...records.documents.map((item: any) => ({ ...item, _kind: "Document", _tab: "library" as TabId })),
      ...records.handovers.map((item: any) => ({ ...item, _kind: "Handover", _tab: "handovers" as TabId })),
    ]
      .sort(
        (a: any, b: any) =>
          new Date(b.updated_at || b.created_at || 0).getTime() -
          new Date(a.updated_at || a.created_at || 0).getTime()
      )
      .slice(0, 7);
  }, [records]);

  const latestReport = records["weekly-reports"]?.[0] || null;
  const displayName = user?.name || "Church Leadership";
  const displayRole = user?.role ? user.role.toUpperCase() : "ARCHIVE";

  return (
    <div className="portal-root" suppressHydrationWarning>
      {/* Background Luminous Light Orbs */}
      <div className="portal-glow">
        <i />
        <i />
      </div>

      {/* Main Dashboard Shell */}
      <div className="portal-app">
        {/* Sticky Left Sidebar */}
        <aside className={`portal-sb ${sidebarOpen ? "open" : ""}`} id="church-memory-sb">
          <Link href="/dashboard" className="portal-brand">
            <span className="portal-logo-box">
              <Image
                src="/logo.png"
                alt="REDDOX"
                width={28}
                height={28}
                className="logo-img"
                priority
              />
            </span>
            <span className="portal-brand-text">
              RED<span className="portal-brand-dox">DOX</span>
            </span>
          </Link>

          <nav className="portal-nav">
            {tabs.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={isActive ? "on" : ""}
                  onClick={() => switchTab(tab.id)}
                >
                  <TabIcon size={17} />
                  <span>{tab.label}</span>
                  {tab.id === "meetings" && ongoingResponsibilities > 0 && (
                    <b>{ongoingResponsibilities}</b>
                  )}
                </button>
              );
            })}

            <div className="portal-dd-sep" style={{ margin: "10px 4px" }} />

            <Link href="/dashboard" className="portal-out">
              <Icon name="arrowLeft" size={17} />
              <span>Back to Dashboard</span>
            </Link>
          </nav>

          <div className="portal-plan">
            <b>Church Memory</b>
            <small>
              {totalRecords} preserved {totalRecords === 1 ? "record" : "records"}
            </small>
            <div className="portal-pb">
              <i style={{ width: `${Math.min(100, Math.max(12, totalRecords * 5))}%` }} />
            </div>
            <small>{ongoingResponsibilities} active responsibilities</small>
          </div>
        </aside>

        {/* Mobile Drawer Backdrop */}
        <div
          className={`portal-sc ${sidebarOpen ? "open" : ""}`}
          onClick={() => setSidebarOpen(false)}
        />

        {/* Main Content Area */}
        <main className="portal-main">
          {/* Sticky Top Bar */}
          <header className="portal-tb">
            <button
              type="button"
              className="portal-ic burger"
              aria-label="Menu"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Icon name="menu" />
            </button>

            <Link href="/dashboard" className="portal-chb" style={{ textDecoration: "none" }} title="Return to main Dashboard">
              <span className="portal-chb-badge">CM</span>
              <div className="portal-chb-text">
                <span className="portal-chb-name">Church Memory</span>
                <div className="portal-chb-meta">
                  <span className="portal-chb-role">Archive</span>
                  <span className="portal-chb-dot" />
                  <span className="portal-chb-branch">Institutional Vault</span>
                </div>
              </div>
            </Link>

            <div className="portal-srch">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search meetings, decisions, timeline, docs…"
                aria-label="Search Church Memory"
              />
              {search && (
                <button
                  type="button"
                  className="portal-srch-clear"
                  onClick={() => setSearch("")}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <Icon name="x" size={12} />
                </button>
              )}
              <button
                type="button"
                className="portal-srch-btn"
                onClick={() => void loadAll(search)}
                title="Search"
                aria-label="Search"
              >
                <Icon name="search" />
              </button>
            </div>

            <div className="portal-tr">
              <Link href="/dashboard" className="portal-btn sm">
                <Icon name="arrowLeft" size={15} />
                <span>Dashboard</span>
              </Link>

              <div className="portal-user-btn" style={{ cursor: "default" }}>
                <div className="portal-av-wrap">
                  <span className="portal-av">{getInitials(displayName)}</span>
                  <span className="portal-av-online" />
                </div>
                <div className="portal-user-text">
                  <span className="portal-user-name">{displayName}</span>
                  <span className="portal-user-badge">{displayRole}</span>
                </div>
              </div>
            </div>
          </header>

          <div className="portal-vw">
            {error && (
              <div
                className="portal-cd"
                style={{
                  marginBottom: 18,
                  borderColor: "rgba(179, 38, 30, 0.3)",
                  background: "#fbe6e3",
                  color: "#8c1d18",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span>{error}</span>
                <button type="button" className="portal-btn sm" onClick={() => setError("")}>
                  Dismiss
                </button>
              </div>
            )}

            {loading ? (
              <div className="portal-cd portal-emp">
                <div className="portal-ico">
                  <BookOpen size={22} />
                </div>
                <h3>Loading Church Memory...</h3>
                <p>Syncing preserved records, decisions, and church archives.</p>
              </div>
            ) : activeTab === "overview" ? (
              <>
                {search.trim() && (
                  <div className="portal-cd" style={{ marginBottom: 18 }}>
                    <div className="portal-cd-hd">
                      <h3>Search Results ({searchResults.length})</h3>
                      <button type="button" className="portal-btn sm" onClick={() => setSearch("")}>
                        Clear filter
                      </button>
                    </div>
                    {searchResults.length ? (
                      searchResults.map(({ type, item }, index) => (
                        <button
                          key={`${type}-${item.id || index}`}
                          type="button"
                          className="portal-li"
                          style={{ width: "100%", borderLeft: 0, borderRight: 0, borderTop: 0, background: "transparent", textAlign: "left", cursor: "pointer" }}
                          onClick={() => {
                            const tabMap: Record<string, TabId> = {
                              Meeting: "meetings",
                              Decision: "meetings",
                              Timeline: "timeline",
                              Document: "library",
                              Handover: "handovers",
                            };
                            switchTab(tabMap[String(type)] || "overview");
                          }}
                        >
                          <span className="portal-pill">{type}</span>
                          <p>
                            <strong>{item.title || item.department_or_role || item.full_name || item.file_name}</strong>
                          </p>
                          <span className="portal-cd-link">Open ›</span>
                        </button>
                      ))
                    ) : (
                      <div className="portal-emp" style={{ padding: "20px 12px" }}>
                        <h3>No matching records</h3>
                        <p>Try a different keyword across meetings, decisions, documents, or handovers.</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="portal-hd portal-dashboard-hd">
                  <div className="portal-hd-intro">
                    <div className="portal-hd-pre">
                      <span className="portal-hd-badge">
                        <span className="portal-hd-dot" />
                        Institutional Memory
                      </span>
                      <span className="portal-hd-date">
                        {records.documents.length} docs · {records.handovers.length} handovers
                      </span>
                    </div>
                    <h1>Church Memory</h1>
                    <p>
                      <span>Preserved knowledge, leadership decisions, milestones, and handover history</span>
                    </p>
                  </div>
                  <div className="portal-acts portal-dashboard-acts">
                    <button
                      type="button"
                      className="portal-btn"
                      onClick={() => switchTab("library")}
                    >
                      <Icon name="upload" />
                      <span>Upload Document</span>
                    </button>
                    <button
                      type="button"
                      className="portal-btn p"
                      onClick={() => switchTab("meetings")}
                    >
                      <Icon name="plus" />
                      <span>Add Record</span>
                    </button>
                  </div>
                </div>

                {/* KPI Stats Grid */}
                <div className="portal-gs">
                  <div className="portal-cd portal-st">
                    <div className="portal-st-head">
                      <div className="portal-ico">
                        <Landmark size={18} />
                      </div>
                      <span className="portal-trend gold">Vault</span>
                    </div>
                    <span className="portal-st-lbl">Total Records</span>
                    <div className="portal-st-val-row">
                      <b>{totalRecords}</b>
                    </div>
                    <span className="portal-st-sub">
                      Across meetings, timeline, docs &amp; handovers
                    </span>
                  </div>

                  <div className="portal-cd portal-st">
                    <div className="portal-st-head">
                      <div className="portal-ico">
                        <CalendarDays size={18} />
                      </div>
                      <span className="portal-trend pos">Minutes</span>
                    </div>
                    <span className="portal-st-lbl">Meetings Recorded</span>
                    <div className="portal-st-val-row">
                      <b>{records.meetings.length}</b>
                    </div>
                    <span className="portal-st-sub">
                      Permanent leadership &amp; ministry minutes
                    </span>
                  </div>

                  <div className="portal-cd portal-st">
                    <div className="portal-st-head">
                      <div className="portal-ico">
                        <Scale size={18} />
                      </div>
                      <span className="portal-trend pos">{completedDecisions} Done</span>
                    </div>
                    <span className="portal-st-lbl">Decisions Recorded</span>
                    <div className="portal-st-val-row">
                      <b>{records.decisions.length}</b>
                    </div>
                    <span className="portal-st-sub">
                      Tracked responsibilities &amp; outcomes
                    </span>
                  </div>

                  <div className="portal-cd portal-st">
                    <div className="portal-st-head">
                      <div className="portal-ico">
                        <Clock3 size={18} />
                      </div>
                      <span className={`portal-trend ${ongoingResponsibilities > 0 ? "warn" : "pos"}`}>
                        {ongoingResponsibilities > 0 ? "Active" : "All Clear"}
                      </span>
                    </div>
                    <span className="portal-st-lbl">Ongoing Responsibilities</span>
                    <div className="portal-st-val-row">
                      <b>{ongoingResponsibilities}</b>
                    </div>
                    <span className="portal-st-sub">
                      Pending or in-progress action items
                    </span>
                  </div>
                </div>

                {/* 2-Column Dashboard Content */}
                <div className="portal-g2">
                  <div className="portal-cd">
                    <div className="portal-cd-hd">
                      <div>
                        <h3>Recent Memory Activity</h3>
                        <span className="portal-cd-sub">Latest preserved updates across all modules</span>
                      </div>
                      <span className="portal-cd-badge live">Live Archive</span>
                    </div>
                    {recentActivity.length ? (
                      recentActivity.map((record: any) => (
                        <div
                          key={`${record._kind}-${record.id}`}
                          className="portal-li"
                          style={{ cursor: "pointer" }}
                          onClick={() => switchTab(record._tab)}
                        >
                          <span className="portal-a">
                            <BookOpen size={16} />
                          </span>
                          <p>
                            <strong>{record.title || record.department_or_role || record.outgoing_leader_name}</strong>
                            <br />
                            <small>
                              {record.department ||
                                record.meeting_type ||
                                record.category ||
                                record.document_type ||
                                "Leadership Handover"}
                            </small>
                          </p>
                          <span className="portal-pill">{record._kind}</span>
                        </div>
                      ))
                    ) : (
                      <div className="portal-emp">
                        <div className="portal-ico">
                          <BookOpen size={20} />
                        </div>
                        <h3>No memory records yet</h3>
                        <p>Start by recording a leadership meeting, timeline milestone, or policy document.</p>
                        <button type="button" className="portal-btn p sm" onClick={() => switchTab("meetings")}>
                          Record First Meeting
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="portal-cd">
                    <div className="portal-cd-hd">
                      <div>
                        <h3>Archive Modules &amp; Saturday Snapshot</h3>
                        <span className="portal-cd-sub">Quick access to institutional memory</span>
                      </div>
                    </div>

                    <div className="portal-li" style={{ cursor: "pointer" }} onClick={() => switchTab("timeline")}>
                      <span className="portal-a" style={{ background: "var(--rd2)", color: "#7a5a12" }}>
                        <Clock3 size={16} />
                      </span>
                      <p>
                        <strong>Church Timeline</strong>
                        <br />
                        <small>{records.timeline.length} documented milestones</small>
                      </p>
                      <span className="portal-pill go">Explore</span>
                    </div>

                    <div className="portal-li" style={{ cursor: "pointer" }} onClick={() => switchTab("library")}>
                      <span className="portal-a">
                        <Library size={16} />
                      </span>
                      <p>
                        <strong>Knowledge Library</strong>
                        <br />
                        <small>{records.documents.length} policies, constitutions &amp; SOPs</small>
                      </p>
                      <span className="portal-pill">Library</span>
                    </div>

                    <div className="portal-li" style={{ cursor: "pointer" }} onClick={() => switchTab("handovers")}>
                      <span className="portal-a" style={{ background: "var(--rd2)", color: "#7a5a12" }}>
                        <UsersRound size={16} />
                      </span>
                      <p>
                        <strong>Leadership Handovers</strong>
                        <br />
                        <small>{records.handovers.length} role transition records</small>
                      </p>
                      <span className="portal-pill go">Handovers</span>
                    </div>

                    <div className="portal-li" style={{ cursor: "pointer" }} onClick={() => switchTab("reports")}>
                      <span className="portal-a">
                        <Scale size={16} />
                      </span>
                      <p>
                        <strong>Saturday Weekly Report</strong>
                        <br />
                        <small>
                          {latestReport
                            ? `Latest: ${latestReport.week_start} to ${latestReport.week_end}`
                            : "Generated Saturdays at 6:00 PM WAT"}
                        </small>
                      </p>
                      <span className="portal-pill ok">{records["weekly-reports"].length} Reports</span>
                    </div>
                  </div>
                </div>
              </>
            ) : activeTab === "meetings" ? (
              <MeetingsView
                records={records}
                busy={busy}
                onSave={saveRecord}
                onUpdate={updateRecord}
                onDelete={deleteRecord}
                onReload={() => loadAll(search)}
              />
            ) : activeTab === "timeline" ? (
              <TimelineView records={records.timeline} busy={busy} onSave={saveRecord} />
            ) : activeTab === "library" ? (
              <DocumentsView records={records.documents} busy={busy} onSave={saveRecord} onDelete={deleteRecord} />
            ) : activeTab === "handovers" ? (
              <HandoversView
                records={records.handovers}
                busy={busy}
                onSave={saveRecord}
                onUpdate={updateRecord}
                onDelete={deleteRecord}
              />
            ) : (
              <WeeklyReportView records={records["weekly-reports"]} />
            )}
          </div>
        </main>
      </div>

      {toast && <div className="portal-toast">{toast}</div>}
    </div>
  );
}

function MeetingsView({ records, busy, onSave, onUpdate, onDelete, onReload }: any) {
  const [showForm, setShowForm] = useState(false);
  const [showDecisionForm, setShowDecisionForm] = useState(false);
  const [meeting, setMeeting] = useState({
    title: "",
    meeting_type: "Leadership Meeting",
    meeting_date: new Date().toISOString().slice(0, 10),
    attendees: "",
    notes: "",
    is_confidential: false,
  });
  const [decision, setDecision] = useState({
    meeting_id: "",
    title: "",
    description: "",
    date_made: new Date().toISOString().slice(0, 10),
    assigned_to_name: "",
    department: "",
    deadline: "",
    status: "Pending",
    completion_notes: "",
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const saved = await onSave(
      "meetings",
      {
        ...meeting,
        attendees: meeting.attendees
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean),
      },
      "Meeting minutes saved."
    );
    if (saved) {
      setShowForm(false);
      setMeeting({
        title: "",
        meeting_type: "Leadership Meeting",
        meeting_date: new Date().toISOString().slice(0, 10),
        attendees: "",
        notes: "",
        is_confidential: false,
      });
      await onReload();
    }
  };

  const submitDecision = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!decision.title.trim() || !decision.meeting_id) return;
    const saved = await onSave("decisions", decision, "Decision logged to register.");
    if (saved) {
      setShowDecisionForm(false);
      setDecision({
        meeting_id: "",
        title: "",
        description: "",
        date_made: new Date().toISOString().slice(0, 10),
        assigned_to_name: "",
        department: "",
        deadline: "",
        status: "Pending",
        completion_notes: "",
      });
      await onReload();
    }
  };

  return (
    <>
      <div className="portal-hd">
        <div>
          <h1>Meetings &amp; Decisions</h1>
          <p>Meeting minutes and permanent responsibility tracking.</p>
        </div>
        <div className="portal-acts">
          <button type="button" className="portal-btn" onClick={() => setShowDecisionForm(true)}>
            <Icon name="plus" size={16} />
            <span>Add Decision</span>
          </button>
          <button type="button" className="portal-btn p" onClick={() => setShowForm(true)}>
            <Icon name="plus" size={16} />
            <span>Add Meeting</span>
          </button>
        </div>
      </div>

      {/* Add Meeting Modal */}
      {showForm && (
        <div className="portal-mo" onClick={() => setShowForm(false)}>
          <div className="portal-md" onClick={(e) => e.stopPropagation()}>
            <h2>Record Meeting</h2>
            <form onSubmit={submit}>
              <div className="portal-fi">
                <label>Title</label>
                <input
                  value={meeting.title}
                  onChange={(event) => setMeeting({ ...meeting, title: event.target.value })}
                  placeholder="e.g. Q1 Workers & Ministers Council"
                  required
                />
              </div>
              <div className="portal-fi">
                <label>Meeting Type</label>
                <input
                  value={meeting.meeting_type}
                  onChange={(event) => setMeeting({ ...meeting, meeting_type: event.target.value })}
                />
              </div>
              <div className="portal-fi">
                <label>Meeting Date</label>
                <input
                  type="date"
                  value={meeting.meeting_date}
                  onChange={(event) => setMeeting({ ...meeting, meeting_date: event.target.value })}
                />
              </div>
              <div className="portal-fi">
                <label>Attendees (comma separated)</label>
                <input
                  value={meeting.attendees}
                  onChange={(event) => setMeeting({ ...meeting, attendees: event.target.value })}
                  placeholder="Pastor Tosin, Deaconess Grace, Brother Samuel"
                />
              </div>
              <div className="portal-fi">
                <label>Notes &amp; Minutes</label>
                <textarea
                  value={meeting.notes}
                  onChange={(event) => setMeeting({ ...meeting, notes: event.target.value })}
                  placeholder="Key discussions, resolutions, and prayer focus..."
                />
              </div>
              <label
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  marginBottom: 8,
                }}
              >
                <input
                  type="checkbox"
                  checked={meeting.is_confidential}
                  onChange={(event) => setMeeting({ ...meeting, is_confidential: event.target.checked })}
                  style={{ width: 18, height: 18, accentColor: "var(--bl)" }}
                />
                <span>Mark as confidential (Pastors &amp; Admins only)</span>
              </label>
              <div className="portal-mf">
                <button type="button" className="portal-btn" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button className="portal-btn p" disabled={busy} type="submit">
                  {busy ? "Saving..." : "Save Meeting"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Decision Modal */}
      {showDecisionForm && (
        <div className="portal-mo" onClick={() => setShowDecisionForm(false)}>
          <div className="portal-md" onClick={(e) => e.stopPropagation()}>
            <h2>Add Decision</h2>
            <form onSubmit={submitDecision}>
              <div className="portal-fi">
                <label>Source Meeting</label>
                <select
                  value={decision.meeting_id}
                  onChange={(event) => setDecision({ ...decision, meeting_id: event.target.value })}
                  required
                >
                  <option value="">Select meeting</option>
                  {records.meetings.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="portal-fi">
                <label>Decision Title</label>
                <input
                  value={decision.title}
                  onChange={(event) => setDecision({ ...decision, title: event.target.value })}
                  placeholder="e.g. Launch Youth Mentorship Cohort"
                  required
                />
              </div>
              <div className="portal-fi">
                <label>Description</label>
                <textarea
                  value={decision.description}
                  onChange={(event) => setDecision({ ...decision, description: event.target.value })}
                />
              </div>
              <div className="portal-fi">
                <label>Assigned To</label>
                <input
                  value={decision.assigned_to_name}
                  onChange={(event) => setDecision({ ...decision, assigned_to_name: event.target.value })}
                  placeholder="Name of responsible leader"
                />
              </div>
              <div className="portal-fi">
                <label>Department</label>
                <input
                  value={decision.department}
                  onChange={(event) => setDecision({ ...decision, department: event.target.value })}
                  placeholder="e.g. Youth, Media, Welfare"
                />
              </div>
              <div className="portal-fi">
                <label>Deadline</label>
                <input
                  type="date"
                  value={decision.deadline}
                  onChange={(event) => setDecision({ ...decision, deadline: event.target.value })}
                />
              </div>
              <div className="portal-fi">
                <label>Status</label>
                <select
                  value={decision.status}
                  onChange={(event) => setDecision({ ...decision, status: event.target.value })}
                >
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
              {decision.status === "Completed" && (
                <div className="portal-fi">
                  <label>Completion Notes</label>
                  <textarea
                    value={decision.completion_notes}
                    onChange={(event) => setDecision({ ...decision, completion_notes: event.target.value })}
                  />
                </div>
              )}
              <div className="portal-mf">
                <button type="button" className="portal-btn" onClick={() => setShowDecisionForm(false)}>
                  Cancel
                </button>
                <button className="portal-btn p" disabled={busy} type="submit">
                  {busy ? "Saving..." : "Save Decision"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="portal-cd">
        <div className="portal-cd-hd">
          <div>
            <h3>Meeting Minutes</h3>
            <span className="portal-cd-sub">{records.meetings.length} recorded sessions</span>
          </div>
        </div>
        {records.meetings.length ? (
          records.meetings.map((m: any) => (
            <div key={m.id} className="portal-li">
              <span className="portal-a">
                <CalendarDays size={16} />
              </span>
              <p>
                <strong>{m.title}</strong>
                <br />
                <small>
                  {m.meeting_type} · {m.meeting_date} · {m.attendees?.length || 0} attendees
                </small>
              </p>
              {m.is_confidential && <span className="portal-pill no">Confidential</span>}
              <button
                className="portal-btn sm"
                type="button"
                disabled={busy}
                onClick={() => onDelete("meetings", m.id, "Meeting archived.")}
              >
                Archive
              </button>
            </div>
          ))
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <CalendarDays size={20} />
            </div>
            <h3>No meetings recorded</h3>
            <p>Add the first meeting to begin preserving church memory.</p>
            <button type="button" className="portal-btn p sm" onClick={() => setShowForm(true)}>
              Add Meeting
            </button>
          </div>
        )}
      </div>

      <div className="portal-cd">
        <div className="portal-cd-hd">
          <div>
            <h3>Decision Register</h3>
            <span className="portal-cd-sub">{records.decisions.length} tracked responsibilities</span>
          </div>
        </div>
        {records.decisions.length ? (
          records.decisions.map((d: any) => (
            <div key={d.id} className="portal-li">
              <span className="portal-a" style={{ background: "var(--rd2)", color: "#7a5a12" }}>
                <Scale size={16} />
              </span>
              <p>
                <strong>{d.title}</strong>
                <br />
                <small>
                  {d.department || "Church-wide"} · Assigned to {d.assigned_to_name || "Unassigned"} · Deadline{" "}
                  {d.deadline || "None"}
                </small>
                {d.status === "Completed" && d.completion_notes && (
                  <>
                    <br />
                    <small>{d.completion_notes}</small>
                  </>
                )}
              </p>
              <span
                className={`portal-pill ${
                  d.status === "Completed" ? "ok" : d.status === "In Progress" ? "go" : ""
                }`}
              >
                {d.status}
              </span>
              <select
                value={d.status}
                disabled={busy}
                style={{ width: "auto", minWidth: 128, height: 34, fontSize: 13, flexShrink: 0 }}
                onChange={(event) =>
                  void onUpdate(
                    "decisions",
                    {
                      id: d.id,
                      status: event.target.value,
                      completion_notes:
                        event.target.value === "Completed"
                          ? d.completion_notes || "Completed"
                          : d.completion_notes || null,
                    },
                    `Decision marked ${event.target.value}.`
                  )
                }
              >
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </div>
          ))
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <Scale size={20} />
            </div>
            <h3>No decisions logged yet</h3>
            <p>Link action items and leadership resolutions directly to your meetings.</p>
          </div>
        )}
      </div>
    </>
  );
}

function TimelineView({ records, busy, onSave }: any) {
  const [showForm, setShowForm] = useState(false);
  const [item, setItem] = useState({
    title: "",
    description: "",
    event_date: new Date().toISOString().slice(0, 10),
    category: "Initiative",
    attachment_url: "",
    attachment_name: "",
  });

  const submit = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!item.title.trim()) return;
    const saved = await onSave("timeline", item, "Timeline milestone added.");
    if (saved) {
      setShowForm(false);
      setItem({
        title: "",
        description: "",
        event_date: new Date().toISOString().slice(0, 10),
        category: "Initiative",
        attachment_url: "",
        attachment_name: "",
      });
    }
  };

  return (
    <>
      <div className="portal-hd">
        <div>
          <h1>Church Timeline</h1>
          <p>Chronological milestones and ministry history.</p>
        </div>
        <button type="button" className="portal-btn p" onClick={() => setShowForm(true)}>
          <Icon name="plus" size={16} />
          <span>Add Milestone</span>
        </button>
      </div>

      {showForm && (
        <div className="portal-mo" onClick={() => setShowForm(false)}>
          <div className="portal-md" onClick={(e) => e.stopPropagation()}>
            <h2>Add Milestone</h2>
            <form onSubmit={submit}>
              <div className="portal-fi">
                <label>Title</label>
                <input
                  value={item.title}
                  onChange={(event) => setItem({ ...item, title: event.target.value })}
                  placeholder="e.g. Sanctuary Dedication"
                  required
                />
              </div>
              <div className="portal-fi">
                <label>Category</label>
                <select
                  value={item.category}
                  onChange={(event) => setItem({ ...item, category: event.target.value })}
                >
                  <option>Establishment</option>
                  <option>Leadership</option>
                  <option>Building Project</option>
                  <option>Anniversary</option>
                  <option>Initiative</option>
                  <option>Special Programme</option>
                </select>
              </div>
              <div className="portal-fi">
                <label>Event Date</label>
                <input
                  type="date"
                  value={item.event_date}
                  onChange={(event) => setItem({ ...item, event_date: event.target.value })}
                />
              </div>
              <div className="portal-fi">
                <label>Description</label>
                <textarea
                  value={item.description}
                  onChange={(event) => setItem({ ...item, description: event.target.value })}
                  placeholder="Brief story and significance of this milestone..."
                />
              </div>
              <div className="portal-mf">
                <button type="button" className="portal-btn" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button className="portal-btn p" disabled={busy} type="submit">
                  {busy ? "Saving..." : "Save Milestone"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="portal-cd">
        <div className="portal-cd-hd">
          <div>
            <h3>Historical Milestones</h3>
            <span className="portal-cd-sub">{records.length} documented events</span>
          </div>
        </div>
        {records.length ? (
          records.map((record: any) => {
            const { month, day } = formatShortDate(record.event_date);
            return (
              <div key={record.id} className="portal-li">
                <span className="portal-dt">
                  {month}
                  <b>{day}</b>
                </span>
                <p>
                  <strong>{record.title}</strong>
                  <br />
                  <small>
                    {record.event_date}
                    {record.description ? ` · ${record.description}` : ""}
                  </small>
                </p>
                <span className="portal-pill go">{record.category}</span>
              </div>
            );
          })
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <Clock3 size={20} />
            </div>
            <h3>No timeline milestones</h3>
            <p>Add the first milestone to begin the church timeline.</p>
            <button type="button" className="portal-btn p sm" onClick={() => setShowForm(true)}>
              Add Milestone
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function DocumentsView({ records, busy, onSave, onDelete }: any) {
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState("Policy");
  const [department, setDepartment] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    if (!selectedFile) {
      setUploadError("Choose a document to upload.");
      return;
    }

    setUploadError("");
    const reader = new FileReader();
    reader.onload = async () => {
      const uploadResponse = await fetch("/api/church-memory/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: String(reader.result || ""), fileName: selectedFile.name }),
      });
      const uploadJson = await uploadResponse.json();
      if (!uploadResponse.ok) {
        setUploadError(uploadJson.error || "Could not upload document.");
        return;
      }

      await onSave(
        "documents",
        {
          title: title.trim(),
          document_type: documentType,
          department: department || null,
          file_name: uploadJson.fileName,
          storage_path: uploadJson.path,
          file_size: uploadJson.fileSize,
          mime_type: uploadJson.mimeType,
        },
        "Document uploaded to Knowledge Library."
      );
      setTitle("");
      setDepartment("");
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsDataURL(selectedFile);
  };

  const openSignedFile = async (record: any, download: boolean) => {
    const response = await fetch(`/api/church-memory/upload?path=${encodeURIComponent(record.storage_path)}`);
    const result = await response.json();
    if (!response.ok) {
      setUploadError(result.error || "Could not open document.");
      return;
    }
    const link = document.createElement("a");
    link.href = result.signedUrl;
    if (download) link.download = record.file_name;
    else link.target = "_blank";
    link.click();
  };

  return (
    <>
      <div className="portal-hd">
        <div>
          <h1>Knowledge Library</h1>
          <p>Policies, constitution, SOPs, and leadership resources.</p>
        </div>
      </div>

      <div className="portal-g2">
        <div className="portal-cd">
          <div className="portal-cd-hd">
            <div>
              <h3>Upload Resource</h3>
              <span className="portal-cd-sub">PDF, DOCX, XLSX, JPG, or PNG (max 10MB)</span>
            </div>
          </div>

          <form onSubmit={submit}>
            {uploadError && (
              <div
                style={{
                  background: "#fbe6e3",
                  color: "#8c1d18",
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontSize: 13,
                  marginBottom: 14,
                }}
              >
                {uploadError}
              </div>
            )}

            <div className="portal-fi">
              <label>Document Title</label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Ushering Department SOP"
                required
              />
            </div>

            <div className="portal-fi">
              <label>Document Type</label>
              <select value={documentType} onChange={(event) => setDocumentType(event.target.value)}>
                <option>Policy</option>
                <option>Constitution</option>
                <option>SOP</option>
                <option>Department Guideline</option>
                <option>Leadership Resource</option>
              </select>
            </div>

            <div className="portal-fi">
              <label>Department (optional)</label>
              <input
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                placeholder="e.g. Media"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/jpeg,image/png"
              style={{ display: "none" }}
              onChange={(event) => {
                setUploadError("");
                setSelectedFile(event.target.files?.[0] || null);
              }}
            />

            {selectedFile ? (
              <div className="portal-file-card">
                <div className="portal-file-info">
                  <FileText size={20} />
                  <div>
                    <div className="portal-file-name">{selectedFile.name}</div>
                    <div className="portal-file-size">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="portal-btn sm"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  Change
                </button>
              </div>
            ) : (
              <div
                className="portal-dropzone"
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <div className="portal-dropzone-icon">
                  <Icon name="upload" size={22} />
                </div>
                <h4>Choose a document to upload</h4>
                <p>Click to browse from your device</p>
                <span className="portal-file-badge">PDF · DOCX · XLSX · JPG · PNG</span>
              </div>
            )}

            <button className="portal-btn p" disabled={busy} type="submit" style={{ width: "100%", justifyContent: "center" }}>
              <Icon name="upload" size={16} />
              <span>{busy ? "Uploading..." : "Upload Document"}</span>
            </button>
          </form>
        </div>

        <div className="portal-cd">
          <div className="portal-cd-hd">
            <div>
              <h3>Stored Documents</h3>
              <span className="portal-cd-sub">{records.length} files in library</span>
            </div>
          </div>

          {records.length ? (
            records.map((record: any) => (
              <div key={record.id} className="portal-li">
                <span className="portal-a">
                  <FileText size={16} />
                </span>
                <p>
                  <strong>{record.title}</strong>
                  <br />
                  <small>
                    {record.document_type} · {record.department || "Church-wide"} · {record.file_name}
                  </small>
                </p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button className="portal-btn sm" type="button" onClick={() => openSignedFile(record, false)}>
                    Preview
                  </button>
                  <button className="portal-btn sm" type="button" onClick={() => openSignedFile(record, true)}>
                    Download
                  </button>
                  <button
                    className="portal-btn sm"
                    type="button"
                    disabled={busy}
                    onClick={() => onDelete("documents", record.id, "Document deleted.")}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="portal-emp">
              <div className="portal-ico">
                <Library size={20} />
              </div>
              <h3>No documents yet</h3>
              <p>Upload your first policy, constitution, or guideline to create the library.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function HandoversView({ records, busy, onSave, onUpdate, onDelete }: any) {
  const [showForm, setShowForm] = useState(false);
  const [handover, setHandover] = useState({
    outgoing_leader_name: "",
    incoming_leader_name: "",
    department_or_role: "",
    outstanding_tasks: "",
    ongoing_projects: "",
    notes_and_recommendations: "",
    handover_date: new Date().toISOString().slice(0, 10),
    status: "Pending",
  });

  const submit = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (
      !handover.outgoing_leader_name.trim() ||
      !handover.incoming_leader_name.trim() ||
      !handover.department_or_role.trim()
    ) {
      return;
    }
    const saved = await onSave("handovers", handover, "Leadership handover saved.");
    if (saved) {
      setShowForm(false);
      setHandover({
        outgoing_leader_name: "",
        incoming_leader_name: "",
        department_or_role: "",
        outstanding_tasks: "",
        ongoing_projects: "",
        notes_and_recommendations: "",
        handover_date: new Date().toISOString().slice(0, 10),
        status: "Pending",
      });
    }
  };

  return (
    <>
      <div className="portal-hd">
        <div>
          <h1>Leadership Handover</h1>
          <p>Structured role transitions and preserved leadership history.</p>
        </div>
        <button type="button" className="portal-btn p" onClick={() => setShowForm(true)}>
          <Icon name="plus" size={16} />
          <span>Add Handover</span>
        </button>
      </div>

      {showForm && (
        <div className="portal-mo" onClick={() => setShowForm(false)}>
          <div className="portal-md" onClick={(e) => e.stopPropagation()}>
            <h2>Record Handover</h2>
            <form onSubmit={submit}>
              <div className="portal-fi">
                <label>Outgoing Leader</label>
                <input
                  value={handover.outgoing_leader_name}
                  onChange={(event) =>
                    setHandover({ ...handover, outgoing_leader_name: event.target.value })
                  }
                  required
                />
              </div>
              <div className="portal-fi">
                <label>Incoming Leader</label>
                <input
                  value={handover.incoming_leader_name}
                  onChange={(event) =>
                    setHandover({ ...handover, incoming_leader_name: event.target.value })
                  }
                  required
                />
              </div>
              <div className="portal-fi">
                <label>Department or Role</label>
                <input
                  value={handover.department_or_role}
                  onChange={(event) =>
                    setHandover({ ...handover, department_or_role: event.target.value })
                  }
                  placeholder="e.g. Choir Director"
                  required
                />
              </div>
              <div className="portal-fi">
                <label>Handover Date</label>
                <input
                  type="date"
                  value={handover.handover_date}
                  onChange={(event) => setHandover({ ...handover, handover_date: event.target.value })}
                />
              </div>
              <div className="portal-fi">
                <label>Outstanding Tasks</label>
                <textarea
                  value={handover.outstanding_tasks}
                  onChange={(event) =>
                    setHandover({ ...handover, outstanding_tasks: event.target.value })
                  }
                />
              </div>
              <div className="portal-fi">
                <label>Ongoing Projects</label>
                <textarea
                  value={handover.ongoing_projects}
                  onChange={(event) =>
                    setHandover({ ...handover, ongoing_projects: event.target.value })
                  }
                />
              </div>
              <div className="portal-fi">
                <label>Notes and Recommendations</label>
                <textarea
                  value={handover.notes_and_recommendations}
                  onChange={(event) =>
                    setHandover({ ...handover, notes_and_recommendations: event.target.value })
                  }
                />
              </div>
              <div className="portal-mf">
                <button type="button" className="portal-btn" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button className="portal-btn p" disabled={busy} type="submit">
                  {busy ? "Saving..." : "Save Handover"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="portal-cd">
        <div className="portal-cd-hd">
          <div>
            <h3>Transition Log</h3>
            <span className="portal-cd-sub">{records.length} recorded leadership transitions</span>
          </div>
        </div>

        {records.length ? (
          records.map((record: any) => (
            <div key={record.id} className="portal-li">
              <span className="portal-a">
                <UsersRound size={16} />
              </span>
              <p>
                <strong>{record.department_or_role}</strong>
                <br />
                <small>
                  {record.outgoing_leader_name} → {record.incoming_leader_name} · {record.handover_date}
                </small>
              </p>
              <span
                className={`portal-pill ${
                  record.status === "Completed" ? "ok" : record.status === "In Progress" ? "go" : ""
                }`}
              >
                {record.status}
              </span>
              <select
                value={record.status}
                disabled={busy}
                style={{ width: "auto", minWidth: 128, height: 34, fontSize: 13, flexShrink: 0 }}
                onChange={(event) =>
                  void onUpdate(
                    "handovers",
                    { id: record.id, status: event.target.value },
                    `Handover marked ${event.target.value}.`
                  )
                }
              >
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
              <button
                className="portal-btn sm"
                type="button"
                disabled={busy}
                onClick={() => onDelete("handovers", record.id, "Handover deleted.")}
              >
                Delete
              </button>
            </div>
          ))
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <UsersRound size={20} />
            </div>
            <h3>No handovers recorded</h3>
            <p>Preserve the first leadership transition here.</p>
            <button type="button" className="portal-btn p sm" onClick={() => setShowForm(true)}>
              Add Handover
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function WeeklyReportView({ records }: any) {
  return (
    <>
      <div className="portal-hd">
        <div>
          <h1>Saturday Weekly Report</h1>
          <p>Every-Saturday church operations snapshot.</p>
        </div>
        <Link href="/dashboard#reports" className="portal-btn">
          <Icon name="arrowLeft" size={16} />
          <span>Back to Reports</span>
        </Link>
      </div>

      <div className="portal-cd">
        <div className="portal-cd-hd">
          <div>
            <h3>Weekly Snapshots</h3>
            <span className="portal-cd-sub">{records.length} archived reports</span>
          </div>
          <span className="portal-cd-badge">Saturdays · 6:00 PM WAT</span>
        </div>

        {records.length ? (
          records.map((report: any) => (
            <div key={report.id} className="portal-li">
              <span className="portal-a" style={{ background: "var(--rd2)", color: "#7a5a12" }}>
                <Scale size={16} />
              </span>
              <p>
                <strong>
                  {report.week_start} to {report.week_end}
                </strong>
                <br />
                <small>
                  Members: {report.report_data?.newMembers || 0} · Visitors:{" "}
                  {report.report_data?.newVisitors || 0} · Attendance:{" "}
                  {report.report_data?.attendanceCount || 0}
                </small>
                <br />
                <small>
                  Income: ₦{Number(report.report_data?.income || 0).toLocaleString("en-NG")} · Expenses: ₦
                  {Number(report.report_data?.expenses || 0).toLocaleString("en-NG")}
                </small>
              </p>
              <span className="portal-pill ok">Archived</span>
            </div>
          ))
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <Scale size={20} />
            </div>
            <h3>No weekly reports yet</h3>
            <p>The next scheduled report will appear here after Saturday at 6:00 PM WAT.</p>
          </div>
        )}
      </div>
    </>
  );
}
