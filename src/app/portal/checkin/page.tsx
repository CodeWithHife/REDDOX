"use client";

import React, { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { formatNigerianPhone, isValidNigerianPhone } from "@/lib/phone";
import "../portal-dashboard.css";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function CheckInContent() {
  const searchParams = useSearchParams();
  const sessionParam = searchParams.get("eventId") || searchParams.get("session") || "";
  const churchParam = searchParams.get("church") || "";
  const catParam = searchParams.get("cat") || "";
  const dateParam = searchParams.get("date") || "";

  const [churchName, setChurchName] = useState(churchParam || "Church Workspace");
  const [sessionInfo, setSessionInfo] = useState<{
    id: string;
    category: string;
    title: string;
    date: string;
  }>({
    id: sessionParam,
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

  const [liveCount, setLiveCount] = useState<number>(0);
  const [mode, setMode] = useState<"member" | "visitor">("member");

  // Member Check-In Form State (visible immediately after scanning QR code)
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dept, setDept] = useState("General / Sanctuary");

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
  const [memberNotFound, setMemberNotFound] = useState(false);
  const [receipt, setReceipt] = useState<{
    name: string;
    roleLabel: string;
    time: string;
    service: string;
    date: string;
  } | null>(null);

  useEffect(() => {
    if (!sessionParam || !UUID_RE.test(sessionParam)) {
      setErrorMsg("Invalid or missing service QR code. Please scan an active service QR code from the church portal.");
      return;
    }

    let cancelled = false;
    fetch(`/api/attendance?eventId=${encodeURIComponent(sessionParam)}&public=1`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data?.success) {
          throw new Error(data?.error || "Could not load attendance session.");
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        if (data.sessionMeta) {
          setChurchName(data.sessionMeta.churchName || churchParam || "Church Workspace");
          setSessionInfo({
            id: String(data.sessionMeta.sessionId || sessionParam),
            category: data.sessionMeta.category || catParam || "Sunday Celebration Service",
            title: data.sessionMeta.title || catParam || "Sunday Celebration Service",
            date: data.sessionMeta.date || dateParam || "Today",
          });
        }
        if (typeof data.count === "number") {
          setLiveCount(data.count);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Could not load attendance session.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionParam, churchParam, catParam, dateParam]);

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionInfo.id || !UUID_RE.test(sessionInfo.id)) {
      setErrorMsg("Invalid attendance session. Please scan an active service QR code.");
      return;
    }
    if (!fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (phone.trim() && !isValidNigerianPhone(phone.trim())) {
      setErrorMsg("Please enter a valid Nigerian phone number (e.g. 0803 123 4567).");
      return;
    }
    const formattedPhone = phone.trim() ? formatNigerianPhone(phone.trim()) : "";

    setErrorMsg("");
    setMemberNotFound(false);
    setSubmitting(true);
    const timeFormatted = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const trimmedName = fullName.trim();

    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: sessionInfo.id,
          mode: "member",
          name: trimmedName,
          dept: dept || "General / Sanctuary",
          phone: formattedPhone,
          email: email.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result?.success) {
        if (result?.code === "MEMBER_NOT_FOUND") {
          setMemberNotFound(true);
        }
        throw new Error(result?.error || "Could not record attendance.");
      }

      if (!result.duplicate) {
        setLiveCount((c) => c + 1);
      }
      setFullName("");
      setPhone("");
      setEmail("");
      setReceipt({
        name: result?.member?.full_name || trimmedName,
        roleLabel: `Member · ${result?.member?.department || dept}`,
        time: timeFormatted,
        service: sessionInfo.category,
        date: sessionInfo.date,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error while checking in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionInfo.id || !UUID_RE.test(sessionInfo.id)) {
      setErrorMsg("Invalid attendance session. Please scan an active service QR code.");
      return;
    }
    if (!visName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!visPhone.trim()) {
      setErrorMsg("Please enter your phone number so our welcome team can connect.");
      return;
    }
    if (!isValidNigerianPhone(visPhone.trim())) {
      setErrorMsg("Please enter a valid Nigerian phone number (e.g. 0803 123 4567 or +234 803 123 4567).");
      return;
    }
    const formattedVisPhone = formatNigerianPhone(visPhone.trim());

    setErrorMsg("");
    setSubmitting(true);
    const timeFormatted = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: sessionInfo.id,
          mode: "visitor",
          name: visName.trim(),
          phone: formattedVisPhone,
          dateOfBirth: visDob || undefined,
          gender: visGender,
          dept: visDept,
          invitedBy: visInvitedBy.trim() || "QR Live Check-In",
          notes: visNotes.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "Could not record visitor check-in.");
      }

      const savedName = visName.trim();
      setLiveCount((c) => c + 1);
      setVisName("");
      setVisPhone("");
      setVisDob("");
      setVisInvitedBy("");
      setVisNotes("");
      setReceipt({
        name: savedName,
        roleLabel: "First-Time Visitor",
        time: timeFormatted,
        service: sessionInfo.category,
        date: sessionInfo.date,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Network error while checking in.");
    } finally {
      setSubmitting(false);
    }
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
                  setMemberNotFound(false);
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
                  setMemberNotFound(false);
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
                <div>{errorMsg}</div>
                {memberNotFound && (
                  <button
                    type="button"
                    onClick={() => {
                      if (fullName.trim() && !visName.trim()) setVisName(fullName.trim());
                      if (phone.trim() && !visPhone.trim()) setVisPhone(phone.trim());
                      if (dept && dept !== "General / Sanctuary") setVisDept(dept);
                      setMode("visitor");
                      setErrorMsg("");
                      setMemberNotFound(false);
                    }}
                    style={{
                      marginTop: 8,
                      padding: "6px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--er)",
                      background: "#ffffff",
                      color: "var(--er)",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Switch to First-Time Visitor
                  </button>
                )}
              </div>
            )}

            {mode === "member" ? (
              <form onSubmit={handleMemberSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="portal-fi" style={{ marginBottom: 0 }}>
                  <label>Full Name *</label>
                  <input
                    type="text"
                    placeholder="Enter your registered full name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setErrorMsg("");
                      setMemberNotFound(false);
                    }}
                    required
                  />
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
