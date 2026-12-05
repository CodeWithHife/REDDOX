"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import "../portal-dashboard.css";

interface MemberItem {
  id: number;
  n: string;
  d: string;
  ph?: string;
}

interface QrScanItem {
  id: string;
  memberId?: number;
  name: string;
  dept?: string;
  time: string;
  device: string;
}

interface SessionItem {
  id: number;
  category?: string;
  n: string;
  d: string;
  time?: string;
  preacher?: string;
  notes?: string;
  p?: number[];
  qrScans?: QrScanItem[];
  visitors?: Array<Record<string, unknown>>;
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "GC"
  );
}

function CheckInContent() {
  const searchParams = useSearchParams();
  const sessionParam = searchParams.get("session") || "";
  const churchParam = searchParams.get("church") || "";
  const catParam = searchParams.get("cat") || "";
  const dateParam = searchParams.get("date") || "";

  const [churchName, setChurchName] = useState(churchParam || "Grace Chapel");
  const [sessionInfo, setSessionInfo] = useState<{
    id: string;
    category: string;
    title: string;
    date: string;
  }>({
    id: sessionParam || "live-service",
    category: catParam || "Sunday Celebration Service",
    title: catParam || "Sunday Celebration Service",
    date:
      dateParam ||
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
  });

  const [members, setMembers] = useState<MemberItem[]>([]);
  const [checkedMemberIds, setCheckedMemberIds] = useState<number[]>([]);
  const [checkedNames, setCheckedNames] = useState<string[]>([]);
  const [liveCount, setLiveCount] = useState<number>(0);

  const [mode, setMode] = useState<"member" | "visitor">("member");
  const [search, setSearch] = useState("");
  const [showManualForm, setShowManualForm] = useState(false);

  // Manual Member Check-In State
  const [manualName, setManualName] = useState("");
  const [manualDept, setManualDept] = useState("General / Sanctuary");
  const [manualPhone, setManualPhone] = useState("");

  // Visitor Check-In State
  const [visName, setVisName] = useState("");
  const [visPhone, setVisPhone] = useState("");
  const [visGender, setVisGender] = useState("Female");
  const [visDept, setVisDept] = useState("General");
  const [visInvitedBy, setVisInvitedBy] = useState("");
  const [visNotes, setVisNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState<{
    name: string;
    roleLabel: string;
    time: string;
    service: string;
    date: string;
  } | null>(null);

  // Hydrate from localStorage + /api/attendance
  useEffect(() => {
    if (typeof window === "undefined") return;

    let resolvedChurch = churchParam;
    try {
      const savedProfile = localStorage.getItem("reddox_church_profile");
      if (savedProfile && !resolvedChurch) {
        const parsed = JSON.parse(savedProfile);
        if (parsed?.churchName) resolvedChurch = parsed.churchName;
      }
    } catch {
      // ignore storage errors
    }
    if (resolvedChurch) setChurchName(resolvedChurch);

    let localSessions: SessionItem[] = [];
    try {
      const rawSessions = localStorage.getItem("reddox_sessions");
      if (rawSessions) localSessions = JSON.parse(rawSessions);
    } catch {
      localSessions = [];
    }

    let localMembers: MemberItem[] = [];
    try {
      const rawMembers = localStorage.getItem("reddox_members");
      if (rawMembers) localMembers = JSON.parse(rawMembers);
    } catch {
      localMembers = [];
    }
    if (localMembers.length > 0) {
      setMembers(localMembers);
    }

    const matchedSession =
      localSessions.find((s) => String(s.id) === String(sessionParam)) ||
      localSessions[0];

    if (matchedSession) {
      setSessionInfo({
        id: String(matchedSession.id),
        category:
          catParam || matchedSession.category || "Sunday Celebration Service",
        title: matchedSession.n || catParam || "Sunday Celebration Service",
        date: dateParam || matchedSession.d || "Today",
      });
      const existingScans = matchedSession.qrScans || [];
      const existingManual = matchedSession.p || [];
      const existingVis = matchedSession.visitors || [];
      setCheckedMemberIds(
        Array.from(
          new Set([
            ...existingScans
              .map((q) => q.memberId)
              .filter((id): id is number => typeof id === "number"),
            ...existingManual,
          ])
        )
      );
      setCheckedNames(existingScans.map((q) => q.name.toLowerCase()));
      setLiveCount(
        existingManual.length + existingScans.length + existingVis.length
      );
    }

    const activeId = matchedSession
      ? String(matchedSession.id)
      : sessionParam || "live-service";

    fetch(`/api/attendance?sessionId=${encodeURIComponent(activeId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.success) return;
        if (data.sessionMeta) {
          setChurchName(data.sessionMeta.churchName || resolvedChurch || "Grace Chapel");
          setSessionInfo({
            id: String(data.sessionMeta.sessionId || activeId),
            category:
              data.sessionMeta.category ||
              catParam ||
              "Sunday Celebration Service",
            title:
              data.sessionMeta.title ||
              catParam ||
              "Sunday Celebration Service",
            date: data.sessionMeta.date || dateParam || "Today",
          });
          if (
            Array.isArray(data.sessionMeta.members) &&
            data.sessionMeta.members.length > 0 &&
            localMembers.length === 0
          ) {
            setMembers(data.sessionMeta.members);
          }
        }
        if (Array.isArray(data.records)) {
          const remoteMemberIds = data.records
            .map((r: { memberId?: number }) => r.memberId)
            .filter((id: unknown): id is number => typeof id === "number");
          if (remoteMemberIds.length > 0) {
            setCheckedMemberIds((prev) =>
              Array.from(new Set([...prev, ...remoteMemberIds]))
            );
          }
          const remoteNames = data.records.map((r: { name: string }) =>
            r.name.toLowerCase()
          );
          if (remoteNames.length > 0) {
            setCheckedNames((prev) =>
              Array.from(new Set([...prev, ...remoteNames]))
            );
          }
          setLiveCount((prev) => Math.max(prev, data.records.length));
        }
      })
      .catch(() => {
        // Offline / local fallback already hydrated
      });
  }, [sessionParam, churchParam, catParam, dateParam]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members.slice(0, 18);
    return members.filter(
      (m) =>
        m.n.toLowerCase().includes(q) ||
        (m.d && m.d.toLowerCase().includes(q)) ||
        (m.ph && m.ph.toLowerCase().includes(q))
    );
  }, [members, search]);

  const persistLocalAndBroadcast = (payload: {
    mode: "member" | "visitor";
    memberId?: number;
    name: string;
    dept: string;
    phone?: string;
    gender?: string;
    invitedBy?: string;
    notes?: string;
    time: string;
  }) => {
    if (typeof window === "undefined") return;

    try {
      const rawSessions = localStorage.getItem("reddox_sessions");
      const sessions: SessionItem[] = rawSessions ? JSON.parse(rawSessions) : [];
      const targetIdNum = Number(sessionInfo.id);

      let idx = sessions.findIndex(
        (s) => String(s.id) === String(sessionInfo.id)
      );
      if (idx === -1 && sessions.length > 0 && !sessionParam) {
        idx = 0;
      }

      let targetSession: SessionItem;
      if (idx === -1) {
        targetSession = {
          id: Number.isFinite(targetIdNum) && targetIdNum > 0 ? targetIdNum : Date.now(),
          category: sessionInfo.category,
          n: sessionInfo.title,
          d: sessionInfo.date,
          time: "09:00 AM",
          p: [],
          qrScans: [],
          visitors: [],
        };
        sessions.unshift(targetSession);
      } else {
        targetSession = { ...sessions[idx] };
        sessions[idx] = targetSession;
      }

      if (payload.mode === "member") {
        const scans = Array.isArray(targetSession.qrScans)
          ? [...targetSession.qrScans]
          : [];
        const duplicateScan =
          payload.memberId !== undefined
            ? scans.some((q) => q.memberId === payload.memberId)
            : scans.some(
                (q) => q.name.toLowerCase() === payload.name.toLowerCase()
              );

        if (!duplicateScan) {
          scans.unshift({
            id: `qr-${Date.now()}`,
            memberId: payload.memberId,
            name: payload.name,
            dept: payload.dept,
            time: payload.time,
            device: "Live Check-In Link",
          });
        }
        targetSession.qrScans = scans;

        if (payload.memberId !== undefined) {
          const present = Array.isArray(targetSession.p) ? [...targetSession.p] : [];
          if (!present.includes(payload.memberId)) {
            present.push(payload.memberId);
          }
          targetSession.p = present;
        }
      } else {
        const visList = Array.isArray(targetSession.visitors)
          ? [...targetSession.visitors]
          : [];
        const newVis = {
          id: Date.now(),
          n: payload.name,
          ph: payload.phone || "—",
          g: payload.gender || "Female",
          w: payload.invitedBy || "Live Check-In Link",
          dept: payload.dept || "General",
          nt:
            payload.notes ||
            `First-time worshipper checked in at ${sessionInfo.category}`,
          tm: payload.time,
          d: sessionInfo.date,
          serviceCategory: sessionInfo.category,
          s: "New",
        };
        visList.unshift(newVis);
        targetSession.visitors = visList;

        const rawVisitors = localStorage.getItem("reddox_visitors");
        const visitors = rawVisitors ? JSON.parse(rawVisitors) : [];
        visitors.unshift(newVis);
        localStorage.setItem("reddox_visitors", JSON.stringify(visitors));

        const rawNotifs = localStorage.getItem("reddox_notifications");
        const notifs = rawNotifs ? JSON.parse(rawNotifs) : [];
        notifs.unshift({
          id: Date.now(),
          t: `Live check-in visitor: ${payload.name}`,
          w: "Just now",
          u: true,
        });
        localStorage.setItem("reddox_notifications", JSON.stringify(notifs));
      }

      localStorage.setItem("reddox_sessions", JSON.stringify(sessions));

      const rawActivity = localStorage.getItem("reddox_activity");
      const activity = rawActivity ? JSON.parse(rawActivity) : [];
      activity.unshift({
        t:
          payload.mode === "visitor"
            ? `${payload.name} checked in as first-time visitor (${sessionInfo.category})`
            : `${payload.name} checked in via Live Link (${sessionInfo.category})`,
        w: "Just now",
        i: getInitials(payload.name),
      });
      localStorage.setItem("reddox_activity", JSON.stringify(activity));

      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel("reddox_attendance_sync");
        bc.postMessage({ type: "attendance_updated", sessionId: sessionInfo.id });
        bc.close();
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const submitMemberCheckIn = async (member: {
    memberId?: number;
    name: string;
    dept: string;
    phone?: string;
  }) => {
    setErrorMsg("");
    setSubmitting(true);
    const timeFormatted = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    try {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionInfo.id,
          churchName,
          category: sessionInfo.category,
          title: sessionInfo.title,
          date: sessionInfo.date,
          mode: "member",
          memberId: member.memberId,
          name: member.name,
          dept: member.dept,
          phone: member.phone || "",
        }),
      });
    } catch {
      // Fall back smoothly to localStorage persistence
    }

    persistLocalAndBroadcast({
      mode: "member",
      memberId: member.memberId,
      name: member.name,
      dept: member.dept,
      phone: member.phone,
      time: timeFormatted,
    });

    if (member.memberId !== undefined) {
      setCheckedMemberIds((prev) =>
        Array.from(new Set([...prev, member.memberId as number]))
      );
    }
    setCheckedNames((prev) =>
      Array.from(new Set([...prev, member.name.toLowerCase()]))
    );
    setLiveCount((c) => c + 1);
    setSubmitting(false);

    setReceipt({
      name: member.name,
      roleLabel: `Member · ${member.dept}`,
      time: timeFormatted,
      service: sessionInfo.category,
      date: sessionInfo.date,
    });
  };

  const handleManualMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) {
      setErrorMsg("Please enter your full name to check in.");
      return;
    }
    await submitMemberCheckIn({
      name: manualName.trim(),
      dept: manualDept,
      phone: manualPhone.trim(),
    });
    setManualName("");
    setManualPhone("");
  };

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!visPhone.trim()) {
      setErrorMsg("Please enter a phone number so our welcome team can reach out.");
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    const timeFormatted = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    try {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionInfo.id,
          churchName,
          category: sessionInfo.category,
          title: sessionInfo.title,
          date: sessionInfo.date,
          mode: "visitor",
          name: visName.trim(),
          phone: visPhone.trim(),
          gender: visGender,
          dept: visDept,
          invitedBy: visInvitedBy.trim() || "Live Check-In Link",
          notes: visNotes.trim(),
        }),
      });
    } catch {
      // Local persistence still updates
    }

    persistLocalAndBroadcast({
      mode: "visitor",
      name: visName.trim(),
      phone: visPhone.trim(),
      gender: visGender,
      dept: visDept,
      invitedBy: visInvitedBy.trim() || "Live Check-In Link",
      notes: visNotes.trim(),
      time: timeFormatted,
    });

    const savedName = visName.trim();
    setLiveCount((c) => c + 1);
    setVisName("");
    setVisPhone("");
    setVisInvitedBy("");
    setVisNotes("");
    setSubmitting(false);

    setReceipt({
      name: savedName,
      roleLabel: "First-Time Visitor",
      time: timeFormatted,
      service: sessionInfo.category,
      date: sessionInfo.date,
    });
  };

  return (
    <div
      className="portal-root"
      style={{
        minHeight: "100dvh",
        padding: "24px 16px 48px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div className="portal-glow">
        <i />
        <i />
      </div>

      <div
        style={{
          width: "100%",
          maxWidth: 560,
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {/* Top Church & Live Session Header */}
        <div
          className="portal-cd"
          style={{
            margin: 0,
            padding: "20px 20px 18px",
            background: "rgba(255, 255, 255, 0.9)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 10,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 99,
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#047857",
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "#10b981",
                }}
              />
              <span>Live Attendance Check-In</span>
            </span>

            <span
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: "var(--bl)",
                background: "var(--bl2)",
                padding: "4px 10px",
                borderRadius: 99,
              }}
            >
              {liveCount} checked in
            </span>
          </div>

          <h1 style={{ fontSize: 22, margin: "0 0 4px" }}>{churchName}</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--mu)" }}>
            <strong style={{ color: "var(--tx)" }}>{sessionInfo.category}</strong> &middot;{" "}
            <span>{sessionInfo.date}</span>
          </p>
        </div>

        {/* Receipt State OR Active Check-In Form */}
        {receipt ? (
          <div
            className="portal-cd"
            style={{
              margin: 0,
              padding: "28px 22px",
              textAlign: "center",
              background: "#ffffff",
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "#e6f4ea",
                color: "#137333",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 14px",
              }}
            >
              <svg className="portal-i" viewBox="0 0 24 24" style={{ width: 28, height: 28 }}>
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <path d="M22 4 12 14.01l-3-3" />
              </svg>
            </div>

            <h2 style={{ margin: "0 0 6px", fontSize: 22 }}>Check-In Confirmed</h2>
            <p style={{ margin: "0 0 18px", color: "var(--mu)", fontSize: 14 }}>
              Welcome to worship, <strong style={{ color: "var(--tx)" }}>{receipt.name}</strong>. Your attendance has been recorded live.
            </p>

            <div
              style={{
                background: "#fffaf2",
                border: "1px solid var(--bd)",
                borderRadius: 14,
                padding: "14px 16px",
                textAlign: "left",
                fontSize: 13,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Status</span>
                <strong style={{ color: "var(--bl)" }}>{receipt.roleLabel}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Service</span>
                <strong>{receipt.service}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Date &amp; Time</span>
                <strong>
                  {receipt.date} &middot; {receipt.time}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                className="portal-btn p"
                style={{ flex: "1 1 180px", justifyContent: "center" }}
                onClick={() => setReceipt(null)}
              >
                Check In Another Person
              </button>
              <Link
                href="/portal#attendance"
                className="portal-btn"
                style={{ flex: "1 1 150px", justifyContent: "center" }}
              >
                View in Attendance
              </Link>
            </div>
          </div>
        ) : (
          <div
            className="portal-cd"
            style={{
              margin: 0,
              padding: "20px",
              background: "rgba(255, 255, 255, 0.92)",
            }}
          >
            {/* Mode Switcher */}
            <div className="portal-tabs-toggle" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className={`portal-tab-btn ${mode === "member" ? "active" : ""}`}
                onClick={() => {
                  setMode("member");
                  setErrorMsg("");
                }}
              >
                <span>Member Check-In</span>
              </button>
              <button
                type="button"
                className={`portal-tab-btn ${mode === "visitor" ? "active" : ""}`}
                onClick={() => {
                  setMode("visitor");
                  setErrorMsg("");
                }}
              >
                <span>First-Time Visitor</span>
              </button>
            </div>

            {errorMsg && (
              <div
                style={{
                  padding: "10px 12px",
                  marginBottom: 14,
                  borderRadius: 10,
                  background: "rgba(179, 38, 30, 0.08)",
                  border: "1px solid var(--er)",
                  color: "var(--er)",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {errorMsg}
              </div>
            )}

            {mode === "member" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {members.length > 0 && !showManualForm ? (
                  <>
                    <div className="portal-fi" style={{ marginBottom: 0 }}>
                      <label>Find Your Name</label>
                      <input
                        type="text"
                        placeholder="Search member name, department, or phone..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        maxHeight: 330,
                        overflowY: "auto",
                      }}
                    >
                      {filteredMembers.length > 0 ? (
                        filteredMembers.map((m) => {
                          const isDone =
                            checkedMemberIds.includes(m.id) ||
                            checkedNames.includes(m.n.toLowerCase());
                          return (
                            <div
                              key={m.id}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 10,
                                padding: "10px 12px",
                                borderRadius: 12,
                                border: "1px solid var(--bd)",
                                background: isDone ? "rgba(16, 185, 129, 0.06)" : "#ffffff",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                                <span
                                  style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: "50%",
                                    background: isDone ? "#e6f4ea" : "var(--bl2)",
                                    color: isDone ? "#137333" : "var(--bl)",
                                    display: "grid",
                                    placeItems: "center",
                                    fontSize: 12,
                                    fontWeight: 800,
                                    flexShrink: 0,
                                  }}
                                >
                                  {getInitials(m.n)}
                                </span>
                                <div style={{ minWidth: 0 }}>
                                  <div
                                    style={{
                                      fontSize: 13.5,
                                      fontWeight: 700,
                                      color: "var(--tx)",
                                      whiteSpace: "nowrap",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                    }}
                                  >
                                    {m.n}
                                  </div>
                                  <div style={{ fontSize: 11.5, color: "var(--mu)" }}>
                                    {m.d || "General"}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={isDone || submitting}
                                onClick={() =>
                                  submitMemberCheckIn({
                                    memberId: m.id,
                                    name: m.n,
                                    dept: m.d || "General",
                                    phone: m.ph,
                                  })
                                }
                                className={`portal-btn sm ${isDone ? "" : "p"}`}
                                style={
                                  isDone
                                    ? {
                                        background: "#e6f4ea",
                                        color: "#137333",
                                        borderColor: "#a7f3d0",
                                        cursor: "default",
                                      }
                                    : undefined
                                }
                              >
                                {isDone ? "Checked In" : "Check In"}
                              </button>
                            </div>
                          );
                        })
                      ) : (
                        <div style={{ textAlign: "center", padding: "18px 8px", color: "var(--mu)", fontSize: 13 }}>
                          No member matched &ldquo;{search}&rdquo;.
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="portal-btn sm"
                      style={{ alignSelf: "center" }}
                      onClick={() => setShowManualForm(true)}
                    >
                      Name not listed? Enter manually
                    </button>
                  </>
                ) : (
                  <form onSubmit={handleManualMemberSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div className="portal-fi" style={{ marginBottom: 0 }}>
                      <label>Your Full Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Sister Kelechi Okon"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                      />
                    </div>

                    <div className="portal-fi" style={{ marginBottom: 0 }}>
                      <label>Department / Unit</label>
                      <select
                        value={manualDept}
                        onChange={(e) => setManualDept(e.target.value)}
                      >
                        <option value="General / Sanctuary">General / Sanctuary</option>
                        <option value="Choir">Choir</option>
                        <option value="Ushering">Ushering</option>
                        <option value="Children">Children</option>
                        <option value="Media">Media</option>
                        <option value="Prayer">Prayer</option>
                      </select>
                    </div>

                    <div className="portal-fi" style={{ marginBottom: 0 }}>
                      <label>Phone Number (Optional)</label>
                      <input
                        type="tel"
                        placeholder="0803 123 4567"
                        value={manualPhone}
                        onChange={(e) => setManualPhone(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="portal-btn p"
                      style={{ width: "100%", justifyContent: "center", height: 44 }}
                    >
                      {submitting ? "Recording..." : "Confirm Member Check-In"}
                    </button>

                    {members.length > 0 && (
                      <button
                        type="button"
                        className="portal-btn sm"
                        style={{ alignSelf: "center" }}
                        onClick={() => setShowManualForm(false)}
                      >
                        Back to member search
                      </button>
                    )}
                  </form>
                )}
              </div>
            ) : (
              <form onSubmit={handleVisitorSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Brother David Adewale"
                    value={visName}
                    onChange={(e) => setVisName(e.target.value)}
                  />
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Phone / WhatsApp Number *</label>
                  <input
                    type="tel"
                    placeholder="0803 123 4567"
                    value={visPhone}
                    onChange={(e) => setVisPhone(e.target.value)}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="portal-fi" style={{ marginBottom: 0 }}>
                    <label>Gender</label>
                    <select value={visGender} onChange={(e) => setVisGender(e.target.value)}>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                    </select>
                  </div>
                  <div className="portal-fi" style={{ marginBottom: 0 }}>
                    <label>Interest</label>
                    <select value={visDept} onChange={(e) => setVisDept(e.target.value)}>
                      <option value="General">General</option>
                      <option value="Choir">Choir</option>
                      <option value="Ushering">Ushering</option>
                      <option value="Youth">Youth</option>
                      <option value="Media">Media</option>
                    </select>
                  </div>
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Invited By (Optional)</label>
                  <input
                    type="text"
                    placeholder="Friend name or social media"
                    value={visInvitedBy}
                    onChange={(e) => setVisInvitedBy(e.target.value)}
                  />
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Prayer Request / Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="How can we pray for you?"
                    value={visNotes}
                    onChange={(e) => setVisNotes(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="portal-btn p"
                  style={{ width: "100%", justifyContent: "center", height: 44 }}
                >
                  {submitting ? "Submitting..." : "Complete Visitor Check-In"}
                </button>
              </form>
            )}
          </div>
        )}

        <div style={{ textAlign: "center", fontSize: 12, color: "var(--mu)" }}>
          <Link href="/portal#attendance" style={{ color: "var(--bl)", fontWeight: 600 }}>
            &larr; Open Admin Attendance Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function MemberCheckInPage() {
  return (
    <Suspense
      fallback={
        <div
          className="portal-root"
          style={{
            minHeight: "100dvh",
            display: "grid",
            placeItems: "center",
            color: "var(--mu)",
          }}
        >
          Loading live attendance check-in...
        </div>
      }
    >
      <CheckInContent />
    </Suspense>
  );
}
