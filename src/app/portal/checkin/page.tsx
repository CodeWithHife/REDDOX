"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import "../portal-dashboard.css";

interface MemberItem {
  id: number;
  n: string;
  d: string;
  ph?: string;
  e?: string;
}

interface QrScanItem {
  id: string;
  memberId?: number;
  name: string;
  dept?: string;
  phone?: string;
  email?: string;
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
  const [liveCount, setLiveCount] = useState<number>(0);
  const [mode, setMode] = useState<"member" | "visitor">("member");

  // Member Check-In Form State (visible immediately after scanning QR code)
  const [selectedMemberId, setSelectedMemberId] = useState<number | undefined>(
    undefined
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dept, setDept] = useState("General / Sanctuary");
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Visitor Form State
  const [visName, setVisName] = useState("");
  const [visPhone, setVisPhone] = useState("");
  const [visDob, setVisDob] = useState("");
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
    if (localMembers.length > 0) setMembers(localMembers);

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
      setLiveCount(
        (matchedSession.p?.length || 0) +
          (matchedSession.qrScans?.length || 0) +
          (matchedSession.visitors?.length || 0)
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
          setChurchName(
            data.sessionMeta.churchName || resolvedChurch || "Grace Chapel"
          );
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
          setLiveCount((prev) => Math.max(prev, data.records.length));
        }
      })
      .catch(() => {
        // Offline / local fallback already hydrated
      });
  }, [sessionParam, churchParam, catParam, dateParam]);

  const matchingSuggestions = useMemo(() => {
    const q = fullName.trim().toLowerCase();
    if (!q || members.length === 0) return [];
    return members
      .filter(
        (m) =>
          m.n.toLowerCase().includes(q) ||
          (m.ph && m.ph.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [members, fullName]);

  const persistLocalAndBroadcast = (payload: {
    mode: "member" | "visitor";
    memberId?: number;
    name: string;
    dept: string;
    phone?: string;
    email?: string;
    gender?: string;
    dob?: string;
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
          id:
            Number.isFinite(targetIdNum) && targetIdNum > 0
              ? targetIdNum
              : Date.now(),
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
            phone: payload.phone,
            email: payload.email,
            time: payload.time,
            device: "QR Live Check-In",
          });
        }
        targetSession.qrScans = scans;
      } else {
        const visList = Array.isArray(targetSession.visitors)
          ? [...targetSession.visitors]
          : [];
        const newVis = {
          id: Date.now(),
          n: payload.name,
          ph: payload.phone || "—",
          dob: payload.dob || "",
          g: payload.gender || "Female",
          w: payload.invitedBy || "QR Live Check-In",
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
          t: `Live QR check-in visitor: ${payload.name}`,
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
            : `${payload.name} checked in via QR form (${sessionInfo.category})`,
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

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    setErrorMsg("");
    setSubmitting(true);
    const timeFormatted = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const trimmedName = fullName.trim();
    const matchedMember =
      members.find((m) => m.id === selectedMemberId) ||
      members.find((m) => m.n.toLowerCase() === trimmedName.toLowerCase());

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
          memberId: matchedMember?.id,
          name: trimmedName,
          dept: dept || matchedMember?.d || "General / Sanctuary",
          phone: phone.trim() || matchedMember?.ph || "",
          email: email.trim(),
        }),
      });
    } catch {
      // Fallback safely to local persistence
    }

    persistLocalAndBroadcast({
      mode: "member",
      memberId: matchedMember?.id,
      name: trimmedName,
      dept: dept || matchedMember?.d || "General / Sanctuary",
      phone: phone.trim() || matchedMember?.ph,
      email: email.trim(),
      time: timeFormatted,
    });

    setLiveCount((c) => c + 1);
    setSelectedMemberId(undefined);
    setFullName("");
    setPhone("");
    setEmail("");
    setSubmitting(false);

    setReceipt({
      name: trimmedName,
      roleLabel: `Member · ${dept}`,
      time: timeFormatted,
      service: sessionInfo.category,
      date: sessionInfo.date,
    });
  };

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!visPhone.trim()) {
      setErrorMsg("Please enter your phone number so our welcome team can connect.");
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
          dateOfBirth: visDob || undefined,
          gender: visGender,
          dept: visDept,
          invitedBy: visInvitedBy.trim() || "QR Live Check-In",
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
      dob: visDob || undefined,
      gender: visGender,
      dept: visDept,
      invitedBy: visInvitedBy.trim() || "QR Live Check-In",
      notes: visNotes.trim(),
      time: timeFormatted,
    });

    const savedName = visName.trim();
    setLiveCount((c) => c + 1);
    setVisName("");
    setVisPhone("");
    setVisDob("");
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
          maxWidth: 520,
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {/* Top Card: REDDOX Brand Logo + Active Service */}
        <div
          className="portal-cd"
          style={{
            margin: 0,
            padding: "20px",
            background: "rgba(255, 255, 255, 0.94)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 14,
              paddingBottom: 12,
              borderBottom: "1px solid rgba(232, 217, 191, 0.65)",
            }}
          >
            {/* REDDOX Brand Mark */}
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="portal-logo-box">
                <Image
                  src="/logo.png"
                  alt="REDDOX"
                  width={26}
                  height={26}
                  className="logo-img"
                  priority
                />
              </span>
              <span className="portal-brand-text" style={{ fontSize: 17 }}>
                RED<span className="portal-brand-dox">DOX</span>
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
                <span>Live Check-In</span>
              </span>

              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--bl)",
                  background: "var(--bl2)",
                  padding: "4px 10px",
                  borderRadius: 99,
                }}
              >
                {liveCount} recorded
              </span>
            </div>
          </div>

          <h1 style={{ fontSize: 22, margin: "0 0 4px" }}>{churchName}</h1>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--mu)" }}>
            <strong style={{ color: "var(--tx)" }}>{sessionInfo.category}</strong> &middot;{" "}
            <span>{sessionInfo.date}</span>
          </p>
        </div>

        {/* Confirmation Screen OR Attendance Form */}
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

            <h2 style={{ margin: "0 0 6px", fontSize: 22 }}>Attendance Confirmed</h2>
            <p style={{ margin: "0 0 18px", color: "var(--mu)", fontSize: 14 }}>
              Welcome to worship, <strong style={{ color: "var(--tx)" }}>{receipt.name}</strong>.
            </p>

            <div
              style={{
                background: "#fffaf2",
                border: "1px solid var(--bd)",
                borderRadius: 14,
                padding: "14px 16px",
                textAlign: "left",
                fontSize: 13.5,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Church</span>
                <strong style={{ color: "var(--tx)", textAlign: "right" }}>{churchName}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Service</span>
                <strong style={{ color: "var(--tx)", textAlign: "right" }}>{receipt.service}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Date</span>
                <strong style={{ color: "var(--tx)" }}>{receipt.date}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Attendance</span>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: 99,
                    background: "#e6f4ea",
                    color: "#137333",
                    fontWeight: 700,
                    fontSize: 12,
                  }}
                >
                  Present
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ color: "var(--mu)" }}>Time</span>
                <strong style={{ color: "var(--bl)" }}>{receipt.time}</strong>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
              <button
                type="button"
                className="portal-btn p"
                style={{ width: "100%", height: 46, justifyContent: "center", cursor: "default" }}
              >
                <svg className="portal-i" viewBox="0 0 24 24" style={{ width: 18, height: 18 }}>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M22 4 12 14.01l-3-3" />
                </svg>
                <span>You are all checked in</span>
              </button>

              <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--tx)", fontWeight: 600 }}>
                Thank you for worshipping with us today. God bless you!
              </p>
            </div>
          </div>
        ) : (
          <div
            className="portal-cd"
            style={{
              margin: 0,
              padding: "20px",
              background: "rgba(255, 255, 255, 0.94)",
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
              <form onSubmit={handleMemberSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="portal-fi" style={{ marginBottom: 0, position: "relative" }}>
                  <label>Full Name *</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onFocus={() => setShowSuggestions(true)}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setSelectedMemberId(undefined);
                      setShowSuggestions(true);
                      setErrorMsg("");
                    }}
                    required
                  />
                  {showSuggestions && matchingSuggestions.length > 0 && (
                    <div
                      style={{
                        marginTop: 6,
                        border: "1px solid var(--bd)",
                        borderRadius: 10,
                        background: "#ffffff",
                        boxShadow: "0 8px 20px rgba(43, 32, 21, 0.08)",
                        overflow: "hidden",
                      }}
                    >
                      {matchingSuggestions.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedMemberId(m.id);
                            setFullName(m.n);
                            if (m.d) setDept(m.d);
                            if (m.ph && m.ph !== "—") setPhone(m.ph);
                            if (m.e && m.e !== "—") setEmail(m.e);
                            setShowSuggestions(false);
                          }}
                          style={{
                            width: "100%",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "8px 12px",
                            border: 0,
                            borderBottom: "1px solid rgba(232, 217, 191, 0.45)",
                            background: "#ffffff",
                            textAlign: "left",
                            cursor: "pointer",
                            fontSize: 13,
                          }}
                        >
                          <strong style={{ color: "var(--tx)" }}>{m.n}</strong>
                          <span style={{ fontSize: 11.5, color: "var(--mu)" }}>{m.d}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    placeholder="e.g. 0803 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Department / Ministry Unit</label>
                  <select value={dept} onChange={(e) => setDept(e.target.value)}>
                    <option value="General / Sanctuary">General / Sanctuary</option>
                    <option value="Choir">Choir</option>
                    <option value="Ushering">Ushering</option>
                    <option value="Children">Children</option>
                    <option value="Media">Media</option>
                    <option value="Prayer">Prayer</option>
                    <option value="Youth">Youth</option>
                  </select>
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Email Address (Optional)</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="portal-btn p"
                  style={{ width: "100%", justifyContent: "center", height: 46, marginTop: 4 }}
                >
                  {submitting ? "Submitting Attendance..." : "Submit Attendance"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVisitorSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Full Name *</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={visName}
                    onChange={(e) => {
                      setVisName(e.target.value);
                      setErrorMsg("");
                    }}
                    required
                  />
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Phone / WhatsApp Number *</label>
                  <input
                    type="tel"
                    placeholder="0803 123 4567"
                    value={visPhone}
                    onChange={(e) => {
                      setVisPhone(e.target.value);
                      setErrorMsg("");
                    }}
                    required
                  />
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Date of Birth (Optional)</label>
                  <input
                    type="date"
                    value={visDob}
                    onChange={(e) => setVisDob(e.target.value)}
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
                    placeholder="Friend name or outreach"
                    value={visInvitedBy}
                    onChange={(e) => setVisInvitedBy(e.target.value)}
                  />
                </div>

                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Prayer Request / Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="How can we pray with you today?"
                    value={visNotes}
                    onChange={(e) => setVisNotes(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="portal-btn p"
                  style={{ width: "100%", justifyContent: "center", height: 46, marginTop: 4 }}
                >
                  {submitting ? "Submitting Attendance..." : "Submit Visitor Attendance"}
                </button>
              </form>
            )}
          </div>
        )}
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
