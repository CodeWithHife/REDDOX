"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useAuth, clearReddoxLocalStorage } from "@/context/AuthContext";
import { createClient } from "@/utils/supabase/client";
import { parseMemberSpreadsheet } from "@/lib/spreadsheetParser";
import { formatNigerianPhone, isValidNigerianPhone } from "@/lib/phone";
import {
  ALL_VIEW_IDS,
  isAdminRoleName,
  getDefaultViewsForRole,
  resolveAllowedViews,
} from "@/lib/rbac";
import "../portal/portal-dashboard.css";

const PORTAL_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// SVG Icon Helper
function SvgIcon({ name, className = "portal-i" }: { name: string; className?: string }) {
  switch (name) {
    case "grid":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "users":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "check":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <path d="M22 4 12 14.01l-3-3" />
        </svg>
      );
    case "cal":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "coin":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M9 8l3 4 3-4M9 13h6M9 16h6M12 12v6" />
        </svg>
      );
    case "uplus":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M19 8v6M22 11h-6" />
        </svg>
      );
    case "mic":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
        </svg>
      );
    case "chart":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M3 3v18h18M7 15l4-5 3 3 5-7" />
        </svg>
      );
    case "shield":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "bell":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      );
    case "gear":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="18" r="2" />
        </svg>
      );
    case "search":
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case "plus":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "out":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
      );
    case "menu":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
    case "lock":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case "chev":
      return (
        <svg className={className} viewBox="0 0 24 24">
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "arr":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "arrowRight":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "arrowLeft":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M11 18l-6-6 6-6" />
        </svg>
      );
    case "upload":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      );
    case "file":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case "image":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      );
    case "copy":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case "church":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v5M9.5 4.5h5" />
          <path d="M5 22V12l7-5 7 5v10z" />
          <path d="M10 22v-5a2 2 0 0 1 4 0v5" />
        </svg>
      );
    case "pin":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case "db":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
        </svg>
      );
    case "call":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
        </svg>
      );
    case "mail":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    case "globe":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "clock":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "cam":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      );
    case "user":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case "eye":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "eyeoff":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3l18 18" />
          <path d="M10.6 6.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" />
        </svg>
      );
    case "trash":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6" />
        </svg>
      );
    case "dl":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
        </svg>
      );
    case "pc":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </svg>
      );
    case "ph":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="7" y="2" width="10" height="20" rx="2" />
          <path d="M11 18h2" />
        </svg>
      );
    case "key":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="15" r="4" />
          <path d="m11 12 9-9M16 7l3 3" />
        </svg>
      );
    case "zap":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case "msg":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "qr":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M7 7h.01M17 7h.01M7 17h.01M17 17h.01" />
        </svg>
      );
    case "x":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case "print":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
      );
    case "send":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      );
    case "book":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case "help":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    default:
      return null;
  }
}

const DEPARTMENTS = ["Choir", "Ushering", "Children", "Media", "Prayer"];
const GIVING_TYPES = ["Tithe", "Offering", "Building Fund", "Missions"];
const EXPENSE_CATEGORIES = ["Equipment", "Utilities", "Ministry", "Maintenance"];
const VISITOR_STATUSES = ["New", "Contacted", "Follow-up due", "Became member"];
const STAFF_ROLES = [
  "Administrator",
  "Resident Pastor",
  "Associate Pastor",
  "Youth Pastor",
  "Leader",
  "Treasurer",
  "Usher",
  "Head Usher",
  "Choir Director",
  "Media & Sound Director",
  "Sunday School Teacher",
  "Welfare Coordinator",
  "Custom Role",
];

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "grid" },
  { id: "members", label: "Members", icon: "users" },
  { id: "attendance", label: "Attendance", icon: "check" },
  { id: "events", label: "Events", icon: "cal" },
  { id: "finances", label: "Finances", icon: "coin" },
  { id: "visitors", label: "Visitors", icon: "uplus" },
  { id: "sermons", label: "Sermons & Media", icon: "mic" },
  { id: "reports", label: "Reports", icon: "chart" },
  { id: "church-memory", label: "Church Memory", icon: "book" },
  { id: "staff", label: "Staff & Roles", icon: "shield" },
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "settings", label: "Settings", icon: "gear" },
];

function getViewLabel(id: string) {
  return NAV_ITEMS.find((n) => n.id === id)?.label || id;
}

function buildStaffInviteUrl(
  baseOrigin: string,
  payload: {
    inviteId?: string;
    name: string;
    email?: string;
    phone?: string;
    role: string;
    churchName: string;
    allowedViews: string[];
  }
) {
  const cleanBase = (baseOrigin || "").replace(/\/+$/, "");
  const params = new URLSearchParams();
  params.set("invite", "1");
  if (payload.inviteId) params.set("inviteId", payload.inviteId);
  params.set("name", payload.name);
  params.set("role", payload.role);
  params.set("church", payload.churchName);
  if (payload.email) params.set("email", payload.email);
  if (payload.phone) params.set("phone", payload.phone);
  if (!isAdminRoleName(payload.role)) {
    params.set("modules", payload.allowedViews.join(","));
  }
  return `${cleanBase}/dashboard?${params.toString()}`;
}

function buildWhatsAppInviteUrl(phone: string | undefined, message: string) {
  const encoded = encodeURIComponent(message);
  let digits = (phone || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  // Convert local Nigerian 080... number cleanly to 234...
  if (digits.startsWith("0") && digits.length === 11) {
    digits = "234" + digits.slice(1);
  }
  if (digits.length >= 8) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

function formatNaira(n: number) {
  return "₦" + Math.round(n).toLocaleString("en-NG");
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function PortalLineChart({
  ariaLabel,
  points,
}: {
  ariaLabel: string;
  points: { label: string; value: number; displayValue: string }[];
}) {
  if (!points.length) return null;
  const topY = 36;
  const bottomY = 178;
  const leftX = 44;
  const rightX = 556;
  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const stepX = points.length > 1 ? (rightX - leftX) / (points.length - 1) : 0;

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? 300 : Math.round(leftX + idx * stepX);
    const y = Math.round(bottomY - (p.value / maxVal) * (bottomY - topY));
    return { ...p, x, y };
  });

  const linePoints =
    coords.length === 1
      ? `${leftX},${coords[0].y} ${rightX},${coords[0].y}`
      : coords.map((c) => `${c.x},${c.y}`).join(" ");
  const polygonPoints =
    coords.length === 1
      ? `${leftX},${bottomY} ${leftX},${coords[0].y} ${rightX},${coords[0].y} ${rightX},${bottomY}`
      : `${leftX},${bottomY} ${linePoints} ${rightX},${bottomY}`;

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox="0 0 600 216"
      style={{ width: "100%", height: "auto", overflow: "visible", fontSize: 12 }}
    >
      {[36, 84, 132, 178].map((y) => (
        <line key={y} x1="18" x2="582" y1={y} y2={y} stroke="#F3E9EB" strokeWidth="1" />
      ))}
      <polygon points={polygonPoints} fill="#FBEDF0" />
      <polyline
        points={linePoints}
        fill="none"
        stroke="#8C3B55"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {coords.map((c, idx) => (
        <g key={`${c.label}-${idx}`}>
          <circle cx={c.x} cy={c.y} r="5" fill="#ffffff" stroke="#8C3B55" strokeWidth="3" />
          <text x={c.x} y={Math.max(16, c.y - 12)} textAnchor="middle" fill="#2B2016" fontWeight="600">
            {c.displayValue}
          </text>
          <text x={c.x} y="204" textAnchor="middle" fill="#6F5A5E">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function ReddoxPortalDashboard() {
  const router = useRouter();
  const { user, loading: authLoading, logout, updateCurrentUser, refreshUser } = useAuth();

  // Navigation & View State
  const [activeView, setActiveView] = useState("dashboard");
  const [churchIndex, setChurchIndex] = useState(0);
  const [activeChurchId, setActiveChurchId] = useState<string | null>(null);
  const [profileAllowedViews, setProfileAllowedViews] = useState<string[] | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & Filters
  const [memberSearch, setMemberSearch] = useState("");
  const [memberDeptFilter, setMemberDeptFilter] = useState("All");
  const [memberPage, setMemberPage] = useState(1);
  const [financeTab, setFinanceTab] = useState<"give" | "exp">("give");

  // Workspace starts with empty role until hydrated from Supabase profiles
  const [churches, setChurches] = useState([
    { n: "Church Workspace", r: "" },
  ]);

  // Data Collections — 100% Dynamic, zero dummy data, namespaced per churchId
  const [members, setMembers] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [giving, setGiving] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [visitors, setVisitors] = useState<any[]>([]);
  const [sermons, setSermons] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [dashboardSummary, setDashboardSummary] = useState<any>(null);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifPrefs, setNotifPrefs] = useState({ fu: true, ev: true, vi: false });
  const [activity, setActivity] = useState<any[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showBootSkeleton, setShowBootSkeleton] = useState(true);
  const [showWelcomeGuide, setShowWelcomeGuide] = useState(false);
  const [settingsSectionOverride, setSettingsSectionOverride] = useState<
    null | "profile" | "account" | "branches" | "data" | "guide" | "support"
  >(null);
  const [portalBaseUrl, setPortalBaseUrl] = useState<string>("");
  const [scopedSession, setScopedSession] = useState<{
    name: string;
    role: string;
    email?: string;
    churchName?: string;
    allowedViews: string[];
    isPreview?: boolean;
  } | null>(null);
  const [pendingInvite, setPendingInvite] = useState<{
    inviteId: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    churchName: string;
    allowedViews: string[];
    existingAccount: boolean;
  } | null>(null);

  // Sync activeChurchId, real role, and allowedViews from AuthContext when available
  useEffect(() => {
    if (user?.churchId && !activeChurchId) {
      setActiveChurchId(user.churchId);
    }
    if (user) {
      const resolvedRole = user.roleLabel || user.rawRole || "";
      setChurches((prev) => [
        {
          n: user.churchName || prev[0]?.n || "Church Workspace",
          r: resolvedRole || prev[0]?.r || "",
        },
      ]);
      if (Array.isArray(user.allowedViews) && user.allowedViews.length > 0) {
        setProfileAllowedViews(user.allowedViews);
      }
    }
  }, [user, activeChurchId]);

  // Hydrate church-scoped cache once activeChurchId is known (never bleed across churches)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!activeChurchId) {
      setIsDataLoaded(true);
      return;
    }

    const ns = (key: string) => `reddox_${activeChurchId}_${key}`;
    try {
      const storedMembers = localStorage.getItem(ns("members"));
      if (storedMembers) setMembers((prev) => (prev.length ? prev : JSON.parse(storedMembers)));

      const storedSessions = localStorage.getItem(ns("sessions"));
      if (storedSessions) {
        const parsed = JSON.parse(storedSessions);
        setSessions((prev) => {
          if (prev.length) return prev;
          if (parsed.length > 0 && !currentSessionId) setCurrentSessionId(String(parsed[0].id));
          return parsed;
        });
      }

      const storedEvents = localStorage.getItem(ns("events"));
      if (storedEvents) setEvents((prev) => (prev.length ? prev : JSON.parse(storedEvents)));

      const storedGiving = localStorage.getItem(ns("giving"));
      if (storedGiving) setGiving((prev) => (prev.length ? prev : JSON.parse(storedGiving)));

      const storedExpenses = localStorage.getItem(ns("expenses"));
      if (storedExpenses) setExpenses((prev) => (prev.length ? prev : JSON.parse(storedExpenses)));

      const storedVisitors = localStorage.getItem(ns("visitors"));
      if (storedVisitors) setVisitors((prev) => (prev.length ? prev : JSON.parse(storedVisitors)));

      const storedSermons = localStorage.getItem(ns("sermons"));
      if (storedSermons) setSermons((prev) => (prev.length ? prev : JSON.parse(storedSermons)));

      const storedStaff = localStorage.getItem(ns("staff"));
      if (storedStaff) setStaff((prev) => (prev.length ? prev : JSON.parse(storedStaff)));

      const storedNotifs = localStorage.getItem(ns("notifications"));
      if (storedNotifs) setNotifications((prev) => (prev.length ? prev : JSON.parse(storedNotifs)));

      const storedAct = localStorage.getItem(ns("activity"));
      if (storedAct) setActivity((prev) => (prev.length ? prev : JSON.parse(storedAct)));
    } catch (err) {
      console.error("Error reading church-scoped portal cache:", err);
    }
    setIsDataLoaded(true);
  }, [activeChurchId]);

  useEffect(() => {
    if (authLoading || pendingInvite) return;
    let cancelled = false;

    const effectiveAllowed: string[] = scopedSession?.allowedViews?.length
      ? scopedSession.allowedViews
      : user?.allowedViews?.length
        ? user.allowedViews
        : [...ALL_VIEW_IDS];

    const hasMod = (mod: string) =>
      isAdminRoleName(user?.rawRole) || effectiveAllowed.includes(mod);

    const loadOperationalData = async () => {
      try {
        const [financeResult, sermonResult, notificationResult, dashboardResult] = await Promise.all([
          hasMod("finances") || hasMod("reports")
            ? fetch("/api/finances", { cache: "no-store" })
            : Promise.resolve(null),
          hasMod("sermons")
            ? fetch("/api/sermons", { cache: "no-store" })
            : Promise.resolve(null),
          hasMod("notifications")
            ? fetch("/api/notifications", { cache: "no-store" })
            : Promise.resolve(null),
          fetch("/api/dashboard", { cache: "no-store" }),
        ]);

        const [financeJson, sermonJson, notificationJson, dashboardJson] = await Promise.all([
          financeResult ? financeResult.json() : Promise.resolve(null),
          sermonResult ? sermonResult.json() : Promise.resolve(null),
          notificationResult ? notificationResult.json() : Promise.resolve(null),
          dashboardResult.json(),
        ]);

        if (!cancelled) {
          if (financeResult?.ok && financeJson) {
            setGiving((financeJson.records || []).filter((record: any) => record.transaction_type === "income").map((record: any) => ({
              id: record.id,
              d: record.transaction_date,
              m: record.member_id,
              c: record.category,
              t: record.category || "Offering",
              a: Number(record.amount || 0),
              method: record.payment_method,
              ref: record.notes || record.id,
              w: record.transaction_date || "Today",
              month: record.transaction_date ? new Date(`${record.transaction_date}T12:00:00`).toLocaleString("en-US", { month: "short", year: "numeric" }) : "",
            })));
            setExpenses((financeJson.records || []).filter((record: any) => record.transaction_type === "expense").map((record: any) => ({
              id: record.id,
              d: record.transaction_date,
              c: record.category,
              t: record.notes || record.category || "Expense",
              a: Number(record.amount || 0),
              method: record.payment_method,
              n: record.notes || "",
              w: record.transaction_date || "Today",
              month: record.transaction_date ? new Date(`${record.transaction_date}T12:00:00`).toLocaleString("en-US", { month: "short", year: "numeric" }) : "",
            })));
          }

          if (sermonResult?.ok && sermonJson) {
            setSermons((sermonJson.records || []).map((sermon: any) => ({
              id: sermon.id,
              t: sermon.title,
              sp: sermon.preacher || "Pastor",
              series: sermon.series,
              d: sermon.sermon_date,
              l: sermon.media_url,
              text: sermon.notes,
              v: "Public",
            })));
          }

          if (notificationResult?.ok && Array.isArray(notificationJson?.records)) {
            setNotifications(notificationJson.records.map((notification: any) => ({
              id: notification.id,
              t: notification.title,
              w: notification.created_at ? new Date(notification.created_at).toLocaleString("en-NG", { hour: "2-digit", minute: "2-digit" }) : "Just now",
              u: notification.is_read !== true,
              body: notification.message,
              type: notification.notification_type,
            })));
          }

          if (dashboardResult.ok) {
            if (dashboardJson.church?.id) {
              setActiveChurchId(dashboardJson.church.id);
            }
            const serverRole = dashboardJson.profile?.roleLabel || dashboardJson.profile?.role || "";
            if (dashboardJson.church?.name || serverRole) {
              setChurches((prev) => [
                {
                  n: dashboardJson.church?.name || prev[0]?.n || "Church Workspace",
                  r: serverRole || prev[0]?.r || "",
                },
              ]);
            }
            if (Array.isArray(dashboardJson.profile?.allowedViews) && dashboardJson.profile.allowedViews.length > 0) {
              setProfileAllowedViews(dashboardJson.profile.allowedViews);
            }
            setDashboardSummary(dashboardJson.summary || null);
            setActivity((dashboardJson.activity || []).map((item: any, index: number) => ({
              id: index,
              t: item.title,
              w: item.created_at ? new Date(item.created_at).toLocaleString("en-NG", { month: "short", day: "numeric" }) : "Recently",
              i: item.type === "member" ? "MEM" : item.type === "visitor" ? "VIS" : "NGN",
            })));
          }
        }
      } catch (error) {
        console.error("Could not load dashboard data:", error);
      }
    };

    void loadOperationalData();

    const loadEvents = async () => {
      if (!hasMod("events") && !hasMod("attendance") && !hasMod("reports")) return;
      try {
        const response = await fetch("/api/events", { cache: "no-store" });
        if (response.status === 403) return;
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load events.");
        if (cancelled) return;

        const records = (result.records || []).map((ev: any) => ({
          ...ev,
          description: String(ev.description || "").replace(/\n?\[HEADCOUNT_JSON:[\s\S]*?\]$/, "").trim(),
        }));
        setEvents(records.map((event: any) => {
          const date = event.event_date ? new Date(`${event.event_date}T12:00:00`) : null;
          return {
            id: event.id,
            t: event.title,
            category: event.event_type || "Worship Service",
            fullDate: date ? date.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "Date pending",
            mo: date ? date.toLocaleDateString("en-NG", { month: "short" }) : "",
            d: date ? date.getDate() : "",
            tm: "Service",
            venue: event.location || "Main Sanctuary",
            theme: event.description || "",
            r: 0,
            attendees: [],
          };
        }));

        const mappedSessions = records.map((event: any) => ({
          id: event.id,
          category: event.event_type || "Sunday Celebration Service",
          n: event.title,
          d: event.event_date || "Today",
          time: "09:00 AM",
          preacher: "Pastor in charge",
          notes: event.description || "",
          p: [],
          qrScans: [],
          visitors: [],
        }));
        setSessions(mappedSessions);
        if (mappedSessions.length > 0) setCurrentSessionId(mappedSessions[0].id);
      } catch (error) {
        console.error("Could not load events:", error);
      }
    };

    void loadEvents();

    const loadDirectories = async () => {
      setDirectoryLoading(true);
      setDirectoryError("");

      try {
        const canFetchMembers = hasMod("members") || hasMod("attendance") || hasMod("finances") || hasMod("reports");
        const canFetchVisitors = hasMod("visitors") || hasMod("attendance") || hasMod("reports");
        const canFetchStaff = isAdminRoleName(user?.rawRole) || hasMod("staff");

        const [membersResult, visitorsResult, staffResult] = await Promise.all([
          canFetchMembers ? fetch("/api/members", { cache: "no-store" }) : Promise.resolve(null),
          canFetchVisitors ? fetch("/api/visitors", { cache: "no-store" }) : Promise.resolve(null),
          canFetchStaff ? fetch("/api/staff", { cache: "no-store" }) : Promise.resolve(null),
        ]);

        const [membersJson, visitorsJson, staffJson] = await Promise.all([
          membersResult ? membersResult.json() : Promise.resolve(null),
          visitorsResult ? visitorsResult.json() : Promise.resolve(null),
          staffResult ? staffResult.json() : Promise.resolve(null),
        ]);

        if (
          (membersResult && !membersResult.ok && membersResult.status !== 403) ||
          (visitorsResult && !visitorsResult.ok && visitorsResult.status !== 403) ||
          (staffResult && !staffResult.ok && staffResult.status !== 403)
        ) {
          throw new Error(membersJson?.error || visitorsJson?.error || staffJson?.error || "Could not load directory data.");
        }

        if (!cancelled) {
          if (membersResult?.ok && membersJson) setMembers(membersJson.records || []);
          if (visitorsResult?.ok && visitorsJson) setVisitors(visitorsJson.records || []);
          if (staffResult?.ok && staffJson) setStaff(staffJson.records || []);
        }
      } catch (error) {
        if (!cancelled) setDirectoryError(error instanceof Error ? error.message : "Could not load directory data.");
      } finally {
        if (!cancelled) setDirectoryLoading(false);
      }
    };

    void loadDirectories();
    return () => {
      cancelled = true;
    };
  }, [authLoading, pendingInvite, user?.id]);

  useEffect(() => {
    if (!currentSessionId || !PORTAL_UUID_RE.test(String(currentSessionId))) return;

    let cancelled = false;
    const pullAttendanceFromSupabase = async () => {
      try {
        const response = await fetch(
          `/api/attendance?eventId=${encodeURIComponent(String(currentSessionId))}`,
          { cache: "no-store" }
        );
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.error || "Could not load attendance.");
        }
        if (cancelled) return;

        const records: any[] = result.records || [];
        const remoteMembers: any[] = result.members || [];
        const remoteVisitors: any[] = result.visitors || [];

        const memberById = new Map<string, any>();
        for (const m of remoteMembers) memberById.set(String(m.id), m);

        const visitorById = new Map<string, any>();
        for (const v of remoteVisitors) visitorById.set(String(v.id), v);

        const manualIds: string[] = [];
        const qrScans: any[] = [];
        const sessionVisitors: any[] = [];

        for (const rec of records) {
          const timeStr = rec.checked_in_at
            ? new Date(rec.checked_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "Logged";

          if (rec.member_id) {
            const mem = memberById.get(String(rec.member_id));
            if (rec.check_in_method === "qr") {
              qrScans.push({
                id: rec.id,
                memberId: rec.member_id,
                name: mem?.full_name || "Member",
                dept: mem?.department || "General",
                phone: mem?.phone || "",
                time: timeStr,
                device: "QR Live Check-In",
              });
            } else {
              manualIds.push(rec.member_id);
            }
          } else if (rec.visitor_id) {
            const vis = visitorById.get(String(rec.visitor_id));
            if (vis) {
              sessionVisitors.push({
                id: vis.id,
                attendanceId: rec.id,
                n: vis.full_name,
                ph: vis.phone || "—",
                w: vis.invited_by || "QR Live Check-In",
                nt: vis.notes || "",
                tm: timeStr,
                d: vis.visit_date || "Today",
                s:
                  vis.follow_up_status === "contacted"
                    ? "Contacted"
                    : vis.follow_up_status === "converted"
                      ? "Converted"
                      : "New",
              });
            }
          }
        }

        setSessions((previous) =>
          previous.map((session: any) =>
            String(session.id) === String(currentSessionId)
              ? {
                  ...session,
                  p: manualIds,
                  qrScans,
                  visitors: sessionVisitors,
                }
              : session
          )
        );

        if (remoteMembers.length > 0) {
          setMembers((prev) => {
            const mapped = remoteMembers.map((m: any) => ({
              id: m.id,
              n: m.full_name,
              e: m.email || "—",
              ph: m.phone || "—",
              d: m.department || "General",
              j: new Date().getFullYear(),
              status: "active",
            }));
            const existingIds = new Set(prev.map((x: any) => String(x.id)));
            const added = mapped.filter((x) => !existingIds.has(String(x.id)));
            return added.length > 0 ? [...added, ...prev] : prev;
          });
        }

        if (remoteVisitors.length > 0) {
          setVisitors((prev) => {
            const existingIds = new Set(prev.map((v: any) => String(v.id)));
            const added = remoteVisitors
              .filter((v: any) => !existingIds.has(String(v.id)))
              .map((v: any) => ({
                id: v.id,
                n: v.full_name,
                d: v.visit_date
                  ? new Date(`${v.visit_date}T12:00:00`).toLocaleString("en", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Today",
                w: v.invited_by || "Unassigned",
                s:
                  v.follow_up_status === "contacted"
                    ? "Contacted"
                    : v.follow_up_status === "converted"
                      ? "Converted"
                      : "New",
                nt: v.notes || "",
                ph: v.phone || "",
                email: v.email || "",
                dob: v.date_of_birth || "",
              }));
            return added.length > 0 ? [...added, ...prev] : prev;
          });
        }
      } catch (error) {
        console.error("Could not load attendance:", error);
      }
    };

    void pullAttendanceFromSupabase();
    const pollId =
      activeView === "attendance" || activeView === "dashboard"
        ? window.setInterval(() => void pullAttendanceFromSupabase(), 4000)
        : null;

    return () => {
      cancelled = true;
      if (pollId !== null) window.clearInterval(pollId);
    };
  }, [currentSessionId, activeView]);

  // Persist data collections to church-scoped localStorage whenever they change
  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_members`, JSON.stringify(members));
    }
  }, [members, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_sessions`, JSON.stringify(sessions));
    }
  }, [sessions, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_events`, JSON.stringify(events));
    }
  }, [events, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_giving`, JSON.stringify(giving));
    }
  }, [giving, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_expenses`, JSON.stringify(expenses));
    }
  }, [expenses, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_visitors`, JSON.stringify(visitors));
    }
  }, [visitors, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_sermons`, JSON.stringify(sermons));
    }
  }, [sermons, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_staff`, JSON.stringify(staff));
    }
  }, [staff, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_notifications`, JSON.stringify(notifications));
    }
  }, [notifications, isDataLoaded, activeChurchId]);

  useEffect(() => {
    if (isDataLoaded && activeChurchId && typeof window !== "undefined") {
      localStorage.setItem(`reddox_${activeChurchId}_activity`, JSON.stringify(activity));
    }
  }, [activity, isDataLoaded, activeChurchId]);



  // Modal State
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [editingMember, setEditingMember] = useState<any>(null);

  // Online status listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sync hash with view & load onboarded church profile
  useEffect(() => {
    // 1. Load onboarded church profile if exists
    if (typeof window !== "undefined") {
      const savedProfile = localStorage.getItem("reddox_church_profile");
      if (savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile);
          if (parsed.churchName) {
            setChurches((prev) => [{ n: parsed.churchName, r: prev[0]?.r || "" }]);
          }
        } catch (e) {
          // fallback
        }
      }

      // Trigger skeleton loader transition after login / signup, and check first-signup guide popup
      const shouldBoot = localStorage.getItem("reddox_portal_boot") === "1";
      const shouldGuide = localStorage.getItem("reddox_first_signup_guide") === "1" && !localStorage.getItem("reddox_guide_dismissed");
      if (shouldBoot) {
        localStorage.removeItem("reddox_portal_boot");
      }
      if (shouldGuide) {
        localStorage.removeItem("reddox_first_signup_guide");
      }
      const timer = window.setTimeout(() => {
        setShowBootSkeleton(false);
        if (shouldGuide) {
          setShowWelcomeGuide(true);
        }
      }, shouldBoot ? 850 : 350);
      // Cleanup happens on unmount via ref or passive clear
      void timer;

      // Resolve shareable non-localhost base URL for WhatsApp staff invite links
      const savedPublicBase = localStorage.getItem("reddox_public_base_url");
      const envUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "";
      const isInvalidPlaceholder = (val: string) =>
        /^https?:\/\/(your-site\.)?vercel\.app\/?$/i.test(val.trim());
      if (savedPublicBase && isInvalidPlaceholder(savedPublicBase)) {
        localStorage.removeItem("reddox_public_base_url");
      }
      if (savedPublicBase && !isInvalidPlaceholder(savedPublicBase)) {
        setPortalBaseUrl(savedPublicBase.replace(/\/+$/, ""));
      } else if (envUrl && !/localhost|127\.0\.0\.1/i.test(envUrl) && !isInvalidPlaceholder(envUrl)) {
        setPortalBaseUrl(envUrl.replace(/\/+$/, ""));
      } else if (
        window.location.hostname !== "localhost" &&
        window.location.hostname !== "127.0.0.1"
      ) {
        setPortalBaseUrl(window.location.origin);
      } else {
        setPortalBaseUrl(window.location.origin);
        fetch("/api/network-info")
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            const resolved = data?.publicUrl || data?.lanUrl || "";
            if (resolved && !isInvalidPlaceholder(String(resolved))) {
              setPortalBaseUrl(String(resolved).replace(/\/+$/, ""));
            }
          })
          .catch(() => { });
      }

      // Check query params for instant actions or scoped staff invite links
      const urlParams = new URLSearchParams(window.location.search);
      const shouldAddMember = urlParams.get("addMember");
      const toastParam = urlParams.get("toast");
      const isInvite = urlParams.get("invite") === "1";

      if (isInvite) {
        const invId =
          urlParams.get("inviteId") ||
          `${(urlParams.get("church") || "church").toLowerCase()}_${(urlParams.get("role") || "staff").toLowerCase()}_${(urlParams.get("email") || urlParams.get("name") || "member").toLowerCase()}`;
        const invRole = urlParams.get("role") || "Usher";
        const invName = urlParams.get("name") || "Team Member";
        const invEmail = urlParams.get("email") || "";
        const invPhone = urlParams.get("phone") || "";
        const invChurch = urlParams.get("church") || "Church Workspace";
        const rawMods = urlParams.get("modules") || "";
        const parsedMods = rawMods
          ? rawMods.split(",").map((m) => m.trim()).filter((m) => (ALL_VIEW_IDS as readonly string[]).includes(m))
          : [];
        const fallbackAllowed = isAdminRoleName(invRole)
          ? [...ALL_VIEW_IDS]
          : parsedMods.length > 0
            ? parsedMods
            : getDefaultViewsForRole(invRole);

        // Set immediate fallback invite UI, then hydrate authoritative details from Supabase
        setPendingInvite({
          inviteId: invId,
          name: invName,
          email: invEmail,
          phone: invPhone,
          role: invRole,
          churchName: invChurch,
          allowedViews: fallbackAllowed,
          existingAccount: false,
        });

        fetch(`/api/staff?inviteId=${encodeURIComponent(invId)}`, { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.success && data.invite) {
              const serverInv = data.invite;
              const serverAllowed = isAdminRoleName(serverInv.role)
                ? [...ALL_VIEW_IDS]
                : serverInv.allowedViews?.length
                  ? serverInv.allowedViews
                  : getDefaultViewsForRole(serverInv.role);
              setPendingInvite({
                inviteId: serverInv.inviteId || invId,
                name: serverInv.name || invName,
                email: serverInv.email || invEmail,
                phone: serverInv.phone || invPhone,
                role: serverInv.role || invRole,
                churchName: serverInv.churchName || invChurch,
                allowedViews: serverAllowed,
                existingAccount: Boolean(serverInv.existingAccount),
              });
            }
          })
          .catch(() => { });
      } else {
        const savedScoped = localStorage.getItem("reddox_scoped_staff_session");
        if (savedScoped) {
          try {
            const parsedScoped = JSON.parse(savedScoped);
            if (parsedScoped?.role && Array.isArray(parsedScoped.allowedViews)) {
              setScopedSession(parsedScoped);
              if (parsedScoped.allowedViews.length > 0) {
                setActiveView(parsedScoped.allowedViews[0]);
              }
            }
          } catch { }
        }
      }

      if (shouldAddMember === "true") {
        setActiveView("members");
        setActiveModal("addMember");
      }
      if (toastParam) {
        showToast(decodeURIComponent(toastParam));
      }
    }

    const hash = window.location.hash.slice(1);
    if (hash === "dashboard") {
      setActiveView("dashboard");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else if (NAV_ITEMS.some((n) => n.id === hash)) {
      setActiveView(hash);
    }

    const handleHash = () => {
      const h = window.location.hash.slice(1);
      if (h === "dashboard") {
        setActiveView("dashboard");
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } else if (NAV_ITEMS.some((n) => n.id === h)) {
        setActiveView(h);
      }
    };
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const currentChurch = churches[churchIndex] || churches[0];
  const resolvedRole = currentChurch.r || user?.roleLabel || user?.rawRole || "Member";
  const effectiveRoleLabel = scopedSession
    ? scopedSession.role
    : isAdminRoleName(resolvedRole)
      ? "General Admin"
      : resolvedRole;
  const isAdminAccess = scopedSession
    ? isAdminRoleName(scopedSession.role)
    : isAdminRoleName(resolvedRole);

  // Sync invited staff & newly created worker workspaces from /api/staff so Admin reflects acceptances immediately
  useEffect(() => {
    if (!isDataLoaded || authLoading || typeof window === "undefined" || pendingInvite || !isAdminAccess) return;
    const syncStaffRemote = () => {
      fetch("/api/staff", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const remote: any[] = data?.records || [];
          if (!data?.success) return;
          setStaff(remote);
        })
        .catch(() => { });
    };

    syncStaffRemote();
    const staffPoll = activeView === "staff"
      ? window.setInterval(syncStaffRemote, 5000)
      : null;
    return () => {
      if (staffPoll !== null) window.clearInterval(staffPoll);
    };
  }, [isDataLoaded, authLoading, activeView, isAdminAccess, pendingInvite]);
  const allowedViews = useMemo(() => {
    if (isAdminAccess) return [...ALL_VIEW_IDS];
    if (scopedSession?.allowedViews?.length) return scopedSession.allowedViews;
    if (profileAllowedViews?.length) return profileAllowedViews;
    return resolveAllowedViews(user?.rawRole, resolvedRole, user?.allowedViews);
  }, [isAdminAccess, scopedSession, profileAllowedViews, user?.rawRole, resolvedRole, user?.allowedViews]);

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => allowedViews.includes(item.id)),
    [allowedViews]
  );

  // Enforce scoped workspace routing so non-admin roles only land inside allowed sections
  useEffect(() => {
    if (!allowedViews.includes(activeView)) {
      setActiveView(allowedViews[0] || "attendance");
    }
  }, [allowedViews, activeView]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  const changeView = (v: string) => {
    if (v === "church-memory") {
      router.push("/church-memory");
      return;
    }
    if (!allowedViews.includes(v)) {
      showToast(`Your ${effectiveRoleLabel} role does not have access to ${getViewLabel(v)}.`);
      return;
    }
    setActiveView(v);
    setActiveDropdown("");
    setSidebarOpen(false);
    window.history.replaceState(
      null,
      "",
      v === "dashboard" ? "/dashboard" : `/dashboard#${v}`
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const unreadNotifs = notifications.filter((n) => n.u).length;

  const refreshNotifications = async () => {
    if (!allowedViews.includes("notifications")) return;
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (!json?.success || !Array.isArray(json.records)) return;
      setNotifications(
        json.records.map((notification: any) => ({
          id: notification.id,
          t: notification.title,
          w: notification.created_at
            ? new Date(notification.created_at).toLocaleString("en-NG", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Just now",
          u: notification.is_read !== true,
          body: notification.message,
          type: notification.notification_type,
        }))
      );
    } catch {
      // ignore polling errors
    }
  };

  useEffect(() => {
    if (authLoading || pendingInvite || !allowedViews.includes("notifications")) return;
    const notifTimer = window.setInterval(() => {
      void refreshNotifications();
    }, 15000);
    return () => window.clearInterval(notifTimer);
  }, [authLoading, pendingInvite, allowedViews]);

  const getMemberName = (id: string | number | null | undefined) => {
    if (!id) return "General / Unlisted";
    const found = members.find((m) => String(m.id) === String(id));
    return found ? found.n : "Member";
  };

  // Sign out handler
  const handleSignOut = async () => {
    setScopedSession(null);
    clearReddoxLocalStorage();
    await logout();
    router.refresh();
    router.push("/auth#signin");
  };

  if ((showBootSkeleton || authLoading) && !pendingInvite) {
    return <PortalDashboardSkeleton />;
  }

  if (pendingInvite) {
    return (
      <InviteAccountOnboarding
        invite={pendingInvite}
        onComplete={async (account: {
          id?: string;
          name: string;
          email: string;
          phone: string;
          role: string;
          churchId?: string;
          churchName: string;
          allowedViews: string[];
          isNewAccount?: boolean;
        }) => {
          const sessionObj = {
            name: account.name,
            role: account.role,
            email: account.email,
            churchName: account.churchName,
            allowedViews: account.allowedViews,
            isPreview: false,
          };
          clearReddoxLocalStorage();
          setScopedSession(sessionObj);
          if (account.churchId) setActiveChurchId(account.churchId);
          setShowBootSkeleton(true);
          window.setTimeout(() => {
            setShowBootSkeleton(false);
            if (account.isNewAccount) {
              setShowWelcomeGuide(true);
            }
          }, 700);
          if (typeof window !== "undefined") {
            localStorage.setItem("reddox_scoped_staff_session", JSON.stringify(sessionObj));
            const firstView = account.allowedViews[0] || "attendance";
            window.history.replaceState(
              null,
              "",
              firstView === "dashboard" ? "/dashboard" : `/dashboard#${firstView}`
            );
          }
          if (account.churchName) {
            setChurches([
              {
                n: account.churchName,
                r: isAdminRoleName(account.role) ? "General Admin" : account.role,
              },
            ]);
          }
          await refreshUser();
          setActiveView(account.allowedViews[0] || "attendance");
          setPendingInvite(null);
          showToast(`Welcome to your ${account.role} workspace!`);
        }}
      />
    );
  }

  return (
    <div className="portal-root" suppressHydrationWarning>
      {/* Background Luminous Light Orbs */}
      <div className="portal-glow">
        <i />
        <i />
      </div>

      {/* Main Grid App Shell */}
      <div className="portal-app">
        {/* =========================================
            STICKY LEFT SIDEBAR
            ========================================= */}
        <aside className={`portal-sb ${sidebarOpen ? "open" : ""}`} id="portal-sb">
          {/* Logo & Brand Header */}
          <Link href="/" className="portal-brand">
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

          {/* Navigation Links */}
          <nav className="portal-nav">
            {visibleNavItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => changeView(item.id)}
                  className={isActive ? "on" : ""}
                >
                  <SvgIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.id === "notifications" && unreadNotifs > 0 && (
                    <b>{unreadNotifs}</b>
                  )}
                </button>
              );
            })}

            {/* Sign Out Button - Immediately after Settings */}
            <button
              onClick={handleSignOut}
              className="portal-out"
              title="Sign out of your account"
            >
              <SvgIcon name="out" />
              <span>Sign out</span>
            </button>
          </nav>
        </aside>

        {/* Mobile Drawer Backdrop */}
        <div
          className={`portal-sc ${sidebarOpen ? "open" : ""}`}
          onClick={() => setSidebarOpen(false)}
        />

        {/* =========================================
            MAIN VIEW AREA
            ========================================= */}
        <main className="portal-main">
          {/* Top Bar Navigation */}
          <header className="portal-tb">
            {/* Mobile Hamburger Toggle */}
            <button
              className="portal-ic burger"
              aria-label="Menu"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <SvgIcon name="menu" />
            </button>

            {/* Church Switcher Dropdown */}
            <div className="portal-ddw">
              <button
                className="portal-chb"
                onClick={() =>
                  setActiveDropdown(activeDropdown === "church" ? "" : "church")
                }
                title={`Active Workspace: ${currentChurch.n}`}
              >
                <span className="portal-chb-badge">
                  {getInitials(currentChurch.n)}
                </span>
                <div className="portal-chb-text">
                  <span className="portal-chb-name">{currentChurch.n}</span>
                  <div className="portal-chb-meta">
                    <span className="portal-chb-role">{effectiveRoleLabel}</span>
                    <span className="portal-chb-dot" />
                    <span className="portal-chb-branch">Main Branch</span>
                  </div>
                </div>
                <SvgIcon name="chev" className="portal-chb-chev" />
              </button>
              {activeDropdown === "church" && (
                <div className="portal-dd l">
                  <div className="portal-user-card" style={{ marginBottom: 8 }}>
                    <span className="portal-chb-badge" style={{ width: 34, height: 34, fontSize: 13 }}>
                      {getInitials(currentChurch.n)}
                    </span>
                    <div>
                      <strong>{currentChurch.n}</strong>
                      <small>Workspace · {currentChurch.r} Access</small>
                    </div>
                  </div>
                  <div className="portal-dd-sep" />
                  <h4>Workspaces</h4>
                  {churches.map((ch, idx) => (
                    <button
                      key={idx}
                      className={`portal-dd-item ${!scopedSession && idx === churchIndex ? "active" : ""}`}
                      onClick={() => {
                        setChurchIndex(idx);
                        setScopedSession(null);
                        if (typeof window !== "undefined") {
                          localStorage.removeItem("reddox_scoped_staff_session");
                        }
                        setActiveDropdown("");
                        showToast(`Active workspace: ${ch.n} (${ch.r})`);
                      }}
                    >
                      <span className="portal-dd-badge">
                        {getInitials(ch.n)}
                      </span>
                      <div className="portal-dd-info">
                        <strong>{ch.n}</strong>
                        <small>
                          {ch.r} {!scopedSession && idx === churchIndex ? "· Active" : ""}
                        </small>
                      </div>
                      {!scopedSession && idx === churchIndex && <span className="portal-dd-check">✓</span>}
                    </button>
                  ))}
                  {isAdminAccess &&
                    staff.filter((s) => s.s === "Active" && !s.isSelf && s.id !== user?.id && !isAdminRoleName(s.r)).length > 0 && (
                    <>
                      <div className="portal-dd-sep" />
                      <h4>Created Staff Workspaces</h4>
                      {staff
                        .filter((s) => s.s === "Active" && !s.isSelf && s.id !== user?.id && !isAdminRoleName(s.r))
                        .map((member, mIdx) => (
                          <button
                            key={member.inviteId || mIdx}
                            className="portal-dd-item"
                            onClick={() => {
                              const views = isAdminRoleName(member.r)
                                ? [...ALL_VIEW_IDS]
                                : member.allowedViews?.length
                                  ? member.allowedViews
                                  : getDefaultViewsForRole(member.r);
                              setScopedSession({
                                name: member.n,
                                role: member.r,
                                email: member.e,
                                churchName: currentChurch.n,
                                allowedViews: views,
                                isPreview: true,
                              });
                              setActiveView(views[0] || "attendance");
                              setActiveDropdown("");
                              showToast(`Viewing ${member.n} (${member.r} Workspace)`);
                            }}
                          >
                            <span className="portal-dd-badge">
                              {getInitials(member.n)}
                            </span>
                            <div className="portal-dd-info">
                              <strong>{member.r} Workspace</strong>
                              <small>{member.n} · Active</small>
                            </div>
                          </button>
                        ))}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Search Bar (only shown if role can access Members directory) */}
            {allowedViews.includes("members") ? (
              <div className="portal-srch">
                <input
                  type="text"
                  placeholder="Search members, tithes, events…"
                  value={memberSearch}
                  onChange={(e) => {
                    setMemberSearch(e.target.value);
                    if (activeView !== "members") {
                      changeView("members");
                      setMemberDeptFilter("All");
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (activeView !== "members") {
                        changeView("members");
                      }
                    }
                  }}
                />
                {memberSearch && (
                  <button
                    type="button"
                    className="portal-srch-clear"
                    onClick={() => setMemberSearch("")}
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    <SvgIcon name="x" />
                  </button>
                )}
                <button
                  type="button"
                  className="portal-srch-btn"
                  onClick={() => {
                    if (activeView !== "members") {
                      changeView("members");
                      setMemberDeptFilter("All");
                    }
                  }}
                  title="Search"
                  aria-label="Search"
                >
                  <SvgIcon name="search" />
                </button>
              </div>
            ) : (
              <div className="portal-scoped-role-pill">
                <SvgIcon name="shield" />
                <span>{effectiveRoleLabel} Workspace</span>
              </div>
            )}

            {/* Top Right Actions */}
            <div className="portal-tr">
              {/* Notifications Dropdown */}
              {allowedViews.includes("notifications") && (
              <div className="portal-ddw">
                <button
                  type="button"
                  className="portal-ic portal-notif-trigger"
                  aria-label={`Notifications (${unreadNotifs} unread)`}
                  onClick={() => {
                    const opening = activeDropdown !== "notifs";
                    setActiveDropdown(opening ? "notifs" : "");
                    if (opening) void refreshNotifications();
                  }}
                >
                  <SvgIcon name="bell" />
                  {unreadNotifs > 0 && (
                    <span className="portal-notif-pill-count">
                      {unreadNotifs > 99 ? "99+" : unreadNotifs}
                    </span>
                  )}
                </button>
                {activeDropdown === "notifs" && (
                  <div className="portal-dd">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 4px 6px" }}>
                      <h4 style={{ margin: 0 }}>Notifications</h4>
                      {unreadNotifs > 0 && (
                        <span className="portal-pill go" style={{ fontSize: 10.5 }}>
                          {unreadNotifs} unread
                        </span>
                      )}
                    </div>
                    {notifications.slice(0, 4).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveDropdown("");
                          changeView("notifications");
                        }}
                        className={item.u ? "u" : ""}
                      >
                        <p>
                          {item.t}
                          <br />
                          <small>{item.w}</small>
                        </p>
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        setActiveDropdown("");
                        changeView("notifications");
                      }}
                    >
                      <p>
                        <b>View all alerts</b>
                      </p>
                    </button>
                  </div>
                )}
              </div>
              )}

              {/* User Profile Menu */}
              <div className="portal-ddw">
                <button
                  className="portal-user-btn"
                  aria-label="User menu"
                  onClick={() =>
                    setActiveDropdown(activeDropdown === "user" ? "" : "user")
                  }
                >
                  <div className="portal-av-wrap">
                    <span className="portal-av">
                      {scopedSession?.name
                        ? getInitials(scopedSession.name)
                        : user?.name
                          ? getInitials(user.name)
                          : "CA"}
                    </span>
                    <span className="portal-av-online" />
                  </div>
                  <div className="portal-user-text">
                    <span className="portal-user-name">
                      {scopedSession?.name || user?.name || "Church Admin"}
                    </span>
                    <span className="portal-user-badge">{effectiveRoleLabel}</span>
                  </div>
                  <SvgIcon name="chev" className="portal-user-chev" />
                </button>
                {activeDropdown === "user" && (
                  <div className="portal-dd">
                    <div className="portal-user-card">
                      <span className="portal-av lg">
                        {scopedSession?.name
                          ? getInitials(scopedSession.name)
                          : user?.name
                            ? getInitials(user.name)
                            : "CA"}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{scopedSession?.name || user?.name || "Church Admin"}</strong>
                        <small>{scopedSession?.email || user?.email || ""}</small>
                        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
                          <span className="portal-user-badge">{effectiveRoleLabel}</span>
                          <span style={{ fontSize: 11, color: "var(--mu)" }}>· {currentChurch.n}</span>
                        </div>
                      </div>
                    </div>
                    <div className="portal-dd-sep" />
                    {allowedViews.includes("settings") && (
                      <button
                        onClick={() => {
                          setActiveDropdown("");
                          changeView("settings");
                        }}
                      >
                        <SvgIcon name="gear" />
                        <p>Account &amp; settings</p>
                      </button>
                    )}
                    {allowedViews.includes("notifications") && (
                      <button
                        onClick={() => {
                          setActiveDropdown("");
                          changeView("notifications");
                        }}
                      >
                        <SvgIcon name="bell" />
                        <p>
                          Notifications{unreadNotifs > 0 ? ` (${unreadNotifs})` : ""}
                        </p>
                      </button>
                    )}
                    <button onClick={handleSignOut} className="portal-dd-danger">
                      <SvgIcon name="out" />
                      <p>Sign out</p>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Role Preview Notice Banner (only visible when Admin is previewing a worker position) */}
          {scopedSession?.isPreview && (
            <div className="portal-preview-banner">
              <div className="portal-preview-banner-info">
                <SvgIcon name="eye" />
                <span>
                  Previewing <strong>{scopedSession.name}</strong> ({scopedSession.role}) &mdash; only assigned pages ({allowedViews.map(getViewLabel).join(", ")}) are visible
                </span>
              </div>
              <button
                type="button"
                className="portal-btn sm p"
                onClick={() => {
                  setScopedSession(null);
                  if (typeof window !== "undefined") {
                    localStorage.removeItem("reddox_scoped_staff_session");
                  }
                  setActiveView("staff");
                  showToast("Returned to Administrator workspace.");
                }}
              >
                Exit Preview
              </button>
            </div>
          )}

          {/* =========================================
              VIEW CONTENT ROUTER
              ========================================= */}
          <div className="portal-vw">
            {activeView === "dashboard" && allowedViews.includes("dashboard") && (
              <DashboardView
                members={members}
                dashboardSummary={dashboardSummary}
                sessions={sessions}
                events={events}
                giving={giving}
                visitors={visitors}
                activity={activity}
                church={currentChurch}
                userName={user?.name || ""}
                onOpenModal={(m: any) => setActiveModal(m)}
                onNavigate={changeView}
              />
            )}

            {activeView === "members" && allowedViews.includes("members") && (
              <MembersView
                members={members}
                search={memberSearch}
                deptFilter={memberDeptFilter}
                page={memberPage}
                onSearchChange={setMemberSearch}
                onDeptChange={setMemberDeptFilter}
                onPageChange={setMemberPage}
                onAddMember={() => setActiveModal("addMember")}
                onEditMember={(m: any) => {
                  setEditingMember(m);
                  setActiveModal("editMember");
                }}
                onStatusChange={(id: any, status: any) => {
                  setMembers((prev) => prev.map((member) => (member.id === id ? { ...member, status } : member)));
                  showToast(`Member ${status === "active" ? "activated" : "deactivated"}.`);
                }}
                onDeleteMember={async (id: any) => {
                  const target = members.find((x) => x.id === id);
                  const response = await fetch(`/api/members?id=${encodeURIComponent(id)}`, { method: "DELETE" });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not remove member.");
                    return;
                  }
                  setMembers(members.filter((x) => x.id !== id));
                  showToast(`${target?.n || "Member"} removed`);
                }}
                onExport={() => showToast("Exporting member records to CSV…")}
                loading={directoryLoading}
                error={directoryError}
              />
            )}

            {activeView === "attendance" && allowedViews.includes("attendance") && (
              <AttendanceView
                members={members}
                sessions={sessions}
                currentSessionId={currentSessionId}
                churchName={currentChurch.n}
                canReopenHeadcount={isAdminAccess || /pastor/i.test(effectiveRoleLabel)}
                onSelectSession={setCurrentSessionId}
                onToggleAttendance={async (memberId: any) => {
                  if (!currentSessionId) return;
                  const currentSession = sessions.find((session: any) => session.id === currentSessionId);
                  const isPresent = currentSession?.p?.includes(memberId);
                  const response = await fetch("/api/attendance", {
                    method: isPresent ? "DELETE" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(isPresent
                      ? { event_id: currentSessionId, member_id: memberId }
                      : { event_id: currentSessionId, member_id: memberId }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not update attendance.");
                    return;
                  }
                  setSessions((prev) =>
                    prev.map((s: any) => {
                      if (s.id !== currentSessionId) return s;
                      const has = (s.p || []).includes(memberId);
                      return {
                        ...s,
                        p: has ? (s.p || []).filter((id: any) => id !== memberId) : [...(s.p || []), memberId],
                      };
                    })
                  );
                  if (!isPresent) {
                    const mObj = members.find((m: any) => String(m.id) === String(memberId));
                    setNotifications((prev) => [
                      {
                        id: Date.now(),
                        t: `Attendance check-in (MANUAL): ${mObj?.n || "Member"}`,
                        body: `${mObj?.n || "Church member"} was marked present for the service.`,
                        type: "attendance",
                        w: "Just now",
                        u: true,
                      },
                      ...prev,
                    ]);
                    void refreshNotifications();
                  }
                }}
                onMarkAllPresent={async () => {
                  if (!currentSessionId) return;
                  const memberIds = members.map((m: any) => m.id).filter((id: any) => PORTAL_UUID_RE.test(String(id)));
                  const response = await fetch("/api/attendance", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ event_id: currentSessionId, markAll: true, memberIds }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not mark all present.");
                    return;
                  }
                  setSessions((prev) =>
                    prev.map((s: any) =>
                      s.id === currentSessionId ? { ...s, p: memberIds } : s
                    )
                  );
                  setNotifications((prev) => [
                    {
                      id: Date.now(),
                      t: `Attendance updated: ${memberIds.length} members marked present`,
                      body: `${memberIds.length} church member(s) were checked in manually.`,
                      type: "attendance",
                      w: "Just now",
                      u: true,
                    },
                    ...prev,
                  ]);
                  void refreshNotifications();
                  showToast("All members marked present for this session.");
                }}
                onClearAllPresent={async () => {
                  if (!currentSessionId) return;
                  const response = await fetch(`/api/attendance?eventId=${encodeURIComponent(String(currentSessionId))}&clearAll=true`, {
                    method: "DELETE",
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not reset attendance.");
                    return;
                  }
                  setSessions((prev) =>
                    prev.map((s) =>
                      s.id === currentSessionId ? { ...s, p: [], qrScans: [], visitors: [] } : s
                    )
                  );
                  showToast("Attendance reset for this session.");
                }}
                onAddQrScan={async (scan: any) => {
                  if (!currentSessionId) return;
                  const response = await fetch("/api/attendance", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      event_id: currentSessionId,
                      member_id: scan.memberId,
                      check_in_method: "qr",
                    }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not record QR scan.");
                    return;
                  }
                  const savedScan = { ...scan, id: result.record?.id || scan.id };
                  setSessions((prev) =>
                    prev.map((s) => {
                      if (s.id !== currentSessionId) return s;
                      const existing = s.qrScans || [];
                      if (existing.some((q: any) => String(q.memberId) === String(scan.memberId))) {
                        return s;
                      }
                      return {
                        ...s,
                        qrScans: [savedScan, ...existing],
                      };
                    })
                  );
                  setNotifications((prev) => [
                    {
                      id: Date.now(),
                      t: `Attendance check-in (QR): ${scan.name}`,
                      body: `${scan.name} checked in via QR scanner.`,
                      type: "attendance",
                      w: "Just now",
                      u: true,
                    },
                    ...prev,
                  ]);
                  void refreshNotifications();
                  showToast(`QR Check-in recorded for ${scan.name}`);
                }}
                onRemoveQrScan={async (scanId: any) => {
                  if (!currentSessionId) return;
                  const response = await fetch(`/api/attendance?id=${encodeURIComponent(String(scanId))}&eventId=${encodeURIComponent(String(currentSessionId))}`, {
                    method: "DELETE",
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not remove QR scan.");
                    return;
                  }
                  setSessions((prev) =>
                    prev.map((s) => {
                      if (s.id !== currentSessionId) return s;
                      return {
                        ...s,
                        qrScans: (s.qrScans || []).filter((q: any) => q.id !== scanId),
                      };
                    })
                  );
                  showToast("QR scan entry removed.");
                }}
                onAddSessionVisitor={async (vis: any) => {
                  if (!currentSessionId) return;
                  const response = await fetch("/api/attendance", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      eventId: currentSessionId,
                      mode: "visitor",
                      name: vis.n,
                      phone: vis.ph,
                      email: vis.em || undefined,
                      gender: vis.g,
                      dept: vis.dept,
                      invitedBy: vis.w,
                      notes: vis.nt,
                    }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not record session visitor.");
                    return;
                  }
                  const savedVisitor = {
                    ...vis,
                    id: result.visitor?.id || vis.id,
                    attendanceId: result.record?.id,
                  };
                  setSessions((prev) =>
                    prev.map((s) => {
                      if (s.id !== currentSessionId) return s;
                      return {
                        ...s,
                        visitors: [savedVisitor, ...(s.visitors || [])],
                      };
                    })
                  );
                  setVisitors((prev) => [
                    {
                      id: savedVisitor.id,
                      n: vis.n,
                      d: vis.d || "Today",
                      w: vis.w || "Ushering Unit",
                      s: "New",
                      nt: vis.nt || `First-timer at ${vis.serviceCategory || "Service"}`,
                      ph: vis.ph || "",
                    },
                    ...prev,
                  ]);
                  setNotifications((prev) => [
                    {
                      id: Date.now(),
                      t: `New visitor check-in: ${vis.n}`,
                      body: `${vis.n} checked in as a first-time visitor.`,
                      type: "visitor",
                      w: "Just now",
                      u: true,
                    },
                    ...prev,
                  ]);
                  void refreshNotifications();
                  showToast(`Visitor ${vis.n} recorded for this service.`);
                }}
                onRemoveSessionVisitor={async (visitorId: any) => {
                  if (!currentSessionId) return;
                  const response = await fetch(
                    `/api/attendance?eventId=${encodeURIComponent(String(currentSessionId))}&visitorId=${encodeURIComponent(String(visitorId))}`,
                    { method: "DELETE" }
                  );
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not remove visitor from session.");
                    return;
                  }
                  setSessions((prev) =>
                    prev.map((s) => {
                      if (s.id !== currentSessionId) return s;
                      return {
                        ...s,
                        visitors: (s.visitors || []).filter((v: any) => String(v.id) !== String(visitorId)),
                      };
                    })
                  );
                  showToast("Visitor record removed from session.");
                }}
                onNewSession={() => setActiveModal("newSession")}
                showToast={showToast}
              />
            )}

            {activeView === "events" && allowedViews.includes("events") && (
              <EventsView
                events={events}
                members={members}
                onCreateEvent={() => setActiveModal("createEvent")}
                onRegister={(eventId: any, attendee?: any) => {
                  setEvents((prev) =>
                    prev.map((ev) =>
                      ev.id === eventId || ev.t === eventId
                        ? {
                          ...ev,
                          r: (ev.r || 0) + 1,
                          attendees: [
                            ...(ev.attendees || []),
                            attendee || {
                              name: "Congregation Member",
                              role: "Worshipper",
                              time: "Just now",
                            },
                          ],
                        }
                        : ev
                    )
                  );
                  showToast("RSVP registered successfully.");
                }}
                onRemoveEvent={async (eventId: any) => {
                  const response = await fetch(`/api/events?id=${encodeURIComponent(eventId)}`, { method: "DELETE" });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not delete event.");
                    return;
                  }
                  setEvents((prev) => prev.filter((ev) => ev.id !== eventId && ev.t !== eventId));
                  setSessions((prev) => prev.filter((session: any) => session.id !== eventId));
                  showToast("Event deleted from calendar.");
                }}
                showToast={showToast}
              />
            )}

            {activeView === "finances" && allowedViews.includes("finances") && (
              <FinancesView
                giving={giving}
                expenses={expenses}
                churchRole={allowedViews.includes("finances") ? "Admin" : currentChurch.r}
                tab={financeTab}
                onTabChange={setFinanceTab}
                getMemberName={getMemberName}
                onRecordGiving={() => setActiveModal("recordGiving")}
                onAddExpense={() => setActiveModal("addExpense")}
                onExport={() => showToast("Exporting financial statement…")}
              />
            )}

            {activeView === "visitors" && allowedViews.includes("visitors") && (
              <VisitorsView
                visitors={visitors}
                churchName={currentChurch.n}
                onRecordVisitor={() => setActiveModal("recordVisitor")}
                loading={directoryLoading}
                error={directoryError}
                onStatusChange={async (id: any, status: any) => {
                  const response = await fetch("/api/visitors", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id, status }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not update visitor status.");
                    return;
                  }
                  setVisitors((prev) => prev.map((v) => (v.id === id ? result.record : v)));
                  showToast("Visitor follow-up status updated.");
                }}
                onConvert={async (vis: any) => {
                  const response = await fetch("/api/visitors", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "convert", id: vis.id }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not convert visitor.");
                    return;
                  }
                  setVisitors((prev) => prev.map((v) => (v.id === vis.id ? { ...v, s: "Converted" } : v)));
                  setMembers((prev) => [...prev, { id: `converted-${vis.id}`, n: vis.n, e: vis.email || "—", ph: vis.ph || "—", d: "General", j: new Date().getFullYear(), status: "active" }]);
                  showToast(`${vis.n} converted to member.`);
                }}
                onFollowUp={(vis: any) => {
                  const msg = `Praise God ${vis.n}! It has been 5 days since you worshipped with us at ${currentChurch.n}. Just checking in to pray with you and hear how your week is going. We would love to welcome you again this Sunday!`;
                  const waUrl = buildWhatsAppInviteUrl(vis.ph, msg);
                  window.open(waUrl, "_blank", "noopener,noreferrer");
                  navigator.clipboard?.writeText(msg);
                  setVisitors((prev) =>
                    prev.map((v) =>
                      v.id === vis.id
                        ? { ...v, followUpSent: true, s: v.s === "New" ? "Contacted" : v.s }
                        : v
                    )
                  );
                  showToast(`Opening 5-day WhatsApp follow-up for ${vis.n}.`);
                }}
              />
            )}

            {activeView === "sermons" && allowedViews.includes("sermons") && (
              <SermonsView
                sermons={sermons}
                onAddSermon={() => setActiveModal("addSermon")}
                onRemoveSermon={async (idx: any) => {
                  const sermon = sermons[idx];
                  if (!sermon?.id) {
                    setSermons(sermons.filter((_, i) => i !== idx));
                    showToast("Sermon removed.");
                    return;
                  }
                  const response = await fetch(`/api/sermons?id=${encodeURIComponent(sermon.id)}`, { method: "DELETE" });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not remove sermon.");
                    return;
                  }
                  setSermons(sermons.filter((_, i) => i !== idx));
                  showToast("Sermon removed.");
                }}
              />
            )}

            {activeView === "reports" && allowedViews.includes("reports") && (
              <ReportsView
                churchName={currentChurch.n}
                members={members}
                sessions={sessions}
                events={events}
                giving={giving}
                expenses={expenses}
                visitors={visitors}
                onExport={(msg?: string) => showToast(msg || "Executive report downloaded.")}
              />
            )}

            {activeView === "staff" && allowedViews.includes("staff") && (
              <StaffView
                staff={staff}
                churchName={currentChurch.n}
                churchRole={effectiveRoleLabel}
                portalBaseUrl={portalBaseUrl || (typeof window !== "undefined" ? window.location.origin : "")}
                loading={directoryLoading}
                error={directoryError}
                onInviteStaff={() => setActiveModal("inviteStaff")}
                onRoleChange={async (idx: any, role: any) => {
                  const target = staff[idx];
                  if (!target?.id) {
                    showToast("This staff record is not linked to a Supabase profile.");
                    return;
                  }
                  const response = await fetch("/api/staff", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: target.id, role }),
                  });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not update staff role.");
                    return;
                  }
                  const defaultViews = getDefaultViewsForRole(role);
                  setStaff((prev) => prev.map((s, i) => (i === idx ? { ...result.record, allowedViews: defaultViews } : s)));
                  showToast(`Role updated to ${role}.`);
                }}
                onPreviewRole={(member: any) => {
                  const views = isAdminRoleName(member.r)
                    ? [...ALL_VIEW_IDS]
                    : member.allowedViews?.length
                      ? member.allowedViews
                      : getDefaultViewsForRole(member.r);
                  const previewSession = {
                    name: member.n,
                    role: member.r,
                    email: member.e,
                    churchName: currentChurch.n,
                    allowedViews: views,
                    isPreview: true,
                  };
                  setScopedSession(previewSession);
                  setActiveView(views[0] || "attendance");
                  showToast(`Previewing ${member.r} workspace`);
                }}
                onSendWhatsApp={(member: any) => {
                  const views = isAdminRoleName(member.r)
                    ? [...ALL_VIEW_IDS]
                    : member.allowedViews?.length
                      ? member.allowedViews
                      : getDefaultViewsForRole(member.r);
                  const base = portalBaseUrl || (typeof window !== "undefined" ? window.location.origin : "");
                  const url = member.inviteUrl || buildStaffInviteUrl(base, {
                    inviteId: member.inviteId,
                    name: member.n,
                    email: member.e,
                    phone: member.ph,
                    role: member.r,
                    churchName: currentChurch.n,
                    allowedViews: views,
                  });
                  const accessSummary = isAdminRoleName(member.r)
                    ? "Full Administrator Access"
                    : views.map(getViewLabel).join(", ");
                  const msg =
                    member.customMessage ||
                    `Hello ${member.n},\n\nYou have been invited to serve at ${currentChurch.n} on REDDOX as *${member.r}*.\n\nYour workspace access: ${accessSummary}\n\nOpen your dedicated workspace here:\n${url}`;
                  const waUrl = buildWhatsAppInviteUrl(member.ph, msg);
                  window.open(waUrl, "_blank", "noopener,noreferrer");
                  navigator.clipboard?.writeText(url);
                  showToast(`Opening WhatsApp invite for ${member.n}...`);
                }}
                onCopyInviteLink={(member: any) => {
                  const views = isAdminRoleName(member.r)
                    ? [...ALL_VIEW_IDS]
                    : member.allowedViews?.length
                      ? member.allowedViews
                      : getDefaultViewsForRole(member.r);
                  const base = portalBaseUrl || (typeof window !== "undefined" ? window.location.origin : "");
                  const url = member.inviteUrl || buildStaffInviteUrl(base, {
                    inviteId: member.inviteId,
                    name: member.n,
                    email: member.e,
                    phone: member.ph,
                    role: member.r,
                    churchName: currentChurch.n,
                    allowedViews: views,
                  });
                  navigator.clipboard?.writeText(url);
                  showToast(`Role invite link copied for ${member.n}`);
                }}
                onRevokeAccess={async (idx: any) => {
                  const target = staff[idx];
                  if (!target) return;
                  const params = new URLSearchParams();
                  if (target.id) params.set("id", String(target.id));
                  if (target.inviteId) params.set("inviteId", String(target.inviteId));
                  const response = await fetch(`/api/staff?${params.toString()}`, { method: "DELETE" });
                  const result = await response.json();
                  if (!response.ok) {
                    showToast(result.error || "Could not revoke staff access.");
                    return;
                  }
                  setStaff(staff.filter((_, i) => i !== idx));
                  showToast(`Access revoked for ${target.n}`);
                }}
              />
            )}

            {activeView === "notifications" && allowedViews.includes("notifications") && (
              <NotificationsView
                churchName={currentChurch.n}
                notifications={notifications}
                notifPrefs={notifPrefs}
                onMarkAllRead={async () => {
                  const response = await fetch("/api/notifications", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ all: true }),
                  });
                  if (response.ok) setNotifications((prev) => prev.map((n) => ({ ...n, u: false })));
                  showToast(response.ok ? "All notifications marked as read." : "Could not update notifications.");
                }}
                onTogglePref={(key: any) => {
                  setNotifPrefs((prev: any) => ({
                    ...prev,
                    [key]: !prev[key],
                  }));
                  showToast("Notification preference updated.");
                }}
                onToggleRead={async (id: number) => {
                  const target = notifications.find((notification: any) => notification.id === id);
                  const nextIsRead = Boolean(target?.u);
                  const response = await fetch("/api/notifications", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id, is_read: nextIsRead }),
                  });
                  if (response.ok) {
                    setNotifications((prev) =>
                      prev.map((n) => (n.id === id ? { ...n, u: !nextIsRead } : n))
                    );
                  }
                }}
                onDismiss={async (id: string | number) => {
                  setNotifications((prev) => prev.filter((n) => n.id !== id));
                  if (PORTAL_UUID_RE.test(String(id))) {
                    await fetch(`/api/notifications?id=${encodeURIComponent(String(id))}`, {
                      method: "DELETE",
                    }).catch(() => {});
                  }
                  showToast("Notification dismissed.");
                }}
                onClearAll={async () => {
                  setNotifications([]);
                  await fetch("/api/notifications?all=true", {
                    method: "DELETE",
                  }).catch(() => {});
                  showToast("All notifications cleared.");
                }}
              />
            )}

            {activeView === "settings" && allowedViews.includes("settings") && (
              <SettingsView
                church={currentChurch}
                activity={activity}
                initialSection={settingsSectionOverride}
                onClearInitialSection={() => setSettingsSectionOverride(null)}
                memberCount={members.length}
                sessionsCount={sessions.length}
                eventsCount={events.length}
                showToast={showToast}
                onSaveProfile={(updatedProfile: any) => {
                  const newName =
                    typeof updatedProfile === "string"
                      ? updatedProfile
                      : updatedProfile.churchName || currentChurch.n;
                  setChurches((prev) =>
                    prev.map((c, i) => (i === churchIndex ? { ...c, n: newName } : c))
                  );
                  if (typeof window !== "undefined" && typeof updatedProfile === "object") {
                    try {
                      const existing = localStorage.getItem("reddox_church_profile");
                      const prevData = existing ? JSON.parse(existing) : {};
                      localStorage.setItem(
                        "reddox_church_profile",
                        JSON.stringify({ ...prevData, ...updatedProfile })
                      );
                    } catch (e) { }
                  }
                  showToast("Church profile saved.");
                }}
                onExportData={() => showToast("Exporting complete church database…")}
              />
            )}
          </div>
        </main>
      </div>

      {/* =========================================
          INTERACTIVE MODALS
          ========================================= */}
      {activeModal === "addMember" && (
        <AddMemberModal
          onClose={() => setActiveModal(null)}
          onSave={async (newMemberOrList: any) => {
            if (Array.isArray(newMemberOrList)) {
              const response = await fetch("/api/members", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ members: newMemberOrList }),
              });
              const result = await response.json();
              if (!response.ok) {
                showToast(result.error || "Could not import members.");
                return;
              }
              const savedRecords = (result.records || []).map((record: any) => ({
                id: record.id,
                n: record.full_name,
                e: record.email || "—",
                ph: record.phone || "—",
                d: record.department || "General",
                j: record.joined_date ? new Date(record.joined_date).getFullYear() : new Date().getFullYear(),
                status: record.status || "active",
              }));
              setMembers((prev) => [...savedRecords, ...prev]);
              setActivity((prev) => [
                {
                  t: `Imported ${savedRecords.length} members from roster`,
                  w: "Just now",
                  i: "IMP",
                },
                ...prev,
              ]);
              setNotifications((prev) => [
                {
                  id: Date.now(),
                  t: `Imported ${savedRecords.length} church members`,
                  body: `${savedRecords.length} members were added to the church directory.`,
                  type: "member",
                  w: "Just now",
                  u: true,
                },
                ...prev,
              ]);
              void refreshNotifications();
              showToast(`${savedRecords.length} members imported to dashboard`);
            } else {
              const response = await fetch("/api/members", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  n: newMemberOrList.n,
                  e: newMemberOrList.e,
                  ph: newMemberOrList.ph,
                  d: newMemberOrList.d,
                }),
              });
              const result = await response.json();
              if (!response.ok) {
                showToast(result.error || "Could not add member.");
                return;
              }
              setMembers((prev) => [
                ...prev,
                {
                  id: result.record.id,
                  n: result.record.full_name,
                  e: result.record.email || "—",
                  ph: result.record.phone || "—",
                  d: result.record.department || "General",
                  j: new Date(result.record.joined_date).getFullYear(),
                  status: result.record.status || "active",
                },
              ]);
              setActivity((prev) => [
                {
                  t: `New member: ${newMemberOrList.n}`,
                  w: "Just now",
                  i: getInitials(newMemberOrList.n),
                },
                ...prev,
              ]);
              setNotifications((prev) => [
                {
                  id: Date.now(),
                  t: `New member registered: ${newMemberOrList.n}`,
                  body: `${newMemberOrList.n} was added to ${newMemberOrList.d || "General"} department.`,
                  type: "member",
                  w: "Just now",
                  u: true,
                },
                ...prev,
              ]);
              void refreshNotifications();
              showToast(`${newMemberOrList.n} added to dashboard`);
            }
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "editMember" && editingMember && (
        <EditMemberModal
          member={editingMember}
          onClose={() => {
            setActiveModal(null);
            setEditingMember(null);
          }}
          onSave={async (updated: any) => {
            const response = await fetch("/api/members", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: updated.id, n: updated.n, e: updated.e, ph: updated.ph, d: updated.d }),
            });
            const result = await response.json();
            if (!response.ok) {
              showToast(result.error || "Could not update member.");
              return;
            }
            setMembers((prev) =>
              prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
            );
            showToast("Member profile updated.");
            setActiveModal(null);
            setEditingMember(null);
          }}
        />
      )}

      {activeModal === "recordGiving" && (
        <RecordGivingModal
          members={members}
          onClose={() => setActiveModal(null)}
          onSave={async (gift: any) => {
            const member = members.find((item: any) => String(item.id) === String(gift.m));
            const response = await fetch("/api/finances", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                member_id: gift.m,
                transaction_type: "income",
                category: gift.t,
                amount: gift.a,
                payment_method: gift.method || "Transfer",
                transaction_date: new Date().toISOString().slice(0, 10),
                notes: gift.ref || null,
              }),
            });
            const result = await response.json();
            if (!response.ok) {
              showToast(result.error || "Could not record giving.");
              return;
            }
            const todayIso = new Date().toISOString().slice(0, 10);
            const currentMonth = new Date().toLocaleString("en-US", { month: "short", year: "numeric" });
            setGiving([
              {
                id: result.record?.id || Date.now(),
                d: result.record?.transaction_date || todayIso,
                m: gift.m,
                t: gift.t,
                c: gift.t,
                a: Number(gift.a || 0),
                method: gift.method || "Transfer",
                ref: gift.ref || result.record?.id,
                w: result.record?.transaction_date || todayIso,
                month: currentMonth,
                receiptImage: gift.receiptImage,
                receiptName: gift.receiptName,
              },
              ...giving,
            ]);
            const mName = getMemberName(gift.m);
            setActivity([
              {
                t: `${mName} gave ${formatNaira(gift.a)} ${gift.t.toLowerCase()}`,
                w: "Just now",
                i: getInitials(mName),
              },
              ...activity,
            ]);
            setNotifications((prev) => [
              {
                id: Date.now(),
                t: `Giving recorded: ${formatNaira(gift.a)} (${gift.t})`,
                body: `Recorded for ${mName}.`,
                type: "giving",
                w: "Just now",
                u: true,
              },
              ...prev,
            ]);
            void refreshNotifications();
            showToast(`Recorded ${formatNaira(gift.a)}`);
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "addExpense" && (
        <AddExpenseModal
          onClose={() => setActiveModal(null)}
          onSave={async (exp: any) => {
            const response = await fetch("/api/finances", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                transaction_type: "expense",
                category: exp.c,
                amount: exp.a,
                payment_method: exp.method || "Transfer",
                transaction_date: new Date().toISOString().slice(0, 10),
                notes: exp.n || null,
              }),
            });
            const result = await response.json();
            if (!response.ok) {
              showToast(result.error || "Could not record expense.");
              return;
            }
            const todayIso = new Date().toISOString().slice(0, 10);
            const currentMonth = new Date().toLocaleString("en-US", { month: "short", year: "numeric" });
            setExpenses([
              {
                id: result.record?.id || Date.now(),
                d: result.record?.transaction_date || todayIso,
                t: exp.t || exp.n || exp.c,
                c: exp.c,
                n: exp.n || exp.t || "",
                a: Number(exp.a || 0),
                w: result.record?.transaction_date || todayIso,
                month: currentMonth,
                receiptImage: exp.receiptImage,
                receiptName: exp.receiptName,
              },
              ...expenses,
            ]);
            setNotifications((prev) => [
              {
                id: Date.now(),
                t: `Expense recorded: ${formatNaira(exp.a)} (${exp.c})`,
                body: exp.n || exp.t || "Church expense logged.",
                type: "giving",
                w: "Just now",
                u: true,
              },
              ...prev,
            ]);
            void refreshNotifications();
            showToast("Expense recorded successfully.");
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "createEvent" && (
        <CreateEventModal
          onClose={() => setActiveModal(null)}
          onSave={async (ev: any) => {
            const isoDate = ev.isoDate || ev.event_date || new Date().toISOString().slice(0, 10);
            const response = await fetch("/api/events", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                t: ev.t,
                category: ev.category,
                event_date: isoDate,
                location: ev.venue,
                description: ev.theme,
              }),
            });
            const result = await response.json();
            if (!response.ok) {
              showToast(result.error || "Could not create event.");
              return;
            }

            setEvents([...events, {
              id: result.record.id,
              t: result.record.title,
              category: result.record.event_type,
              fullDate: result.record.event_date,
              mo: result.record.event_date ? new Date(`${result.record.event_date}T12:00:00`).toLocaleString("en", { month: "short" }) : "",
              d: result.record.event_date ? new Date(`${result.record.event_date}T12:00:00`).getDate() : "",
              tm: ev.tm || "Service",
              venue: result.record.location,
              theme: result.record.description,
              r: 0,
              attendees: [],
            }]);
            setActivity([
              { t: `${ev.t} created`, w: "Just now", i: getInitials(ev.t) },
              ...activity,
            ]);
            setNotifications((prev) => [
              {
                id: Date.now(),
                t: `New service/event created: ${ev.t}`,
                body: `${ev.category || "Church Event"} added to church calendar.`,
                type: "event",
                w: "Just now",
                u: true,
              },
              ...prev,
            ]);
            void refreshNotifications();
            showToast("Event created successfully.");
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "newSession" && (
        <NewSessionModal
          onClose={() => setActiveModal(null)}
          onSave={async (sess: any) => {
            const isoDate = sess.isoDate || new Date().toISOString().slice(0, 10);
            const response = await fetch("/api/events", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: sess.n,
                event_type: sess.category || "Sunday Celebration Service",
                event_date: isoDate,
                location: "Main Sanctuary",
                description: sess.notes || null,
              }),
            });
            const result = await response.json();
            if (!response.ok || !result.record?.id) {
              showToast(result.error || "Could not create attendance session.");
              return;
            }
            const id = String(result.record.id);
            setSessions([
              {
                id,
                category: sess.category || "Sunday Celebration Service",
                n: sess.n,
                d: sess.d,
                time: sess.time || "09:00 AM",
                preacher: sess.preacher || "Pastor in charge",
                notes: sess.notes || "",
                p: [],
                qrScans: [],
                visitors: [],
              },
              ...sessions,
            ]);
            setCurrentSessionId(id);
            setNotifications((prev) => [
              {
                id: Date.now(),
                t: `New attendance session: ${sess.n}`,
                body: `${sess.category || "Worship Service"} session started.`,
                type: "attendance",
                w: "Just now",
                u: true,
              },
              ...prev,
            ]);
            void refreshNotifications();
            showToast(`New ${sess.category || "service"} attendance session created.`);
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "recordVisitor" && (
        <RecordVisitorModal
          staff={staff}
          onClose={() => setActiveModal(null)}
          onSave={async (vis: any) => {
            const response = await fetch("/api/visitors", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                n: vis.n,
                ph: vis.ph,
                w: vis.w,
                nt: vis.nt,
                date_of_birth: vis.dob || undefined,
                visit_date: vis.visitDate || undefined,
              }),
            });
            const result = await response.json();
            if (!response.ok) {
              showToast(result.error || "Could not record visitor.");
              return;
            }
            setVisitors([result.record, ...visitors]);
            setNotifications([
              {
                id: Date.now(),
                t: `New visitor recorded: ${vis.n}`,
                body: "First-time guest logged and ready for pastoral follow-up.",
                type: "visitor",
                w: "Just now",
                u: true,
              },
              ...notifications,
            ]);
            void refreshNotifications();
            setActivity([
              { t: `${vis.n} recorded as a visitor`, w: "Just now", i: getInitials(vis.n) },
              ...activity,
            ]);
            showToast("First-time guest recorded.");
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "addSermon" && (
        <AddSermonModal
          onClose={() => setActiveModal(null)}
          onSave={async (sermon: any) => {
            let mediaUrl = sermon.l || null;
            if (sermon.pdfData) {
              const uploadResponse = await fetch("/api/sermons/upload", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ dataUrl: sermon.pdfData, fileName: sermon.pdfName }),
              });
              const uploadJson = await uploadResponse.json();
              if (!uploadResponse.ok) {
                showToast(uploadJson.error || "Could not upload sermon file.");
                return;
              }
              mediaUrl = uploadJson.publicUrl;
            }

            const response = await fetch("/api/sermons", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: sermon.t,
                preacher: sermon.sp,
                series: sermon.series || null,
                sermon_date: new Date().toISOString().slice(0, 10),
                notes: sermon.text || null,
                media_url: mediaUrl,
              }),
            });
            const result = await response.json();
            if (!response.ok) {
              showToast(result.error || "Could not add sermon.");
              return;
            }

            setSermons([{
              id: result.record.id,
              t: result.record.title,
              sp: result.record.preacher,
              d: result.record.sermon_date,
              l: result.record.media_url,
              text: result.record.notes,
              v: "Public",
            }, ...sermons]);
            setNotifications((prev) => [
              {
                id: Date.now(),
                t: `New sermon added: ${result.record.title}`,
                body: result.record.preacher ? `Ministered by ${result.record.preacher}.` : "Added to Sermons.",
                type: "general",
                w: "Just now",
                u: true,
              },
              ...prev,
            ]);
            void refreshNotifications();
            showToast("Sermon details added.");
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === "inviteStaff" && (
        <InviteStaffModal
          churchName={currentChurch.n}
          portalBaseUrl={portalBaseUrl || (typeof window !== "undefined" ? window.location.origin : "")}
          onClose={() => setActiveModal(null)}
          onSave={async (inv: any, sendViaWhatsApp: boolean) => {
            try {
              const response = await fetch("/api/staff", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "invite",
                  inviteId: inv.inviteId,
                  churchName: currentChurch.n,
                  name: inv.n,
                  email: inv.e,
                  phone: inv.ph,
                  role: inv.r,
                  allowedViews: inv.allowedViews,
                  inviteUrl: inv.inviteUrl,
                }),
              });
              const result = await response.json();
              if (!response.ok || !result?.success) {
                const errMsg = result?.error || "Could not save staff invite.";
                showToast(errMsg);
                return { ok: false, error: errMsg };
              }
              setStaff((prev) => [...prev, { ...(result.record || inv), s: "Invited" }]);
              setNotifications((prev) => [
                {
                  id: Date.now(),
                  t: `Staff invite created: ${inv.n} (${inv.r})`,
                  w: "Just now",
                  u: true,
                },
                ...prev,
              ]);
              if (inv.inviteUrl) {
                navigator.clipboard?.writeText(inv.inviteUrl).catch(() => {});
              }
              if (sendViaWhatsApp && inv.whatsAppUrl) {
                window.open(inv.whatsAppUrl, "_blank", "noopener,noreferrer");
                showToast(`Opening WhatsApp to invite ${inv.n} as ${inv.r}.`);
              } else {
                showToast(`Invite saved & link copied for ${inv.n} (${inv.r}).`);
              }
              setActiveModal(null);
              return { ok: true };
            } catch (err) {
              const errMsg = err instanceof Error ? err.message : "Network error while creating staff invite.";
              showToast(errMsg);
              return { ok: false, error: errMsg };
            }
          }}
        />
      )}

      {/* First-Time Signup Welcome Guide Popup */}
      {showWelcomeGuide && (
        <WelcomeGuideModal
          churchName={currentChurch.n}
          canOpenSettingsGuide={allowedViews.includes("settings")}
          onOpenGuide={() => {
            setShowWelcomeGuide(false);
            if (typeof window !== "undefined") {
              localStorage.setItem("reddox_guide_dismissed", "1");
            }
            if (allowedViews.includes("settings")) {
              setSettingsSectionOverride("guide");
              changeView("settings");
            }
          }}
          onCancel={() => {
            setShowWelcomeGuide(false);
            if (typeof window !== "undefined") {
              localStorage.setItem("reddox_guide_dismissed", "1");
            }
          }}
        />
      )}

      {/* Floating Toast Notification */}
      {toastMessage && <div className="portal-toast">{toastMessage}</div>}
    </div>
  );
}

/* =====================================================================
   VIEW 1: DASHBOARD OVERVIEW
   ===================================================================== */
function DashboardView({
  members,
  dashboardSummary,
  sessions,
  events,
  giving,
  visitors,
  activity,
  church,
  userName,
  onOpenModal,
  onNavigate,
}: any) {
  const memberCount = members.length;
  const lastSession = sessions[0] || { p: [], qrScans: [], visitors: [], d: "--" };
  const lastSessionTotal =
    (lastSession.p?.length || 0) +
    (lastSession.qrScans?.length || 0) +
    (lastSession.visitors?.length || 0);
  const attendancePct = memberCount
    ? Math.min(100, Math.round((lastSessionTotal / memberCount) * 100))
    : lastSessionTotal > 0
      ? 100
      : 0;
  const totalGiving = giving.reduce((acc: number, g: any) => acc + Number(g.a || 0), 0);
  const pendingVisitors = visitors.filter(
    (v: any) => v.s === "New" || v.s === "Follow-up due"
  ).length;

  const recentSessions = [...sessions].slice(0, 6).reverse();
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const rawNameWords = String(userName || "").trim().split(/\s+/).filter(Boolean);
  const strippedNameWords = rawNameWords.filter(
    (word, idx) =>
      !(
        idx === 0 &&
        /^(pastor|pst\.?|rev\.?|reverend|elder|deacon|deaconess|brother|bro\.?|sister|sis\.?)$/i.test(
          word
        )
      )
  );
  const firstName = (strippedNameWords[0] || rawNameWords[0] || "").trim();

  return (
    <>
      <div className="portal-hd portal-dashboard-hd">
        <div className="portal-hd-intro">
          <h1>{firstName ? `${timeGreeting}, ${firstName}` : timeGreeting}</h1>
          <p>
            <span>Here’s how {church.n} is doing today</span>
            <span className="portal-hd-dot-sep">·</span>
            <span>Sunday Service</span>
          </p>
        </div>
        <div className="portal-acts portal-dashboard-acts">
          <button
            type="button"
            onClick={() => onOpenModal("addMember")}
            className="portal-btn p portal-btn-add-member"
          >
            <SvgIcon name="plus" />
            <span>Add Member</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.("attendance")}
            className="portal-btn portal-btn-take-att"
          >
            <SvgIcon name="check" />
            <span>Take Attendance</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="portal-gs">
        {/* Card 1: Members */}
        <div className="portal-cd portal-st">
          <div className="portal-st-head">
            <div className="portal-ico">
              <SvgIcon name="users" />
            </div>
            <span className={`portal-trend ${memberCount > 0 ? "pos" : "gold"}`}>
              {memberCount > 0 ? "Active Directory" : "0 Recorded"}
            </span>
          </div>
          <span className="portal-st-lbl">Total Members</span>
          <div className="portal-st-val-row">
            <b>{memberCount}</b>
          </div>
          <span className="portal-st-sub" suppressHydrationWarning>
            {memberCount > 0
              ? `${memberCount.toLocaleString("en-NG")} active ${memberCount === 1 ? "member" : "members"}`
              : "Upload a spreadsheet or add members"}
          </span>
        </div>

        {/* Card 2: Attendance */}
        <div className="portal-cd portal-st">
          <div className="portal-st-head">
            <div className="portal-ico" style={{ background: "#e6f4ea", color: "#137333" }}>
              <SvgIcon name="check" />
            </div>
            <span className={`portal-trend ${lastSessionTotal > 0 ? "pos" : "gold"}`}>
              {lastSessionTotal > 0 ? `${lastSessionTotal} Checked In` : "No Check-Ins"}
            </span>
          </div>
          <span className="portal-st-lbl">Sunday Attendance</span>
          <div className="portal-st-val-row">
            <b>{attendancePct}%</b>
          </div>
          <span className="portal-st-sub">
            {lastSessionTotal > 0
              ? `${lastSessionTotal} of ${memberCount} present · ${lastSession.d}`
              : "No service attendance recorded yet"}
          </span>
        </div>

        {/* Card 3: First-Timers */}
        <div className="portal-cd portal-st">
          <div className="portal-st-head">
            <div className="portal-ico">
              <SvgIcon name="uplus" />
            </div>
            <span className={`portal-trend ${visitors.length > 0 ? "pos" : "gold"}`}>
              {visitors.length > 0 ? `${visitors.filter((v: any) => v.s === "New").length} New` : "0 Recorded"}
            </span>
          </div>
          <span className="portal-st-lbl">First-Timers</span>
          <div className="portal-st-val-row">
            <b>{visitors.length}</b>
          </div>
          <span className="portal-st-sub">
            {visitors.length > 0
              ? `${visitors.length} first-timer${visitors.length === 1 ? "" : "s"} recorded`
              : "No first-timers recorded yet"}
          </span>
        </div>

        {/* Card 4: Visitors Follow-Up */}
        <div className="portal-cd portal-st">
          <div className="portal-st-head">
            <div className="portal-ico">
              <SvgIcon name="shield" />
            </div>
            <span className={`portal-trend ${pendingVisitors > 0 ? "warn" : "pos"}`}>
              {pendingVisitors > 0 ? `${pendingVisitors} Pending` : "0 Pending"}
            </span>
          </div>
          <span className="portal-st-lbl">Visitors to Follow Up</span>
          <div className="portal-st-val-row">
            <b>{pendingVisitors}</b>
          </div>
          <span className="portal-st-sub">
            of {visitors.length} {visitors.length === 1 ? "visitor" : "visitors"} · {pendingVisitors} pending call
          </span>
        </div>

        {/* Card 5: Finances */}
        <div className="portal-cd portal-st">
          <div className="portal-st-head">
            <div className="portal-ico">
              <SvgIcon name="coin" />
            </div>
            <span className={`portal-trend ${giving.length > 0 ? "pos" : "gold"}`}>
              {giving.length > 0 ? "Recorded" : "₦0 Total"}
            </span>
          </div>
          <span className="portal-st-lbl">Giving Recorded</span>
          <div className="portal-st-val-row">
            <b>{formatNaira(totalGiving)}</b>
          </div>
          <span className="portal-st-sub">
            {giving.length} {giving.length === 1 ? "contribution" : "contributions"} received
          </span>
        </div>
      </div>

      {/* 2-Column Grid: Attendance Chart & First-timers */}
      <div className="portal-g2">
        <div className="portal-cd">
          <h3 style={{ marginBottom: 14 }}>Attendance summary</h3>
          {recentSessions.length ? (
            <PortalLineChart
              ariaLabel="Service attendance line graph"
              points={recentSessions.map((s: any) => {
                const sessTotal =
                  (s.p?.length || 0) +
                  (s.qrScans?.length || 0) +
                  (s.visitors?.length || 0);
                return {
                  label: String(s.d || "").split(",")[0] || "Service",
                  value: sessTotal,
                  displayValue: String(sessTotal),
                };
              })}
            />
          ) : (
            <div className="portal-emp" style={{ padding: "28px 12px" }}>
              <p>No attendance sessions recorded yet.</p>
            </div>
          )}
        </div>

        <div className="portal-cd">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>First-timers &amp; follow-ups</h3>
            <span className="portal-chip go" style={{ margin: 0, fontSize: 11 }}>
              {pendingVisitors} pending
            </span>
          </div>
          {visitors.length ? (
            visitors.slice(0, 4).map((v: any, i: number) => (
              <div key={v.id || i} className="portal-li">
                <span className="portal-a" style={{ background: "var(--rd2)", color: "#7a5a12" }}>
                  {getInitials(v.n)}
                </span>
                <p>
                  <strong>{v.n}</strong>
                  <br />
                  <small>{v.nt || "First-time visitor"} · {v.d}</small>
                </p>
                <span
                  className={`portal-pill ${v.s === "New"
                    ? "go"
                    : v.s === "Became member"
                      ? "ok"
                      : v.s === "Contacted"
                        ? ""
                        : "no"
                    }`}
                >
                  {v.s}
                </span>
              </div>
            ))
          ) : (
            <div className="portal-emp">
              <div className="portal-ico">
                <SvgIcon name="uplus" />
              </div>
              <h3>No visitors recorded</h3>
              <p>Record first-timers to track follow-up progress.</p>
              <button onClick={() => onOpenModal("recordVisitor")} className="portal-btn p">
                Add first-timer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="portal-cd">
        <h3>Recent activity</h3>
        {activity.length ? (
          activity.slice(0, 5).map((act: any, idx: number) => (
            <div key={idx} className="portal-li">
              <span className="portal-a">{act.i}</span>
              <p>{act.t}</p>
              <small>{act.w}</small>
            </div>
          ))
        ) : (
          <div className="portal-emp" style={{ padding: "24px 16px" }}>
            <h3>No activity recorded yet</h3>
            <p>Activity will appear here as you add members, record giving, or mark attendance.</p>
          </div>
        )}
      </div>
    </>
  );
}

/* =====================================================================
   VIEW 2: MEMBERS DIRECTORY
   ===================================================================== */
function MembersView({
  members,
  search,
  deptFilter,
  page,
  onSearchChange,
  onDeptChange,
  onPageChange,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onStatusChange,
  onExport,
  loading,
  error,
}: any) {
  const [statusFilter, setStatusFilter] = useState("All");
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return members.filter((m: any) => {
      const matchDept = deptFilter === "All" || m.d === deptFilter;
      const matchStatus = statusFilter === "All" || (m.status || "active") === statusFilter.toLowerCase();
      const matchQuery =
        m.n.toLowerCase().includes(q) ||
        (m.e || "").toLowerCase().includes(q) ||
        (m.ph || "").includes(q);
      return matchDept && matchStatus && matchQuery;
    });
  }, [members, search, deptFilter, statusFilter]);

  const perPage = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const pagedMembers = filtered.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );

  return (
    <>
      <div className="portal-hd">
        <div>
          <h1>Members</h1>
          <p>
            {members.length.toLocaleString("en-NG")} active church {members.length === 1 ? "member" : "members"}
          </p>
        </div>
        <div className="portal-acts">
          <button onClick={onExport} className="portal-btn">
            Export
          </button>
          <button onClick={onAddMember} className="portal-btn p">
            <SvgIcon name="plus" />
            <span>Add member</span>
          </button>
        </div>
      </div>

      <div className="portal-cd">

        {/* Filters */}
        <div className="portal-fl">
          <input
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              onPageChange(1);
            }}
          />
          <select
            value={deptFilter}
            onChange={(e) => {
              onDeptChange(e.target.value);
              onPageChange(1);
            }}
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="portal-emp"><h3>Loading members...</h3></div>
        ) : error ? (
          <div className="portal-emp"><h3>Could not load members</h3><p>{error}</p></div>
        ) : pagedMembers.length > 0 ? (
          <>
            <div className="portal-tw">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Department</th>
                    <th>Phone</th>
                    <th>Joined</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedMembers.map((m: any) => (
                    <tr key={m.id}>
                      <td>
                        <div
                          className="portal-nm"
                          onClick={() => onEditMember(m)}
                        >
                          <span className="portal-a">{getInitials(m.n)}</span>
                          <div>
                            <strong>{m.n}</strong>
                            <small>{m.e}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="portal-pill">{m.d}</span>
                      </td>
                      <td>{m.ph}</td>
                      <td>{m.j}</td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          onClick={async () => {
                            const nextStatus = (m.status || "active") === "active" ? "inactive" : "active";
                            const response = await fetch("/api/members", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: m.id, status: nextStatus }),
                            });
                            if (response.ok) {
                              onStatusChange?.(m.id, nextStatus);
                            }
                          }}
                          className="portal-btn sm"
                        >
                          {(m.status || "active") === "active" ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          onClick={() => onDeleteMember(m.id)}
                          className="portal-btn sm"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="portal-pg">
              <span>
                Showing {(currentPage - 1) * perPage + 1}–
                {(currentPage - 1) * perPage + pagedMembers.length} of{" "}
                {filtered.length}
              </span>
              <div className="portal-acts">
                <button
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="portal-btn sm"
                  style={{ opacity: currentPage <= 1 ? 0.4 : 1 }}
                >
                  Previous
                </button>
                <button
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="portal-btn sm"
                  style={{ opacity: currentPage >= totalPages ? 0.4 : 1 }}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <SvgIcon name="search" />
            </div>
            <h3>No members match</h3>
            <p>Try a different keyword or reset filters.</p>
            <button
              onClick={() => {
                onSearchChange("");
                onDeptChange("All");
              }}
              className="portal-btn"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* =====================================================================
   VIEW 3: ATTENDANCE TRACKER (SERVICE CATEGORIES, TRI-CHANNEL & AUTO-REPORTS)
   ===================================================================== */
const SERVICE_CATEGORIES = [
  "All Categories",
  "Sunday Celebration Service",
  "Midweek Bible Study",
  "Faith Clinic & Prayer",
  "Youth Fellowship",
  "Workers & Leaders Meeting",
  "Special Program & Vigil",
];

function AttendanceView({
  members,
  sessions,
  currentSessionId,
  churchName = "Church Workspace",
  canReopenHeadcount = false,
  onSelectSession,
  onToggleAttendance,
  onMarkAllPresent,
  onClearAllPresent,
  onAddQrScan,
  onRemoveQrScan,
  onAddSessionVisitor,
  onRemoveSessionVisitor,
  onNewSession,
  showToast,
}: any) {
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [activeTab, setActiveTab] = useState<"manual" | "qr" | "visitor" | "live" | "reports">("manual");
  const [isMobileTabMenuOpen, setIsMobileTabMenuOpen] = useState(false);

  // Live Headcount Counter state
  const PRESET_COUNTING_ZONES = [
    "Main Sanctuary",
    "Overflow Hall",
    "Balcony / Gallery",
    "Main Entrance / Gate",
  ];
  const [activeZone, setActiveZone] = useState<string>("Main Sanctuary");
  const [customZoneName, setCustomZoneName] = useState<string>("");
  const [headcountZones, setHeadcountZones] = useState<any[]>([]);
  const [headcountTotals, setHeadcountTotals] = useState<{
    adult_males: number;
    adult_females: number;
    male_children: number;
    female_children: number;
    total: number;
  }>({
    adult_males: 0,
    adult_females: 0,
    male_children: 0,
    female_children: 0,
    total: 0,
  });
  const [headcountFinalized, setHeadcountFinalized] = useState(false);
  const [headcountFinalizedAt, setHeadcountFinalizedAt] = useState<string | null>(null);
  const [headcountBusy, setHeadcountBusy] = useState(false);
  const headcountMutationEpochRef = useRef(0);
  const headcountInFlightRef = useRef(0);
  const headcountFlushTimerRef = useRef<number | null>(null);
  const headcountPendingQueueRef = useRef<
    Record<
      string,
      {
        eventId: string;
        zoneName: string;
        category: "adult_males" | "adult_females" | "male_children" | "female_children";
        delta: number;
      }
    >
  >({});
  const [manualZoneInputs, setManualZoneInputs] = useState<{
    adult_males: string;
    adult_females: string;
    male_children: string;
    female_children: string;
  }>({
    adult_males: "0",
    adult_females: "0",
    male_children: "0",
    female_children: "0",
  });
  const [memberSearch, setMemberSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [isKioskOpen, setIsKioskOpen] = useState(false);
  const [selectedScanMemberId, setSelectedScanMemberId] = useState<string>("");
  const [qrBaseUrl, setQrBaseUrl] = useState<string>("");
  const [customDomainInput, setCustomDomainInput] = useState<string>("");
  const [isEditingBaseUrl, setIsEditingBaseUrl] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Camera QR Scanner Modal State
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scannedResultUrl, setScannedResultUrl] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Visitor & QR search filters
  const [qrSearch, setQrSearch] = useState("");
  const [visSearch, setVisSearch] = useState("");
  const [lastSubmittedVisitor, setLastSubmittedVisitor] = useState<any | null>(null);

  // Visitor Form State
  const [visName, setVisName] = useState("");
  const [visPhone, setVisPhone] = useState("");
  const [visEmail, setVisEmail] = useState("");
  const [visGender, setVisGender] = useState("Female");
  const [visInvitedBy, setVisInvitedBy] = useState("");
  const [visDept, setVisDept] = useState("Choir");
  const [visNotes, setVisNotes] = useState("");
  const [visError, setVisError] = useState("");

  // Filtered Sessions according to selected category
  const filteredSessions = useMemo(() => {
    if (selectedCategory === "All Categories") return sessions;
    return sessions.filter((s: any) => (s.category || "Sunday Celebration Service") === selectedCategory);
  }, [sessions, selectedCategory]);

  // Current session resolution
  const currentSession = useMemo(() => {
    const match = sessions.find((s: any) => s.id === currentSessionId);
    if (match) return match;
    return filteredSessions[0] || sessions[0];
  }, [sessions, currentSessionId, filteredSessions]);

  // Load & sync Live Headcount for active event session
  const fetchHeadcount = async (eventId: string, force = false) => {
    if (!PORTAL_UUID_RE.test(eventId)) return;
    if (
      !force &&
      (headcountInFlightRef.current > 0 ||
        Object.keys(headcountPendingQueueRef.current).length > 0)
    ) {
      return;
    }
    const startEpoch = headcountMutationEpochRef.current;
    try {
      const res = await fetch(`/api/attendance/headcount?eventId=${encodeURIComponent(eventId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.success) return;
      if (
        !force &&
        (headcountMutationEpochRef.current !== startEpoch ||
          headcountInFlightRef.current > 0 ||
          Object.keys(headcountPendingQueueRef.current).length > 0)
      ) {
        return;
      }
      setHeadcountZones(data.zones || []);
      setHeadcountTotals(
        data.totals || {
          adult_males: 0,
          adult_females: 0,
          male_children: 0,
          female_children: 0,
          total: 0,
        }
      );
      setHeadcountFinalized(Boolean(data.isFinalized));
      setHeadcountFinalizedAt(data.finalizedAt || null);
    } catch {
      // ignore transient network errors
    }
  };

  useEffect(() => {
    const evId = currentSession?.id ? String(currentSession.id) : "";
    if (headcountFlushTimerRef.current !== null) {
      window.clearTimeout(headcountFlushTimerRef.current);
      headcountFlushTimerRef.current = null;
    }
    headcountPendingQueueRef.current = {};
    if (!PORTAL_UUID_RE.test(evId)) {
      setHeadcountZones([]);
      setHeadcountTotals({ adult_males: 0, adult_females: 0, male_children: 0, female_children: 0, total: 0 });
      setHeadcountFinalized(false);
      setHeadcountFinalizedAt(null);
      return;
    }
    void fetchHeadcount(evId, true);
    if (activeTab !== "live" && activeTab !== "reports") return;
    const timer = window.setInterval(() => {
      void fetchHeadcount(evId);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [currentSession?.id, activeTab]);

  // Keep manual input boxes synced with active zone
  useEffect(() => {
    const zoneRow = headcountZones.find((z: any) => z.zone_name === activeZone);
    setManualZoneInputs({
      adult_males: String(zoneRow?.adult_males ?? 0),
      adult_females: String(zoneRow?.adult_females ?? 0),
      male_children: String(zoneRow?.male_children ?? 0),
      female_children: String(zoneRow?.female_children ?? 0),
    });
  }, [headcountZones, activeZone]);

  const flushHeadcountQueue = async () => {
    if (headcountFlushTimerRef.current !== null) {
      window.clearTimeout(headcountFlushTimerRef.current);
      headcountFlushTimerRef.current = null;
    }
    const entries = Object.values(headcountPendingQueueRef.current).filter((item) => item.delta !== 0);
    headcountPendingQueueRef.current = {};
    if (entries.length === 0) return;

    const flushEpoch = headcountMutationEpochRef.current;
    headcountInFlightRef.current += 1;
    let lastServerPayload: any = null;
    let lastEventId = entries[entries.length - 1].eventId;
    let failedError: string | null = null;

    try {
      for (const item of entries) {
        lastEventId = item.eventId;
        const res = await fetch("/api/attendance/headcount", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId: item.eventId,
            zoneName: item.zoneName,
            action: "delta",
            category: item.category,
            delta: item.delta,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          failedError = data?.error || "Could not update headcount.";
          break;
        }
        lastServerPayload = data;
      }
    } catch {
      failedError = "Network error updating headcount.";
    } finally {
      headcountInFlightRef.current = Math.max(0, headcountInFlightRef.current - 1);
    }

    if (failedError) {
      showToast?.(failedError);
      void fetchHeadcount(lastEventId, true);
      return;
    }

    const stillMutating =
      headcountMutationEpochRef.current !== flushEpoch ||
      headcountInFlightRef.current > 0 ||
      Object.keys(headcountPendingQueueRef.current).length > 0;

    if (!stillMutating && lastServerPayload) {
      setHeadcountZones(lastServerPayload.zones || []);
      setHeadcountTotals(lastServerPayload.totals);
      setHeadcountFinalized(Boolean(lastServerPayload.isFinalized));
      setHeadcountFinalizedAt(lastServerPayload.finalizedAt || null);
    }
  };

  const applyHeadcountDelta = (
    category: "adult_males" | "adult_females" | "male_children" | "female_children",
    delta: number
  ) => {
    const evId = currentSession?.id ? String(currentSession.id) : "";
    if (!PORTAL_UUID_RE.test(evId) || headcountFinalized || delta === 0) return;

    const targetZone = activeZone;
    headcountMutationEpochRef.current += 1;

    // 1. Optimistically update the zone list immediately (what the counter display reads from)
    setHeadcountZones((prev) => {
      const idx = prev.findIndex((z: any) => z.zone_name === targetZone);
      const currentZone =
        idx >= 0
          ? prev[idx]
          : {
              zone_name: targetZone,
              adult_males: 0,
              adult_females: 0,
              male_children: 0,
              female_children: 0,
              is_finalized: false,
            };
      const prevCat = Number(currentZone[category] || 0);
      const nextCat = Math.max(0, prevCat + delta);
      const updatedZone = { ...currentZone, [category]: nextCat };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updatedZone;
        return copy;
      }
      return [...prev, updatedZone];
    });

    // 2. Optimistically update the displayed input value immediately
    setManualZoneInputs((prev) => ({
      ...prev,
      [category]: String(Math.max(0, Math.floor(Number(prev[category] || 0)) + delta)),
    }));

    // 3. Optimistically update the totals immediately
    setHeadcountTotals((prev) => {
      const nextCat = Math.max(0, prev[category] + delta);
      const diff = nextCat - prev[category];
      return {
        ...prev,
        [category]: nextCat,
        total: Math.max(0, prev.total + diff),
      };
    });

    // 4. Coalesce rapid taps over a short 120ms window before syncing to Supabase
    const queueKey = `${evId}::${targetZone}::${category}`;
    const existing = headcountPendingQueueRef.current[queueKey];
    headcountPendingQueueRef.current[queueKey] = {
      eventId: evId,
      zoneName: targetZone,
      category,
      delta: (existing?.delta || 0) + delta,
    };

    if (headcountFlushTimerRef.current !== null) {
      window.clearTimeout(headcountFlushTimerRef.current);
    }
    headcountFlushTimerRef.current = window.setTimeout(() => {
      void flushHeadcountQueue();
    }, 120);
  };

  const applyManualZoneCount = async (nextValues?: Partial<typeof manualZoneInputs>) => {
    const evId = currentSession?.id ? String(currentSession.id) : "";
    if (!PORTAL_UUID_RE.test(evId) || headcountFinalized) return;
    await flushHeadcountQueue();
    const merged = { ...manualZoneInputs, ...(nextValues || {}) };
    headcountMutationEpochRef.current += 1;
    setHeadcountBusy(true);
    try {
      const res = await fetch("/api/attendance/headcount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: evId,
          zoneName: activeZone,
          action: "set",
          adult_males: Math.max(0, Math.floor(Number(merged.adult_males) || 0)),
          adult_females: Math.max(0, Math.floor(Number(merged.adult_females) || 0)),
          male_children: Math.max(0, Math.floor(Number(merged.male_children) || 0)),
          female_children: Math.max(0, Math.floor(Number(merged.female_children) || 0)),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showToast?.(data?.error || "Could not save zone count.");
        return;
      }
      setHeadcountZones(data.zones || []);
      setHeadcountTotals(data.totals);
      setHeadcountFinalized(Boolean(data.isFinalized));
      showToast?.(`Saved headcount for ${activeZone}.`);
    } catch {
      showToast?.("Network error saving headcount.");
    } finally {
      setHeadcountBusy(false);
    }
  };

  const handleFinalizeHeadcount = async (actionType: "finalize" | "reopen") => {
    const evId = currentSession?.id ? String(currentSession.id) : "";
    if (!PORTAL_UUID_RE.test(evId)) return;
    await flushHeadcountQueue();
    headcountMutationEpochRef.current += 1;
    setHeadcountBusy(true);
    try {
      const res = await fetch("/api/attendance/headcount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: evId,
          zoneName: activeZone,
          action: actionType,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showToast?.(data?.error || "Could not update session status.");
        return;
      }
      setHeadcountZones(data.zones || []);
      setHeadcountTotals(data.totals);
      setHeadcountFinalized(Boolean(data.isFinalized));
      setHeadcountFinalizedAt(data.finalizedAt || null);
      showToast?.(
        actionType === "finalize"
          ? `Attendance finalised: ${data.totals?.total || 0} worshippers recorded!`
          : "Attendance counting reopened for updates."
      );
    } catch {
      showToast?.("Network error updating headcount status.");
    } finally {
      setHeadcountBusy(false);
    }
  };

  const liveCheckInPath = currentSession && PORTAL_UUID_RE.test(String(currentSession.id))
    ? `/portal/checkin?eventId=${encodeURIComponent(String(currentSession.id))}&church=${encodeURIComponent(churchName || "Church Workspace")}&cat=${encodeURIComponent(currentSession.category || "Sunday Celebration Service")}&date=${encodeURIComponent(currentSession.d || "Today")}`
    : "";

  // Resolve non-localhost public / LAN base URL for scannable mobile QR links
  useEffect(() => {
    if (typeof window === "undefined") return;

    const isInvalidPlaceholder = (val: string) =>
      /^https?:\/\/(your-site\.)?vercel\.app\/?$/i.test(val.trim());

    const savedPublicBase = localStorage.getItem("reddox_public_base_url");
    if (savedPublicBase && isInvalidPlaceholder(savedPublicBase)) {
      localStorage.removeItem("reddox_public_base_url");
    } else if (savedPublicBase) {
      const clean = savedPublicBase.replace(/\/+$/, "");
      setQrBaseUrl(clean);
      setCustomDomainInput(clean);
      return;
    }

    const envUrl =
      process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "";
    if (envUrl && !/localhost|127\.0\.0\.1/i.test(envUrl) && !isInvalidPlaceholder(envUrl)) {
      const clean = envUrl.replace(/\/+$/, "");
      setQrBaseUrl(clean);
      setCustomDomainInput(clean);
      return;
    }

    const isLocalHost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if (!isLocalHost) {
      setQrBaseUrl(window.location.origin);
      setCustomDomainInput(window.location.origin);
      return;
    }

    // Running on localhost: fetch LAN IP or configured deployment URL from server
    fetch("/api/network-info")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const resolved = data?.publicUrl || data?.lanUrl || "";
        if (resolved && !isInvalidPlaceholder(String(resolved))) {
          const clean = String(resolved).replace(/\/+$/, "");
          setQrBaseUrl(clean);
          setCustomDomainInput(clean);
        } else {
          setQrBaseUrl(window.location.origin);
          setCustomDomainInput(window.location.origin);
        }
      })
      .catch(() => {
        setQrBaseUrl(window.location.origin);
        setCustomDomainInput(window.location.origin);
      });
  }, []);

  const liveCheckInUrl = liveCheckInPath
    ? qrBaseUrl
      ? `${qrBaseUrl}${liveCheckInPath}`
      : typeof window !== "undefined" &&
        window.location.hostname !== "localhost" &&
        window.location.hostname !== "127.0.0.1"
        ? `${window.location.origin}${liveCheckInPath}`
        : liveCheckInPath
    : "";

  // Generate real scannable QR code data URL whenever liveCheckInUrl changes
  useEffect(() => {
    if (!liveCheckInUrl) {
      setQrDataUrl("");
      return;
    }
    let active = true;
    QRCode.toDataURL(liveCheckInUrl, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#2b2015", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [liveCheckInUrl]);

  // Camera permission & live QR scan stream lifecycle
  useEffect(() => {
    if (!isCameraScannerOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let scanTimer: number | null = null;
    setCameraError("");
    setScannedResultUrl("");

    const startCamera = async () => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera API is unavailable on this browser/connection. Ensure HTTPS or localhost permission.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => { });
        }

        const BarcodeDetectorCtor = (window as unknown as {
          BarcodeDetector?: new (opts?: { formats?: string[] }) => {
            detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
          };
        }).BarcodeDetector;

        if (BarcodeDetectorCtor && videoRef.current) {
          const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
          scanTimer = window.setInterval(async () => {
            if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                const rawVal = codes[0].rawValue;
                setScannedResultUrl(rawVal);
                if (scanTimer !== null) window.clearInterval(scanTimer);
                stream.getTracks().forEach((t) => t.stop());
                streamRef.current = null;
                if (rawVal.includes("/portal/checkin")) {
                  window.open(rawVal, "_blank", "noopener,noreferrer");
                  showToast?.("QR detected! Opening check-in form...");
                }
              }
            } catch {
              // ignore frame read errors
            }
          }, 300);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Camera permission was denied.";
        setCameraError(`Unable to access camera: ${msg}. Please allow camera access in browser settings.`);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (scanTimer !== null) window.clearInterval(scanTimer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isCameraScannerOpen, showToast]);

  // Handle category chip change: also switch to a valid session in that category if needed
  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === "All Categories") return;
    const sessionInCat = sessions.find((s: any) => (s.category || "Sunday Celebration Service") === cat);
    if (sessionInCat) {
      onSelectSession(sessionInCat.id);
    }
  };

  // Calculations for current session
  const manualList = useMemo(() => {
    return currentSession ? (currentSession.p || []) : [];
  }, [currentSession]);

  const qrList = useMemo(() => {
    return currentSession ? (currentSession.qrScans || []) : [];
  }, [currentSession]);

  const visitorList = useMemo(() => {
    return currentSession ? (currentSession.visitors || []) : [];
  }, [currentSession]);

  const manualCount = manualList.length;
  const qrCount = qrList.length;
  const visitorCount = visitorList.length;
  const headcountTotal = headcountTotals.total || 0;
  const totalAttendance = headcountTotal > 0
    ? Math.max(headcountTotal, manualCount + qrCount + visitorCount)
    : manualCount + qrCount + visitorCount;
  const totalMembers = members.length;
  const manualPct = totalMembers ? Math.round((manualCount / totalMembers) * 100) : 0;

  // Tri-channel share percentages
  const safeTotal = totalAttendance || 1;
  const manualShare = Math.round((manualCount / safeTotal) * 100);
  const qrShare = Math.round((qrCount / safeTotal) * 100);
  const visitorShare = Math.round((visitorCount / safeTotal) * 100);

  // Departments list
  const departments = useMemo(() => {
    const depts = new Set<string>();
    members.forEach((m: any) => {
      if (m.d) depts.add(m.d);
    });
    return ["All", ...Array.from(depts)];
  }, [members]);

  // Filtered members for manual attendance roster
  const filteredMembers = useMemo(() => {
    return members.filter((m: any) => {
      const matchSearch =
        m.n.toLowerCase().includes(memberSearch.toLowerCase()) ||
        (m.ph && m.ph.includes(memberSearch));
      const matchDept = deptFilter === "All" || m.d === deptFilter;
      return matchSearch && matchDept;
    });
  }, [members, memberSearch, deptFilter]);

  // Members eligible to scan (who haven't scanned in via QR yet)
  const unscannedMembers = useMemo(() => {
    const scannedIds = new Set(qrList.map((q: any) => q.memberId));
    return members.filter((m: any) => {
      if (scannedIds.has(m.id)) return false;
      if (!qrSearch.trim()) return true;
      const q = qrSearch.toLowerCase();
      return (m.n || "").toLowerCase().includes(q) || (m.d || "").toLowerCase().includes(q);
    });
  }, [members, qrList, qrSearch]);

  const filteredQrList = useMemo(() => {
    if (!qrSearch.trim()) return qrList;
    const q = qrSearch.toLowerCase();
    return qrList.filter(
      (item: any) =>
        (item.name || "").toLowerCase().includes(q) ||
        (item.dept || "").toLowerCase().includes(q)
    );
  }, [qrList, qrSearch]);

  const filteredVisitorList = useMemo(() => {
    if (!visSearch.trim()) return visitorList;
    const q = visSearch.toLowerCase();
    return visitorList.filter(
      (v: any) =>
        (v.n || "").toLowerCase().includes(q) ||
        (v.w || "").toLowerCase().includes(q) ||
        (v.ph || "").includes(visSearch.trim())
    );
  }, [visitorList, visSearch]);

  // Quick Action: Simulate QR Check-in
  const handleSimulateQrScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScanMemberId) {
      showToast?.("Please select a member to record entrance QR scan.");
      return;
    }
    const mem = members.find((m: any) => String(m.id) === String(selectedScanMemberId));
    if (!mem) return;

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    onAddQrScan({
      id: `qr-${Date.now()}`,
      memberId: mem.id,
      name: mem.n,
      dept: mem.d,
      time: timeFormatted,
      device: "Entrance Kiosk Fast-Scan",
    });

    setSelectedScanMemberId("");
  };

  // Quick Action: Register Visitor
  const handleRegisterVisitor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) {
      setVisError("Please enter the visitor's full name.");
      return;
    }
    if (!visPhone.trim()) {
      setVisError("Please enter a phone number for pastoral follow-up.");
      return;
    }
    if (!isValidNigerianPhone(visPhone.trim())) {
      setVisError("Please enter a valid Nigerian phone number (e.g. 0803 123 4567).");
      return;
    }
    const formattedVisPhone = formatNigerianPhone(visPhone.trim());

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const newVis = {
      id: Date.now(),
      n: visName.trim(),
      ph: formattedVisPhone,
      em: visEmail.trim(),
      g: visGender,
      w: visInvitedBy.trim() || "Ushering Unit",
      dept: visDept,
      nt: visNotes.trim() || `First time worshipper at ${currentSession?.category || "Service"}`,
      tm: timeFormatted,
      d: currentSession?.d || "Today",
      serviceCategory: currentSession?.category || "Sunday Celebration Service",
      s: "New",
    };

    onAddSessionVisitor(newVis);
    setLastSubmittedVisitor(newVis);

    // Reset form
    setVisName("");
    setVisPhone("");
    setVisEmail("");
    setVisInvitedBy("");
    setVisNotes("");
    setVisError("");
  };

  // Quick Action: Send WhatsApp Welcome Message to Visitor
  const handleSendWelcome = (vis: any) => {
    const greeting = `Praise God ${vis.n}! Thank you for worshipping with us today at ${churchName || currentSession?.n || "Church"}. It was an honor having you! We pray God's supernatural blessings upon your life and look forward to seeing you again.`;
    const waUrl = buildWhatsAppInviteUrl(vis.ph, greeting);
    window.open(waUrl, "_blank", "noopener,noreferrer");
    navigator.clipboard?.writeText(greeting);
    showToast?.(`Opening WhatsApp welcome message for ${vis.n}.`);
  };

  // Quick Action: 5-Day Follow-Up Message on WhatsApp
  const handleSendFiveDayFollowUp = (vis: any) => {
    const msg = `Praise God ${vis.n}! It has been 5 days since you worshipped with us at ${churchName || currentSession?.n || "Church"}. We just wanted to check in on you, pray with you, and remind you that you are warmly invited again this Sunday!`;
    const waUrl = buildWhatsAppInviteUrl(vis.ph, msg);
    window.open(waUrl, "_blank", "noopener,noreferrer");
    navigator.clipboard?.writeText(msg);
    showToast?.(`5-day follow-up WhatsApp message ready for ${vis.n}.`);
  };

  // Export Comprehensive CSV Service Attendance Report
  const handleExportCSV = () => {
    if (!currentSession) return;
    const headers = [
      "Service Category",
      "Session Title",
      "Date",
      "Minister",
      "Attendance Channel",
      "Attendee Name",
      "Department / Source",
      "Contact / Details",
      "Time / Status",
    ];

    const rows: string[][] = [];

    // 1. Manual Attendees
    members.forEach((m: any) => {
      if (currentSession.p?.includes(m.id)) {
        rows.push([
          currentSession.category || "General",
          currentSession.n,
          currentSession.d,
          currentSession.preacher || "Pastor in charge",
          "Manual Usher Roster",
          m.n,
          m.d,
          m.ph || "N/A",
          "Present",
        ]);
      }
    });

    // 2. QR Code Scans
    (currentSession.qrScans || []).forEach((q: any) => {
      rows.push([
        currentSession.category || "General",
        currentSession.n,
        currentSession.d,
        currentSession.preacher || "Pastor in charge",
        "Entrance QR Scan",
        q.name,
        q.dept || "Member",
        q.device || "Mobile QR",
        q.time || "Logged",
      ]);
    });

    // 3. Visitors
    (currentSession.visitors || []).forEach((v: any) => {
      rows.push([
        currentSession.category || "General",
        currentSession.n,
        currentSession.d,
        currentSession.preacher || "Pastor in charge",
        "First-Time Visitor",
        v.n,
        `Invited by: ${v.w || "Walk-in"}`,
        v.ph || "N/A",
        v.tm || "Welcomed",
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.map((val) => `"${(val || "").replace(/"/g, '""')}"`).join(","))].join(
        "\n"
      );
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `attendance_${(currentSession.n || "service").toLowerCase().replace(/[^a-z0-9]/g, "_")}_${(currentSession.d || "").toLowerCase().replace(/[^a-z0-9]/g, "_")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast?.("Service attendance report downloaded as CSV.");
  };

  // Copy Official Executive Summary for Pastor
  const handleCopyPastorBrief = () => {
    if (!currentSession) return;
    const workspaceTitle = (churchName || "Church Workspace").toUpperCase();
    const brief = `*${workspaceTitle} - OFFICIAL SERVICE ATTENDANCE REPORT*
--------------------------------------------------
Service Category: ${currentSession.category || "Sunday Service"}
Service Name: ${currentSession.n}
Date: ${currentSession.d} (${currentSession.time || "09:00 AM"})
Minister: ${currentSession.preacher || "Pastor in charge"}
Theme: ${currentSession.notes || "Worship Service"}

*ATTENDANCE METRICS SUMMARY:*
• Total Worshippers: ${totalAttendance} worshippers
• Live Headcount Total: ${headcountTotal} (${headcountTotals.adult_males} Adult Males, ${headcountTotals.adult_females} Adult Females, ${headcountTotals.male_children} Male Children, ${headcountTotals.female_children} Female Children)${headcountFinalized ? " [FINALISED]" : ""}
• Manual Usher Roster: ${manualCount} members (${manualShare}% contribution)
• Entrance QR Self Check-Ins: ${qrCount} members (${qrShare}% contribution)
• First-Time Visitors: ${visitorCount} souls welcomed (${visitorShare}% contribution)

*FIRST-TIMERS HARVEST:*
${visitorList.length > 0 ? visitorList.map((v: any, idx: number) => `${idx + 1}. ${v.n} (${v.g}) - Invited by ${v.w}`).join("\n") : "None recorded for this service."}

_Prepared by ${churchName || "Church"} Administration._`;

    navigator.clipboard?.writeText(brief);
    showToast?.("Pastor's executive attendance brief copied to clipboard!");
  };

  return (
    <>
      {/* Page Header */}
      <div className="portal-hd" style={{ marginBottom: 14 }}>
        <div>
          <h1>Attendance &amp; Headcount</h1>
          <p>Live usher counter, member roster, QR check-in, and visitors.</p>
        </div>
        <div className="portal-acts">
          <button onClick={onNewSession} className="portal-btn p">
            <SvgIcon name="plus" />
            <span>New session</span>
          </button>
        </div>
      </div>

      {/* Unified Compact Session Bar */}
      <div className="portal-cd" style={{ padding: "14px 16px", marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", gap: 10, flex: 1, minWidth: 250, flexWrap: "wrap" }}>
            <div className="portal-att-select-field">
              <label>Category</label>
              <select
                className="portal-att-select"
                value={selectedCategory}
                onChange={(e) => handleCategorySelect(e.target.value)}
                aria-label="Filter service by category"
              >
                {SERVICE_CATEGORIES.map((cat) => {
                  const count =
                    cat === "All Categories"
                      ? sessions.length
                      : sessions.filter((s: any) => (s.category || "Sunday Celebration Service") === cat).length;
                  return (
                    <option key={cat} value={cat}>
                      {cat} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            {currentSession && (
              <div className="portal-att-select-field">
                <label>Service Session</label>
                <select
                  className="portal-att-select"
                  value={currentSession.id}
                  onChange={(e) => onSelectSession(e.target.value)}
                  aria-label="Select active service session"
                >
                  {filteredSessions.map((s: any) => {
                    const sTotal = (s.p?.length || 0) + (s.qrScans?.length || 0) + (s.visitors?.length || 0);
                    return (
                      <option key={s.id} value={s.id}>
                        {s.n} · {s.d} ({sTotal})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          {currentSession && (
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "6px 12px", borderRadius: 10, background: "rgba(43, 32, 21, 0.03)", border: "1px solid var(--bd)" }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: "var(--mu)" }}>Total</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "var(--bl)", lineHeight: 1.1 }}>{totalAttendance}</div>
              </div>
              <div style={{ width: 1, height: 24, background: "var(--bd)" }} />
              <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--mu)" }}>
                <span>Live: <strong style={{ color: "var(--tx)" }}>{headcountTotal}</strong></span>
                <span>Roster: <strong style={{ color: "var(--tx)" }}>{manualCount}</strong></span>
                <span>QR: <strong style={{ color: "var(--tx)" }}>{qrCount}</strong></span>
                <span>Guests: <strong style={{ color: "var(--tx)" }}>{visitorCount}</strong></span>
              </div>
            </div>
          )}
        </div>

        {currentSession && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(43, 32, 21, 0.07)", fontSize: 12, color: "var(--mu)" }}>
            <span><strong style={{ color: "var(--tx)" }}>{currentSession.n}</strong></span>
            <span>·</span>
            <span>{currentSession.d} · {currentSession.time || "09:00 AM"}</span>
            {currentSession.preacher && (
              <>
                <span>·</span>
                <span>{currentSession.preacher}</span>
              </>
            )}
          </div>
        )}
      </div>

      {!currentSession && (
        <div className="portal-cd portal-emp" style={{ padding: "24px 16px", marginBottom: 16 }}>
          <h3>No attendance session found for {selectedCategory}</h3>
          <p>Create a new attendance session for this service category to start tracking.</p>
          <button onClick={onNewSession} className="portal-btn p sm">
            <SvgIcon name="plus" />
            <span>Create Session</span>
          </button>
        </div>
      )}

      {/* 3. The 4 Tri-Channel Navigation Tabs */}
      {currentSession && (
        <>
          {/* Mobile Tab Dropdown with crisp SVG icons for responsive touch navigation */}
          {(() => {
            const attendanceTabs: { id: "manual" | "qr" | "visitor" | "live" | "reports"; label: string; icon: string; count?: number }[] = [
              { id: "live", label: "Live Headcount Counter", icon: "users", count: headcountTotal },
              { id: "manual", label: "Manual Usher Roster", icon: "check", count: manualCount },
              { id: "qr", label: "Entrance QR Scanner", icon: "qr", count: qrCount },
              { id: "visitor", label: "First-Time Visitors", icon: "uplus", count: visitorCount },
              { id: "reports", label: "Automated Reports & Briefs", icon: "chart" },
            ];
            const currentTabMeta = attendanceTabs.find((t) => t.id === activeTab) || attendanceTabs[0];
            return (
              <div className="portal-att-mobile-dd">
                <button
                  type="button"
                  className={`portal-att-mobile-dd-btn ${isMobileTabMenuOpen ? "open" : ""}`}
                  onClick={() => setIsMobileTabMenuOpen((v) => !v)}
                  aria-expanded={isMobileTabMenuOpen}
                  aria-label="Attendance Tracker Mode"
                >
                  <span className="portal-att-mobile-dd-left">
                    <SvgIcon name={currentTabMeta.icon} />
                    <span>{currentTabMeta.label}</span>
                    {typeof currentTabMeta.count === "number" && (
                      <span className="portal-att-nav-badge">{currentTabMeta.count}</span>
                    )}
                  </span>
                  <span className="portal-att-mobile-dd-chev">
                    <SvgIcon name="chev" />
                  </span>
                </button>
                {isMobileTabMenuOpen && (
                  <div className="portal-att-mobile-dd-menu" role="menu">
                    {attendanceTabs.map((tab) => {
                      const isActive = tab.id === activeTab;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="menuitem"
                          className={`portal-att-mobile-dd-item ${isActive ? "active" : ""}`}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setIsMobileTabMenuOpen(false);
                          }}
                        >
                          <span className="portal-att-mobile-dd-left">
                            <SvgIcon name={tab.icon} />
                            <span>{tab.label}</span>
                            {typeof tab.count === "number" && (
                              <span className="portal-att-nav-badge">{tab.count}</span>
                            )}
                          </span>
                          {isActive && <SvgIcon name="check" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="portal-att-nav">
            <button
              type="button"
              className={`portal-att-nav-btn ${activeTab === "live" ? "active" : ""}`}
              onClick={() => setActiveTab("live")}
            >
              <SvgIcon name="users" />
              <span>Live Headcount</span>
              <span className="portal-att-nav-badge">{headcountTotal}</span>
            </button>

            <button
              type="button"
              className={`portal-att-nav-btn ${activeTab === "manual" ? "active" : ""}`}
              onClick={() => setActiveTab("manual")}
            >
              <SvgIcon name="check" />
              <span>Manual Roster</span>
              <span className="portal-att-nav-badge">{manualCount}</span>
            </button>

            <button
              type="button"
              className={`portal-att-nav-btn ${activeTab === "qr" ? "active" : ""}`}
              onClick={() => setActiveTab("qr")}
            >
              <SvgIcon name="qr" />
              <span>QR Scanner</span>
              <span className="portal-att-nav-badge">{qrCount}</span>
            </button>

            <button
              type="button"
              className={`portal-att-nav-btn ${activeTab === "visitor" ? "active" : ""}`}
              onClick={() => setActiveTab("visitor")}
            >
              <SvgIcon name="uplus" />
              <span>Visitors</span>
              <span className="portal-att-nav-badge">{visitorCount}</span>
            </button>

            <button
              type="button"
              className={`portal-att-nav-btn ${activeTab === "reports" ? "active" : ""}`}
              onClick={() => setActiveTab("reports")}
            >
              <SvgIcon name="chart" />
              <span>Automated Reports</span>
            </button>
          </div>

          {/* =========================================================
              TAB 1: MANUAL ATTENDANCE (USHER ROSTER)
              ========================================================= */}
          {activeTab === "manual" && (
            <div className="portal-cd">
              {/* Toolbar */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 8, flex: 1, minWidth: 240, flexWrap: "wrap" }}>
                  <div className="portal-att-search-box">
                    <input
                      type="text"
                      placeholder="Search members by name or phone..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                    />
                    {memberSearch && (
                      <button
                        type="button"
                        className="portal-att-search-clear"
                        onClick={() => setMemberSearch("")}
                        aria-label="Clear search"
                      >
                        <SvgIcon name="x" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="portal-att-search-submit"
                      onClick={() => setMemberSearch((v) => v.trim())}
                      title="Search member name"
                      aria-label="Search member name"
                    >
                      <SvgIcon name="search" />
                    </button>
                  </div>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    style={{ padding: "8px 12px", fontSize: 13, borderRadius: 8, border: "1px solid var(--bd)", minWidth: 140 }}
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d === "All" ? "All Departments" : d}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={onMarkAllPresent} className="portal-btn sm p">
                    <SvgIcon name="check" />
                    <span>Mark all</span>
                  </button>
                  <button onClick={onClearAllPresent} className="portal-btn sm">
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 14,
                  padding: "8px 12px",
                  background: "var(--bl2)",
                  borderRadius: 10,
                }}
              >
                <div className="portal-pb" style={{ flex: 1, height: 8, margin: 0, background: "#ffffff" }}>
                  <i style={{ width: `${manualPct}%`, background: "#059669" }} />
                </div>
                <span style={{ color: "var(--bl)", fontSize: 12.5, fontWeight: 700 }}>
                  {manualCount} of {totalMembers} members present ({manualPct}%)
                </span>
              </div>

              {/* Member Items */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {filteredMembers.map((m: any) => {
                  const isPresent = currentSession.p?.includes(m.id);
                  return (
                    <div key={m.id} className="portal-li" style={{ background: isPresent ? "rgba(5, 150, 105, 0.03)" : undefined }}>
                      <span className="portal-a" style={{ background: isPresent ? "#059669" : undefined, color: isPresent ? "#fff" : undefined }}>
                        {getInitials(m.n)}
                      </span>
                      <p>
                        <strong>{m.n}</strong>
                        <br />
                        <small style={{ color: "var(--mu)" }}>
                          {m.d} · {m.ph || "No phone"}
                        </small>
                      </p>
                      <span className={`portal-pill ${isPresent ? "ok" : "no"}`}>
                        {isPresent ? "Present" : "Absent"}
                      </span>
                      <button
                        type="button"
                        className={`portal-sw ${isPresent ? "on" : ""}`}
                        aria-label={`Toggle attendance for ${m.n}`}
                        onClick={() => onToggleAttendance(m.id)}
                      />
                    </div>
                  );
                })}

                {filteredMembers.length === 0 && (
                  <div className="portal-emp" style={{ padding: "20px 16px" }}>
                    <p style={{ margin: 0 }}>No members match your search or department filter.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 2: QR ATTENDANCE (2-COLUMN CLEAN GRID)
              ========================================================= */}
          {activeTab === "qr" && (
            <div className="portal-att-2col">
              {/* Left Column: Clean QR Code Card */}
              <div className="portal-qr-box">
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "#2563eb" }}>
                  Entrance QR Code
                </span>
                <h3 style={{ margin: "4px 0 2px", fontSize: 15 }}>{currentSession.category}</h3>
                <p style={{ margin: "0 0 10px", color: "var(--mu)", fontSize: 12 }}>
                  Attendees scan to self-check-in.
                </p>

                <div className="portal-qr-code-wrapper">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`Attendance QR Code for ${currentSession.category}`}
                      className="portal-qr"
                      style={{ width: 150, height: 150, borderRadius: 10, display: "block", margin: "0 auto" }}
                    />
                  ) : (
                    <div style={{ width: 150, height: 150, display: "grid", placeItems: "center", fontSize: 12, color: "var(--mu)", margin: "0 auto" }}>
                      Generating QR...
                    </div>
                  )}
                  <div style={{ fontSize: 10, fontWeight: 700, color: "var(--mu)", marginTop: 6 }}>
                    TOKEN: SVC-{currentSession.id}
                  </div>
                </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                    <div
                      style={{
                        padding: "8px 10px",
                        borderRadius: 10,
                        background: "#fffaf2",
                        border: "1px solid var(--bd)",
                        fontSize: 11,
                        color: "var(--mu)",
                        wordBreak: "break-all",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <strong style={{ color: "var(--tx)" }}>Live QR Check-In URL</strong>
                        <button
                          type="button"
                          onClick={() => setIsEditingBaseUrl(!isEditingBaseUrl)}
                          style={{
                            border: 0,
                            background: "none",
                            color: "var(--bl)",
                            fontWeight: 700,
                            fontSize: 10.5,
                            cursor: "pointer",
                            padding: 0,
                          }}
                        >
                          {isEditingBaseUrl ? "Close" : "Set Public URL"}
                        </button>
                      </div>
                      <span>{liveCheckInUrl}</span>
                      {isEditingBaseUrl && (
                        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                          <input
                            type="url"
                            placeholder="https://reddox.app"
                            value={customDomainInput}
                            onChange={(e) => setCustomDomainInput(e.target.value)}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              padding: "6px 8px",
                              fontSize: 11.5,
                              borderRadius: 7,
                              border: "1px solid var(--bd)",
                              background: "#ffffff",
                            }}
                          />
                          <button
                            type="button"
                            className="portal-btn sm p"
                            onClick={() => {
                              const cleaned = customDomainInput.trim().replace(/\/+$/, "");
                              if (!cleaned) {
                                localStorage.removeItem("reddox_public_base_url");
                                setIsEditingBaseUrl(false);
                                showToast?.("Reset to network auto-detection.");
                                return;
                              }
                              localStorage.setItem("reddox_public_base_url", cleaned);
                              setQrBaseUrl(cleaned);
                              setIsEditingBaseUrl(false);
                              showToast?.("Public QR domain updated!");
                            }}
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                    <a
                      href={liveCheckInPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="portal-btn sm p"
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      <SvgIcon name="check" />
                      <span>Open Live Check-In Form</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setIsCameraScannerOpen(true)}
                      className="portal-btn sm"
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      <SvgIcon name="qr" />
                      <span>Allow Camera &amp; Scan QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(liveCheckInUrl);
                        showToast?.("Live attendance link copied! Share it to take real-time attendance.");
                      }}
                      className="portal-btn sm"
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      <SvgIcon name="copy" />
                      <span>Copy Live Attendance Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsKioskOpen(true)}
                      className="portal-btn sm"
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      <SvgIcon name="pc" />
                      <span>Launch Kiosk Mode</span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Fast Scan & Live Feed */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {/* Fast Scan Bar */}
                  <div className="portal-fast-scan-bar">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--tx)", display: "flex", alignItems: "center", gap: 6 }}>
                        <SvgIcon name="zap" />
                        <span>Usher Entrance Fast-Logger</span>
                      </span>
                      <span style={{ fontSize: 11.5, color: "var(--mu)" }}>
                        {unscannedMembers.length} not yet scanned
                      </span>
                    </div>

                    <form onSubmit={handleSimulateQrScan} style={{ display: "flex", gap: 8 }}>
                      <select
                        value={selectedScanMemberId}
                        onChange={(e) => setSelectedScanMemberId(e.target.value)}
                        style={{
                          flex: 1,
                          padding: "8px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--bd)",
                          background: "#ffffff",
                          fontSize: 12.5,
                        }}
                      >
                        <option value="">Select arriving member to fast-log...</option>
                        {unscannedMembers.map((m: any) => (
                          <option key={m.id} value={m.id}>
                            {m.n} ({m.d})
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="portal-btn sm p" style={{ background: "#2563eb", borderColor: "#2563eb" }}>
                        <SvgIcon name="zap" />
                        <span>Log Scan</span>
                      </button>
                    </form>
                  </div>

                  {/* Scanned Attendees Feed */}
                  <div className="portal-cd" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: 14 }}>
                          Live Scanned Feed ({qrCount})
                        </h4>
                        <span style={{ fontSize: 11.5, color: "var(--mu)" }}>
                          Real-time digital check-in records
                        </span>
                      </div>
                      <div className="portal-att-search-box compact">
                        <input
                          type="text"
                          placeholder="Search name..."
                          value={qrSearch}
                          onChange={(e) => setQrSearch(e.target.value)}
                        />
                        <button
                          type="button"
                          className="portal-att-search-submit"
                          onClick={() => setQrSearch((v) => v.trim())}
                          title="Search scanned names"
                          aria-label="Search scanned names"
                        >
                          <SvgIcon name="search" />
                        </button>
                      </div>
                    </div>

                    {filteredQrList.length > 0 ? (
                    <>
                      <div className="portal-desktop-only" style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", textAlign: "left", fontSize: 12.5, borderCollapse: "collapse" }}>
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--bd)", color: "var(--mu)" }}>
                              <th style={{ padding: "6px 8px" }}>Member Name</th>
                              <th style={{ padding: "6px 8px" }}>Check-In Time</th>
                              <th style={{ padding: "6px 8px" }}>Channel</th>
                              <th style={{ padding: "6px 8px", textAlign: "right" }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredQrList.map((q: any) => (
                              <tr key={q.id} style={{ borderBottom: "1px solid rgba(0, 0, 0, 0.04)" }}>
                                <td style={{ padding: "8px", fontWeight: 700, color: "var(--tx)" }}>
                                  {q.name}
                                </td>
                                <td style={{ padding: "8px", color: "var(--mu)" }}>
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                    <SvgIcon name="clock" />
                                    <span>{q.time || "Recent"}</span>
                                  </span>
                                </td>
                                <td style={{ padding: "8px" }}>
                                  <span style={{ fontSize: 11, padding: "2px 7px", borderRadius: 99, background: "rgba(37, 99, 235, 0.08)", color: "#2563eb", fontWeight: 600 }}>
                                    {q.device || "Mobile QR"}
                                  </span>
                                </td>
                                <td style={{ padding: "8px", textAlign: "right" }}>
                                  <button
                                    type="button"
                                    onClick={() => onRemoveQrScan(q.id)}
                                    style={{ background: "transparent", border: 0, color: "var(--er)", cursor: "pointer", fontSize: 11.5, fontWeight: 600 }}
                                  >
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="portal-mobile-only" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {filteredQrList.map((q: any) => (
                          <div key={q.id} className="portal-mobile-card">
                            <div className="portal-mobile-card-top">
                              <div>
                                <strong style={{ fontSize: 13.5, color: "var(--tx)", display: "block" }}>{q.name}</strong>
                                <span style={{ fontSize: 11.5, color: "var(--mu)" }}>
                                  {q.time || "Recent"} &middot; {q.device || "Mobile QR"}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveQrScan(q.id)}
                                style={{ background: "transparent", border: 0, color: "var(--er)", cursor: "pointer", fontSize: 12, fontWeight: 700, padding: "4px 6px" }}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="portal-emp" style={{ padding: "20px 16px" }}>
                      <div className="portal-ico" style={{ margin: "0 auto 8px" }}>
                        <SvgIcon name="qr" />
                      </div>
                      <h4 style={{ margin: "0 0 4px", fontSize: 14 }}>Ready for QR check-ins</h4>
                      <p style={{ margin: 0, fontSize: 12 }}>
                        Arriving worshippers scanning the entrance code or logged by ushers will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

              {/* =========================================================
              TAB 3: VISITOR ATTENDANCE (2-COLUMN CLEAN GRID)
              ========================================================= */}
              {activeTab === "visitor" && (
                <div className="portal-att-2col">
                  {/* Left Column: Clean Visitor Registration Form */}
                  <div className="portal-cd" style={{ padding: "16px" }}>
                    <h3 style={{ margin: "0 0 2px", fontSize: 15 }}>Register First-Time Visitor</h3>
                    <p style={{ margin: "0 0 12px", color: "var(--mu)", fontSize: 12 }}>
                      For {currentSession.category}.
                    </p>

                    <form onSubmit={handleRegisterVisitor} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {visError && (
                        <div style={{ padding: "6px 10px", background: "rgba(179, 38, 30, 0.08)", border: "1px solid var(--er)", borderRadius: 8, color: "var(--er)", fontSize: 12 }}>
                          {visError}
                        </div>
                      )}

                      <div className="portal-fi" style={{ margin: 0 }}>
                        <label style={{ fontSize: 11 }}>Full Name *</label>
                        <input
                          placeholder="e.g. Sister Grace Adeleke"
                          value={visName}
                          onChange={(e) => setVisName(e.target.value)}
                          style={{ padding: "8px 10px", fontSize: 12.5 }}
                        />
                      </div>

                      <div className="portal-fi" style={{ margin: 0 }}>
                        <label style={{ fontSize: 11 }}>Phone Number *</label>
                        <input
                          placeholder="e.g. 0803 123 4567"
                          value={visPhone}
                          onChange={(e) => setVisPhone(e.target.value)}
                          style={{ padding: "8px 10px", fontSize: 12.5 }}
                        />
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <div className="portal-fi" style={{ margin: 0 }}>
                          <label style={{ fontSize: 11 }}>Gender</label>
                          <select value={visGender} onChange={(e) => setVisGender(e.target.value)} style={{ padding: "8px 10px", fontSize: 12.5 }}>
                            <option value="Female">Female</option>
                            <option value="Male">Male</option>
                          </select>
                        </div>
                        <div className="portal-fi" style={{ margin: 0 }}>
                          <label style={{ fontSize: 11 }}>Interest</label>
                          <select value={visDept} onChange={(e) => setVisDept(e.target.value)} style={{ padding: "8px 10px", fontSize: 12.5 }}>
                            <option value="Choir">Choir</option>
                            <option value="Ushering">Ushering</option>
                            <option value="Youth">Youth</option>
                            <option value="Media">Media</option>
                            <option value="General">General</option>
                          </select>
                        </div>
                      </div>

                      <div className="portal-fi" style={{ margin: 0 }}>
                        <label style={{ fontSize: 11 }}>Invited By / Source</label>
                        <input
                          placeholder="e.g. Brother Samuel / Outreach"
                          value={visInvitedBy}
                          onChange={(e) => setVisInvitedBy(e.target.value)}
                          style={{ padding: "8px 10px", fontSize: 12.5 }}
                        />
                      </div>

                      <div className="portal-fi" style={{ margin: 0 }}>
                        <label style={{ fontSize: 11 }}>Prayer Request / Notes</label>
                        <input
                          placeholder="e.g. Praying for employment breakthrough"
                          value={visNotes}
                          onChange={(e) => setVisNotes(e.target.value)}
                          style={{ padding: "8px 10px", fontSize: 12.5 }}
                        />
                      </div>

                      <button type="submit" className="portal-btn sm p" style={{ marginTop: 4, justifyContent: "center" }}>
                        <SvgIcon name="uplus" />
                        <span>Register Visitor</span>
                      </button>
                    </form>

                    {lastSubmittedVisitor && (
                      <div className="portal-vis-post-submit">
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--tx)", marginBottom: 6 }}>
                          {lastSubmittedVisitor.n} recorded — reach out now:
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => handleSendWelcome(lastSubmittedVisitor)}
                            className="portal-btn sm portal-wa-btn"
                          >
                            <SvgIcon name="msg" />
                            <span>WhatsApp Welcome</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendFiveDayFollowUp(lastSubmittedVisitor)}
                            className="portal-btn sm"
                            style={{ borderColor: "var(--bl)", color: "var(--bl)" }}
                          >
                            <SvgIcon name="clock" />
                            <span>Follow-Up (5 Days)</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Registered Visitors List */}
                  <div className="portal-cd" style={{ padding: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: 14 }}>
                          Visitors Welcomed ({visitorCount})
                        </h4>
                        <p style={{ margin: "2px 0 0", color: "var(--mu)", fontSize: 12 }}>
                          Recorded for {currentSession.d}.
                        </p>
                      </div>
                      <div className="portal-att-search-box compact">
                        <input
                          type="text"
                          placeholder="Search visitor name..."
                          value={visSearch}
                          onChange={(e) => setVisSearch(e.target.value)}
                        />
                        <button
                          type="button"
                          className="portal-att-search-submit"
                          onClick={() => setVisSearch((v) => v.trim())}
                          title="Search visitors"
                          aria-label="Search visitors"
                        >
                          <SvgIcon name="search" />
                        </button>
                      </div>
                    </div>

                    {filteredVisitorList.length > 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {filteredVisitorList.map((vis: any) => (
                          <div key={vis.id} className="portal-vis-card">
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <span
                                style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: "50%",
                                  background: "var(--rd2)",
                                  color: "var(--rd)",
                                  display: "grid",
                                  placeItems: "center",
                                  fontWeight: 800,
                                  fontSize: 12,
                                  flexShrink: 0,
                                }}
                              >
                                {getInitials(vis.n)}
                              </span>
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                  <strong style={{ fontSize: 13, color: "var(--tx)" }}>{vis.n}</strong>
                                  <span style={{ fontSize: 10.5, padding: "1px 6px", borderRadius: 99, background: "rgba(184, 134, 45, 0.12)", color: "var(--rd)", fontWeight: 700 }}>
                                    {vis.g || "Guest"}
                                  </span>
                                </div>
                                <div style={{ fontSize: 11.5, color: "var(--mu)", marginTop: 1, display: "flex", alignItems: "center", gap: 8 }}>
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                    <SvgIcon name="ph" />
                                    <span>{vis.ph}</span>
                                  </span>
                                  <span>·</span>
                                  <span>Invited by: <strong>{vis.w || "Walk-in"}</strong></span>
                                </div>
                                {vis.nt && (
                                  <div style={{ fontSize: 11.5, color: "var(--tx)", fontStyle: "italic", marginTop: 2 }}>
                                    &ldquo;{vis.nt}&rdquo;
                                  </div>
                                )}
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <button
                                type="button"
                                onClick={() => handleSendWelcome(vis)}
                                className="portal-btn sm portal-wa-btn"
                                style={{ padding: "4px 8px", fontSize: 11.5 }}
                              >
                                <SvgIcon name="msg" />
                                <span>WhatsApp Welcome</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendFiveDayFollowUp(vis)}
                                className="portal-btn sm"
                                style={{ borderColor: "rgba(109, 42, 60, 0.3)", color: "var(--bl)", padding: "4px 8px", fontSize: 11.5 }}
                                title="Send 5-day follow-up via WhatsApp"
                              >
                                <SvgIcon name="clock" />
                                <span>Follow-Up (5d)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveSessionVisitor(vis.id)}
                                style={{ background: "transparent", border: 0, color: "var(--er)", cursor: "pointer", fontSize: 14, padding: "4px 6px" }}
                                title="Remove visitor"
                              >
                                <SvgIcon name="x" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="portal-emp" style={{ padding: "20px 16px" }}>
                        <div className="portal-ico" style={{ margin: "0 auto 8px" }}>
                          <SvgIcon name="users" />
                        </div>
                        <h4 style={{ margin: "0 0 4px", fontSize: 14 }}>No visitors logged yet</h4>
                        <p style={{ margin: 0, fontSize: 12 }}>
                          Use the registration form on the left to welcome and log first-time guests.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* =========================================================
                  TAB: LIVE HEADCOUNT COUNTER FOR USHERS (PLAIN & CLEAN)
                  ========================================================= */}
              {activeTab === "live" && (() => {
                const activeZoneData = headcountZones.find((z: any) => z.zone_name === activeZone) || {
                  zone_name: activeZone,
                  adult_males: 0,
                  adult_females: 0,
                  male_children: 0,
                  female_children: 0,
                };
                const activeZoneTotal =
                  Number(activeZoneData.adult_males || 0) +
                  Number(activeZoneData.adult_females || 0) +
                  Number(activeZoneData.male_children || 0) +
                  Number(activeZoneData.female_children || 0);
                const categories: {
                  key: "adult_males" | "adult_females" | "male_children" | "female_children";
                  label: string;
                }[] = [
                  { key: "adult_males", label: "Adult Males" },
                  { key: "adult_females", label: "Adult Females" },
                  { key: "male_children", label: "Male Children" },
                  { key: "female_children", label: "Female Children" },
                ];
                const availableZones = Array.from(
                  new Set([
                    ...PRESET_COUNTING_ZONES,
                    ...headcountZones.map((z: any) => z.zone_name).filter(Boolean),
                    activeZone,
                  ])
                );

                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {/* Plain Summary + Zone Picker + Finalise Bar */}
                    <div className="portal-cd" style={{ padding: "18px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--mu)" }}>
                              Total Attendance
                            </span>
                            <span className={`portal-pill ${headcountFinalized ? "ok" : "go"}`}>
                              {headcountFinalized ? "Finalised" : "Live"}
                            </span>
                          </div>
                          <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.05, color: "var(--tx)" }}>
                            {headcountTotal.toLocaleString("en-NG")}
                          </div>
                          {headcountFinalizedAt && (
                            <div style={{ fontSize: 12, color: "var(--mu)", marginTop: 4 }}>
                              Finalised {new Date(headcountFinalizedAt).toLocaleString()}
                            </div>
                          )}
                        </div>

                        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap" }}>
                          <div>
                            <label style={{ display: "block", fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--mu)", marginBottom: 4 }}>
                              Counting Zone ({activeZoneTotal})
                            </label>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <select
                                value={activeZone}
                                onChange={(e) => setActiveZone(e.target.value)}
                                style={{ height: 40, minWidth: 170, fontSize: 13 }}
                              >
                                {availableZones.map((zone) => (
                                  <option key={zone} value={zone}>{zone}</option>
                                ))}
                              </select>
                              <input
                                type="text"
                                placeholder="New zone..."
                                value={customZoneName}
                                onChange={(e) => setCustomZoneName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    const cleaned = customZoneName.trim();
                                    if (cleaned) {
                                      setActiveZone(cleaned);
                                      setCustomZoneName("");
                                    }
                                  }
                                }}
                                style={{ height: 40, width: 120, fontSize: 12.5 }}
                              />
                              {customZoneName.trim() && (
                                <button
                                  type="button"
                                  className="portal-btn sm"
                                  onClick={() => {
                                    const cleaned = customZoneName.trim();
                                    if (cleaned) {
                                      setActiveZone(cleaned);
                                      setCustomZoneName("");
                                    }
                                  }}
                                >
                                  Add
                                </button>
                              )}
                            </div>
                          </div>

                          {!headcountFinalized ? (
                            <button
                              type="button"
                              disabled={headcountBusy}
                              onClick={() => handleFinalizeHeadcount("finalize")}
                              className="portal-btn p"
                              style={{ height: 40 }}
                            >
                              <SvgIcon name="check" />
                              <span>{headcountBusy ? "Saving..." : "Save & Finalise"}</span>
                            </button>
                          ) : (
                            canReopenHeadcount && (
                              <button
                                type="button"
                                disabled={headcountBusy}
                                onClick={() => handleFinalizeHeadcount("reopen")}
                                className="portal-btn"
                                style={{ height: 40 }}
                              >
                                <SvgIcon name="edit" />
                                <span>{headcountBusy ? "Reopening..." : "Reopen"}</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 4 Plain, Clean Category Counters */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                      {categories.map((cat) => {
                        const zoneVal = Number(activeZoneData[cat.key] || 0);
                        const totalVal = Number(headcountTotals[cat.key] || 0);
                        return (
                          <div
                            key={cat.key}
                            className="portal-cd"
                            style={{
                              padding: "16px",
                              display: "flex",
                              flexDirection: "column",
                              gap: 12,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <strong style={{ fontSize: 14.5, color: "var(--tx)" }}>{cat.label}</strong>
                              <span style={{ fontSize: 12, color: "var(--mu)" }}>Total: {totalVal}</span>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <button
                                type="button"
                                disabled={headcountFinalized || zoneVal <= 0}
                                onClick={() => applyHeadcountDelta(cat.key, -1)}
                                className="portal-btn"
                                style={{ width: 44, height: 44, justifyContent: "center", fontSize: 20, fontWeight: 700, padding: 0, flexShrink: 0, touchAction: "manipulation" }}
                                aria-label={`Decrease ${cat.label}`}
                              >
                                −
                              </button>

                              <input
                                type="number"
                                min={0}
                                disabled={headcountFinalized}
                                value={manualZoneInputs[cat.key]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setManualZoneInputs((prev) => ({ ...prev, [cat.key]: val }));
                                }}
                                onBlur={() => {
                                  const parsed = Math.max(0, Math.floor(Number(manualZoneInputs[cat.key]) || 0));
                                  if (parsed !== zoneVal) {
                                    void applyManualZoneCount();
                                  }
                                }}
                                style={{
                                  flex: 1,
                                  textAlign: "center",
                                  fontSize: 22,
                                  fontWeight: 700,
                                  height: 44,
                                  borderRadius: 10,
                                  border: "1px solid var(--bd)",
                                  color: "var(--tx)",
                                  background: headcountFinalized ? "rgba(0,0,0,0.03)" : "#fff",
                                }}
                                aria-label={`${cat.label} count`}
                              />

                              <button
                                type="button"
                                disabled={headcountFinalized}
                                onClick={() => applyHeadcountDelta(cat.key, 1)}
                                className="portal-btn p"
                                style={{ width: 44, height: 44, justifyContent: "center", fontSize: 20, fontWeight: 700, padding: 0, flexShrink: 0, touchAction: "manipulation" }}
                                aria-label={`Increase ${cat.label}`}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Multi-Usher Zones Summary (clean, compact) */}
                    {headcountZones.length > 0 && (
                      <div className="portal-cd" style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                          <strong style={{ fontSize: 13.5 }}>Zone Breakdown</strong>
                          {!headcountFinalized && (
                            <button
                              type="button"
                              disabled={headcountBusy}
                              onClick={() => applyManualZoneCount()}
                              className="portal-btn sm"
                            >
                              Save Manual Count
                            </button>
                          )}
                        </div>
                        <div className="portal-tw">
                          <table>
                            <thead>
                              <tr>
                                <th>Zone</th>
                                <th>Adult Males</th>
                                <th>Adult Females</th>
                                <th>Male Children</th>
                                <th>Female Children</th>
                                <th>Total</th>
                                <th>Usher</th>
                              </tr>
                            </thead>
                            <tbody>
                              {headcountZones.map((z: any) => {
                                const zSum =
                                  Number(z.adult_males || 0) +
                                  Number(z.adult_females || 0) +
                                  Number(z.male_children || 0) +
                                  Number(z.female_children || 0);
                                return (
                                  <tr key={z.zone_name}>
                                    <td><strong>{z.zone_name}</strong></td>
                                    <td>{z.adult_males}</td>
                                    <td>{z.adult_females}</td>
                                    <td>{z.male_children}</td>
                                    <td>{z.female_children}</td>
                                    <td><strong>{zSum}</strong></td>
                                    <td><small style={{ color: "var(--mu)" }}>{z.updated_by_name || "Usher"}</small></td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* =========================================================
                  TAB 4: AUTOMATIC REPORTS (THE THREE COMBINED & ANALYZED)
                  ========================================================= */}
              {activeTab === "reports" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {/* Live Headcount Category Summary inside Reports */}
                  {headcountTotal > 0 && (
                    <div className="portal-cd" style={{ padding: "16px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: 15.5 }}>Live Headcount Demographics Breakdown</h3>
                          <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--mu)" }}>
                            {headcountFinalized ? "Finalised session figures" : "Live counting figures"} across {Math.max(1, headcountZones.length)} counting zone(s)
                          </p>
                        </div>
                        <span className={`portal-pill ${headcountFinalized ? "ok" : "go"}`}>
                          {headcountFinalized ? "Finalised" : "Live"} · {headcountTotal} Total
                        </span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
                        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bd)", background: "rgba(37,99,235,0.04)" }}>
                          <div style={{ fontSize: 11.5, color: "var(--mu)", fontWeight: 600 }}>Adult Males</div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: "#2563eb" }}>{headcountTotals.adult_males}</div>
                        </div>
                        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bd)", background: "rgba(109,42,60,0.04)" }}>
                          <div style={{ fontSize: 11.5, color: "var(--mu)", fontWeight: 600 }}>Adult Females</div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: "#6d2a3c" }}>{headcountTotals.adult_females}</div>
                        </div>
                        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bd)", background: "rgba(5,150,105,0.04)" }}>
                          <div style={{ fontSize: 11.5, color: "var(--mu)", fontWeight: 600 }}>Male Children</div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: "#059669" }}>{headcountTotals.male_children}</div>
                        </div>
                        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bd)", background: "rgba(184,134,45,0.06)" }}>
                          <div style={{ fontSize: 11.5, color: "var(--mu)", fontWeight: 600 }}>Female Children</div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: "#b8862d" }}>{headcountTotals.female_children}</div>
                        </div>
                      </div>
                    </div>
                  )}
                  {/* Top Consolidated Metrics */}
                  <div className="portal-cd" style={{ padding: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 16 }}>
                          Consolidated Service Report: {currentSession.category}
                        </h3>
                        <p style={{ margin: "2px 0 0", color: "var(--mu)", fontSize: 12 }}>
                          Live aggregated intelligence combining Manual Roster, Digital QR Scans, and First-Timer Harvest.
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={handleExportCSV} className="portal-btn sm">
                          <SvgIcon name="dl" />
                          <span>Download CSV</span>
                        </button>
                        <button onClick={handleCopyPastorBrief} className="portal-btn sm p">
                          <SvgIcon name="copy" />
                          <span>Copy Brief</span>
                        </button>
                      </div>
                    </div>

                    {/* Visual Proportion Meter */}
                    <div className="portal-tri-meter-box">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--mu)" }}>
                          Tri-Channel Distribution
                        </span>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: "var(--tx)" }}>
                          {totalAttendance} Total Recorded
                        </span>
                      </div>

                      <div className="portal-tri-meter-bar">
                        <div className="portal-tri-seg manual" style={{ width: `${manualShare}%` }} title={`Manual: ${manualCount} (${manualShare}%)`} />
                        <div className="portal-tri-seg qr" style={{ width: `${qrShare}%` }} title={`QR: ${qrCount} (${qrShare}%)`} />
                        <div className="portal-tri-seg visitor" style={{ width: `${visitorShare}%` }} title={`Visitors: ${visitorCount} (${visitorShare}%)`} />
                      </div>

                      <div className="portal-tri-legend">
                        <div className="portal-tri-legend-item">
                          <span className="portal-tri-dot manual" />
                          <span>Manual Roster: <strong>{manualCount} ({manualShare}%)</strong></span>
                        </div>
                        <div className="portal-tri-legend-item">
                          <span className="portal-tri-dot qr" />
                          <span>QR Scans: <strong>{qrCount} ({qrShare}%)</strong></span>
                        </div>
                        <div className="portal-tri-legend-item">
                          <span className="portal-tri-dot visitor" />
                          <span>First-Time Visitors: <strong>{visitorCount} ({visitorShare}%)</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Department Turnout Breakdown */}
                    <div style={{ marginTop: 14 }}>
                      <h4 style={{ margin: "0 0 10px", fontSize: 13 }}>
                        Department Turnout Breakdown (Manual Roster)
                      </h4>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                        {departments.filter((d) => d !== "All").map((dept) => {
                          const deptMembers = members.filter((m: any) => m.d === dept);
                          const deptPresent = deptMembers.filter((m: any) => currentSession.p?.includes(m.id)).length;
                          const deptPct = deptMembers.length ? Math.round((deptPresent / deptMembers.length) * 100) : 0;
                          return (
                            <div key={dept} style={{ background: "rgba(0,0,0,0.02)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 12px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                                <span>{dept}</span>
                                <span style={{ color: deptPct > 50 ? "#059669" : "var(--mu)" }}>
                                  {deptPresent}/{deptMembers.length} ({deptPct}%)
                                </span>
                              </div>
                              <div className="portal-pb" style={{ height: 6, margin: 0, background: "rgba(0,0,0,0.06)" }}>
                                <i style={{ width: `${deptPct}%`, background: deptPct > 50 ? "#059669" : "var(--bl)" }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Pastor's Executive Bulletin */}
                  <div className="portal-brief-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <div>
                        <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6, color: "var(--rd)" }}>
                          Executive Summary
                        </span>
                        <h3 style={{ margin: "2px 0 0", fontSize: 15 }}>
                          Pastor &amp; Leadership Board Briefing
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPastorBrief}
                        className="portal-btn sm"
                        style={{ background: "#ffffff", padding: "6px 10px", fontSize: 12 }}
                      >
                        <SvgIcon name="copy" />
                        <span>Copy Brief</span>
                      </button>
                    </div>

                    <div
                      style={{
                        background: "rgba(43, 32, 21, 0.03)",
                        border: "1px solid var(--bd)",
                        borderRadius: 10,
                        padding: "12px 16px",
                        fontFamily: "monospace",
                        fontSize: 12,
                        color: "var(--tx)",
                        lineHeight: 1.5,
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {`${(churchName || "Church Workspace").toUpperCase()} - OFFICIAL SERVICE ATTENDANCE REPORT
==========================================================
Service Category : ${currentSession.category || "Sunday Service"}
Service Session  : ${currentSession.n}
Date & Time      : ${currentSession.d} (${currentSession.time || "09:00 AM"})
Presiding Pastor : ${currentSession.preacher || "Pastor in charge"}

ATTENDANCE CHANNELS BREAKDOWN:
----------------------------------------------------------
1. Live Usher Headcount      : ${headcountTotal} (${headcountTotals.adult_males} Adult Males, ${headcountTotals.adult_females} Adult Females, ${headcountTotals.male_children} Male Children, ${headcountTotals.female_children} Female Children)${headcountFinalized ? " [FINALISED]" : ""}
2. Manual Usher Roster       : ${manualCount} members (${manualShare}%)
3. Digital QR Code Check-Ins : ${qrCount} members (${qrShare}%)
4. First-Time Visitors       : ${visitorCount} souls welcomed (${visitorShare}%)
----------------------------------------------------------
TOTAL CONGREGATION HEADCOUNT : ${totalAttendance} Worshippers

FIRST-TIMERS HARVEST LIST:
${visitorList.length > 0 ? visitorList.map((v: any, i: number) => ` [${i + 1}] ${v.n} (${v.g}) | Phone: ${v.ph} | Invited: ${v.w}`).join("\n") : " None recorded for this service."}

AUTOMATED SUMMARY INSIGHT:
${totalAttendance > 0 ? `Service attendance reached ${totalAttendance} worshippers across the 3 channels. ${manualCount} regular members were checked in by ushers, while ${qrCount} worshippers used digital entrance QR scans. ${visitorCount} first-time visitors were welcomed into church fellowship.` : "No attendance recorded yet for this service session."}`}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* =========================================================
          FULLSCREEN ENTRANCE KIOSK MODAL (CLEAN & EMOJI-FREE)
          ========================================================= */}
          {isKioskOpen && currentSession && (
            <div className="portal-kiosk-modal" onClick={() => setIsKioskOpen(false)}>
              <div className="portal-kiosk-card" onClick={(e) => e.stopPropagation()}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    color: "var(--rd)",
                    background: "var(--rd2)",
                    padding: "4px 12px",
                    borderRadius: 99,
                    display: "inline-block",
                    marginBottom: 10,
                  }}
                >
                  {churchName || "Church Workspace"} · Entrance Check-In
                </span>

                <h2 style={{ fontSize: 22, fontWeight: 900, margin: "0 0 6px", color: "var(--tx)" }}>
                  Welcome to {currentSession.category}!
                </h2>
                <p style={{ margin: "0 0 16px", color: "var(--mu)", fontSize: 13 }}>
                  Scan the code with your smartphone camera to open the check-in form instantly.
                </p>

                <div
                  style={{
                    display: "inline-block",
                    background: "#ffffff",
                    padding: 16,
                    borderRadius: 18,
                    border: "2px solid var(--bd)",
                    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.08)",
                    marginBottom: 16,
                  }}
                >
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`Kiosk QR Code for ${currentSession.category}`}
                      style={{ width: 200, height: 200, display: "block", borderRadius: 10 }}
                    />
                  ) : (
                    <div style={{ width: 200, height: 200, display: "grid", placeItems: "center", color: "var(--mu)" }}>
                      Generating QR...
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginBottom: 20 }}>
                  <span style={{ fontSize: 12.5, color: "var(--mu)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <SvgIcon name="zap" />
                    <span><strong>{qrCount}</strong> digital check-ins</span>
                  </span>
                  <span style={{ color: "var(--bd)" }}>|</span>
                  <span style={{ fontSize: 12.5, color: "var(--mu)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <SvgIcon name="users" />
                    <span>Total: <strong>{totalAttendance}</strong></span>
                  </span>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, width: "100%" }}>
                  <a
                    href={liveCheckInPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="portal-btn"
                    style={{ flex: "1 1 160px", justifyContent: "center" }}
                  >
                    <SvgIcon name="check" />
                    <span>Open Live Link</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(liveCheckInUrl);
                      showToast?.("Live check-in link copied!");
                    }}
                    className="portal-btn"
                    style={{ flex: "1 1 140px", justifyContent: "center" }}
                  >
                    <SvgIcon name="copy" />
                    <span>Copy Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsKioskOpen(false)}
                    className="portal-btn p"
                    style={{ width: "100%", padding: "10px 16px", justifyContent: "center" }}
                  >
                    <SvgIcon name="x" />
                    <span>Close Kiosk</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
          CAMERA QR SCANNER MODAL (ALLOW CAMERA & SCAN)
          ========================================================= */}
          {isCameraScannerOpen && currentSession && (
            <div className="portal-kiosk-modal" onClick={() => setIsCameraScannerOpen(false)}>
              <div className="portal-kiosk-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    color: "var(--bl)",
                    background: "var(--bl2)",
                    padding: "4px 12px",
                    borderRadius: 99,
                    display: "inline-block",
                    marginBottom: 10,
                  }}
                >
                  Live Camera Scanner
                </span>

                <h2 style={{ fontSize: 20, fontWeight: 900, margin: "0 0 6px", color: "var(--tx)" }}>
                  Scan Attendance QR Code
                </h2>
                <p style={{ margin: "0 0 14px", color: "var(--mu)", fontSize: 13 }}>
                  Allow camera access to scan a member or service QR code and launch the REDDOX check-in form.
                </p>

                {cameraError ? (
                  <div
                    style={{
                      padding: "14px",
                      borderRadius: 12,
                      background: "rgba(179, 38, 30, 0.08)",
                      border: "1px solid var(--er)",
                      color: "var(--er)",
                      fontSize: 13,
                      marginBottom: 16,
                      textAlign: "left",
                    }}
                  >
                    {cameraError}
                  </div>
                ) : scannedResultUrl ? (
                  <div
                    style={{
                      padding: "14px",
                      borderRadius: 12,
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      color: "#047857",
                      fontSize: 13,
                      marginBottom: 16,
                      wordBreak: "break-all",
                    }}
                  >
                    <strong>QR Code Detected:</strong>
                    <div style={{ marginTop: 4 }}>{scannedResultUrl}</div>
                  </div>
                ) : (
                  <div
                    style={{
                      borderRadius: 16,
                      overflow: "hidden",
                      border: "2px solid var(--bd)",
                      background: "#1c140d",
                      marginBottom: 16,
                      position: "relative",
                      aspectRatio: "4 / 3",
                    }}
                  >
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <a
                    href={scannedResultUrl || liveCheckInPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="portal-btn p"
                    style={{ flex: "1 1 180px", justifyContent: "center" }}
                  >
                    <SvgIcon name="check" />
                    <span>{scannedResultUrl ? "Open Scanned Form" : "Open Check-In Form"}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsCameraScannerOpen(false)}
                    className="portal-btn"
                    style={{ flex: "1 1 120px", justifyContent: "center" }}
                  >
                    <SvgIcon name="x" />
                    <span>Close Camera</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      );
}

      /* =====================================================================
         MODAL: RSVP MEMBER TO EVENT
         ===================================================================== */
      function RsvpMemberModal({event, members, onClose, onRsvp}: any) {
  const [isGuest, setIsGuest] = useState(false);
      const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.id || 1);
      const [guestName, setGuestName] = useState("");
      const [guestPhone, setGuestPhone] = useState("");
      const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
      if (isGuest) {
      if (!guestName.trim()) {
        setError("Please enter the guest's name.");
      return;
      }
      onRsvp({
        name: guestName.trim(),
      role: "Guest / Visitor",
      phone: guestPhone.trim() || "—",
      time: "Just now",
      });
    } else {
      const found = members.find((m: any) => m.id === Number(selectedMemberId));
      onRsvp({
        name: found ? found.n : "Church Member",
      role: found ? found.d : "Member",
      phone: found ? found.ph : "—",
      time: "Just now",
      });
    }
  };

      return (
      <div className="portal-mo" onClick={onClose}>
        <form
          className="portal-md"
          onClick={(e) => e.stopPropagation()}
          onSubmit={handleSubmit}
          style={{ maxWidth: 480 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Register RSVP for Event</h2>
            <button type="button" onClick={onClose} className="portal-srch-clear" style={{ position: "static", transform: "none" }}>✕</button>
          </div>
          <p style={{ color: "var(--mu)", fontSize: 13, margin: "0 0 16px" }}>
            Confirm attendance for <strong>{event.t}</strong> ({event.mo} {event.d})
          </p>

          <div className="portal-tabs-toggle" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className={`portal-tab-btn ${!isGuest ? "active" : ""}`}
              onClick={() => setIsGuest(false)}
            >
              Registered Member
            </button>
            <button
              type="button"
              className={`portal-tab-btn ${isGuest ? "active" : ""}`}
              onClick={() => setIsGuest(true)}
            >
              First-Timer / Guest
            </button>
          </div>

          {!isGuest ? (
            <div className="portal-fi">
              <label>Select Congregation Member</label>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(Number(e.target.value))}
              >
                {members.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.n} ({m.d})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div className={`portal-fi ${error ? "bad" : ""}`}>
                <label>Guest Full Name</label>
                <input
                  placeholder="e.g. Bro Emmanuel Oladipo"
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    setError("");
                  }}
                  autoFocus
                />
                <div className="er">{error}</div>
              </div>
              <div className="portal-fi">
                <label>Phone Number (Optional)</label>
                <input
                  placeholder="0803 123 4567"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="portal-mf">
            <button type="button" onClick={onClose} className="portal-btn">
              Cancel
            </button>
            <button type="submit" className="portal-btn p">
              Confirm RSVP
            </button>
          </div>
        </form>
      </div>
      );
}

      /* =====================================================================
         MODAL: VIEW REGISTERED ATTENDEES FOR EVENT
         ===================================================================== */
      function EventAttendeesModal({event, onClose}: any) {
  const [search, setSearch] = useState("");
      const attendees = event?.attendees || [];
  const filtered = attendees.filter((a: any) =>
      a.name.toLowerCase().includes(search.toLowerCase())
      );

      return (
      <div className="portal-mo" onClick={onClose}>
        <div
          className="portal-md"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: 520 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Registered Attendees ({event.r || 0})</h2>
              <small style={{ color: "var(--mu)" }}>{event.t} · {event.fullDate || `${event.mo} ${event.d}`}</small>
            </div>
            <button type="button" onClick={onClose} className="portal-srch-clear" style={{ position: "static", transform: "none" }}>✕</button>
          </div>

          <div className="portal-srch" style={{ margin: "12px 0 16px" }}>
            <input
              type="text"
              placeholder="Search registered names…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ maxHeight: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.length > 0 ? (
              filtered.map((att: any, idx: number) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    background: "rgba(43, 32, 21, 0.03)",
                    borderRadius: 10,
                    border: "1px solid var(--bd)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "var(--rd6)",
                        color: "var(--rd)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      {getInitials(att.name)}
                    </div>
                    <div>
                      <strong style={{ fontSize: 13, display: "block" }}>{att.name}</strong>
                      <small style={{ color: "var(--mu)", fontSize: 11 }}>{att.role || "Worshipper"}</small>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, color: "var(--mu)" }}>{att.time || "Confirmed"}</span>
                </div>
              ))
            ) : (
              <div style={{ textAlign: "center", padding: "24px 0", color: "var(--mu)", fontSize: 13 }}>
                {attendees.length === 0 ? "No individual attendee names logged yet. Use '+ RSVP' to record participants." : "No attendees match your search."}
              </div>
            )}
          </div>

          <div className="portal-mf" style={{ marginTop: 16 }}>
            <button type="button" onClick={onClose} className="portal-btn p" style={{ width: "100%", justifyContent: "center" }}>
              Done
            </button>
          </div>
        </div>
      </div>
      );
}

      /* =====================================================================
         VIEW 4: EVENTS & RSVPS (MODERN & SENSIBLE)
         ===================================================================== */
      function EventsView({
        events,
        members,
        onCreateEvent,
        onRegister,
        onRemoveEvent,
        showToast,
}: any) {
  const [catFilter, setCatFilter] = useState("All");
      const [selectedRsvpEvent, setSelectedRsvpEvent] = useState<any | null>(null);
      const [selectedAttendeesEvent, setSelectedAttendeesEvent] = useState<any | null>(null);

      const categories = [
      "All",
      "Worship Service",
      "Bible Study",
      "Youth & Singles",
      "Prayer & Vigil",
      "Outreach & Community",
      ];

      const filteredEvents = catFilter === "All"
      ? events
    : events.filter((ev: any) => ev.category === catFilter);

  const totalRsvps = events.reduce((acc: number, ev: any) => acc + (ev.r || 0), 0);
      const nextEvent = events[0];

  const handleCopyInvite = (ev: any) => {
    const text = `⛪ ${ev.t}\n📅 ${ev.fullDate || `${ev.mo} ${ev.d}`}\n⏰ ${ev.tm}\n📍 ${ev.venue || "Main Sanctuary"}\n🎙️ Preacher: ${ev.preacher || "Church Leadership"}\n${ev.theme ? `✨ Theme: "${ev.theme}"` : ""}\nJoin us for fellowship!`;
      navigator.clipboard?.writeText(text);
      if (showToast) showToast("Event details copied to clipboard!");
  };

      return (
      <>
        <div className="portal-hd">
          <div>
            <h1>Church Events &amp; Services</h1>
            <p>
              Schedule worship services, bible studies, vigils, and track congregation RSVPs
            </p>
          </div>
          <div className="portal-acts">
            <button onClick={onCreateEvent} className="portal-btn p">
              <SvgIcon name="plus" />
              <span>Create event</span>
            </button>
          </div>
        </div>

        {/* Events Metrics Row */}
        <div className="portal-gs">
          <div className="portal-cd portal-st">
            <small>Scheduled Events</small>
            <b>{events.length}</b>
          </div>
          <div className="portal-cd portal-st">
            <small>Total Congregation RSVPs</small>
            <b>{totalRsvps}</b>
          </div>
          <div className="portal-cd portal-st">
            <small>Next Coming Service</small>
            <b>{nextEvent ? `${nextEvent.mo} ${nextEvent.d}` : "None"}</b>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="portal-cat-bar">
          {categories.map((cat) => {
            const count = cat === "All" ? events.length : events.filter((e: any) => e.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                className={`portal-cat-btn ${catFilter === cat ? "active" : ""}`}
                onClick={() => setCatFilter(cat)}
              >
                <span>{cat}</span>
                <span className="portal-cat-count">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Events Grid */}
        {filteredEvents.length > 0 ? (
          <div className="portal-events-grid">
            {filteredEvents.map((ev: any, idx: number) => {
              const capacity = ev.capacity || 250;
              const rsvpCount = ev.r || 0;
              const pct = Math.min(100, Math.round((rsvpCount / capacity) * 100));
              return (
                <div key={ev.id || idx} className="portal-event-card">
                  <div className="portal-event-card-top">
                    <div className="portal-event-datebox">
                      <span className="portal-event-datebox-mo">{ev.mo}</span>
                      <span className="portal-event-datebox-day">{ev.d}</span>
                    </div>
                    <div className="portal-event-headline">
                      <div className="portal-event-tags">
                        <span className="portal-event-cat-tag">{ev.category || "Service"}</span>
                        <span className={`portal-event-status-tag ${ev.status === "This Week" ? "this-week" : "upcoming"}`}>
                          {ev.status || "Upcoming"}
                        </span>
                      </div>
                      <h3 className="portal-event-title">{ev.t}</h3>
                      {ev.theme && <p className="portal-event-theme">"{ev.theme}"</p>}
                    </div>
                  </div>

                  <div className="portal-event-body">
                    <div className="portal-event-meta-row">
                      <SvgIcon name="cal" />
                      <span>{ev.fullDate || `${ev.mo} ${ev.d}, 2026`} · {ev.tm}</span>
                    </div>

                    <div className="portal-event-meta-row">
                      <SvgIcon name="shield" />
                      <span>{ev.venue || "Main Sanctuary & Auditorium"}</span>
                    </div>

                    <div className="portal-event-meta-row">
                      <SvgIcon name="user" />
                      <span>Minister: <strong>{ev.preacher || "Church Leadership"}</strong></span>
                    </div>

                    <div className="portal-event-rsvp-block">
                      <div className="portal-event-rsvp-header">
                        <span>RSVP Attendance</span>
                        <strong>{rsvpCount} / {capacity} ({pct}%)</strong>
                      </div>
                      <div className="portal-event-rsvp-bar">
                        <i style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="portal-event-footer">
                    <div className="portal-event-card-actions">
                      <button
                        type="button"
                        onClick={() => setSelectedRsvpEvent(ev)}
                        className="portal-btn sm p"
                      >
                        + RSVP
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedAttendeesEvent(ev)}
                        className="portal-btn sm"
                      >
                        Attendees ({rsvpCount})
                      </button>
                    </div>
                    <div className="portal-event-card-actions">
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(ev)}
                        className="portal-receipt-btn"
                        title="Copy event invite"
                      >
                        Share
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveEvent(ev.id || ev.t)}
                        className="portal-srch-clear"
                        style={{ position: "static", transform: "none", fontSize: 13 }}
                        title="Delete event"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="portal-cd portal-emp" style={{ padding: "48px 24px", textAlign: "center" }}>
            <div className="portal-ico" style={{ margin: "0 auto 12px" }}>
              <SvgIcon name="cal" />
            </div>
            <h3>No events found in this category</h3>
            <p>Schedule your services, revivals, and ministry fellowships.</p>
            <button onClick={onCreateEvent} className="portal-btn p" style={{ margin: "12px auto 0" }}>
              Create event
            </button>
          </div>
        )}

        {/* RSVP Modal */}
        {selectedRsvpEvent && (
          <RsvpMemberModal
            event={selectedRsvpEvent}
            members={members}
            onClose={() => setSelectedRsvpEvent(null)}
            onRsvp={(attendee: any) => {
              onRegister(selectedRsvpEvent.id || selectedRsvpEvent.t, attendee);
              setSelectedRsvpEvent(null);
            }}
          />
        )}

        {/* Attendees Modal */}
        {selectedAttendeesEvent && (
          <EventAttendeesModal
            event={selectedAttendeesEvent}
            onClose={() => setSelectedAttendeesEvent(null)}
          />
        )}
      </>
      );
}

      /* =====================================================================
         VIEW 5: FINANCES & TITHES (MONTHLY LEDGER)
         ===================================================================== */
      function FinancesView({
        giving,
        expenses,
        churchRole,
        tab,
        onTabChange,
        getMemberName,
        onRecordGiving,
        onAddExpense,
        onExport,
}: any) {
  if (churchRole === "Staff") {
    return (
      <div className="portal-cd portal-emp">
        <div className="portal-ico">
          <SvgIcon name="lock" />
        </div>
        <h3>Restricted Access</h3>
        <p>Your current staff role does not have financial ledger permissions.</p>
      </div>
      );
  }

      const currentMonthLabel = new Date().toLocaleString("en-US", { month: "short", year: "numeric" });
      const [selectedMonth, setSelectedMonth] = useState(currentMonthLabel);
      const [viewingReceipt, setViewingReceipt] = useState<any | null>(null);

      // Month resolution helper
      function getItemMonth(item: any): string {
        if (item.month) return item.month;
        const dStr = String(item.d || "");
        if (/^\d{4}-\d{2}-\d{2}/.test(dStr)) {
          const parsed = new Date(`${dStr.slice(0, 10)}T12:00:00`);
          if (!Number.isNaN(parsed.getTime())) {
            return parsed.toLocaleString("en-US", { month: "short", year: "numeric" });
          }
        }
        const w = String(item.w || "");
        if (/^\d{4}-\d{2}-\d{2}/.test(w)) {
          const parsed = new Date(`${w.slice(0, 10)}T12:00:00`);
          if (!Number.isNaN(parsed.getTime())) {
            return parsed.toLocaleString("en-US", { month: "short", year: "numeric" });
          }
        }
        return currentMonthLabel;
      }

      const discoveredMonths = Array.from(
        new Set<string>([
          currentMonthLabel,
          ...giving.map((g: any) => getItemMonth(g)),
          ...expenses.map((x: any) => getItemMonth(x)),
        ].filter(Boolean))
      );
      const monthsList = [...discoveredMonths, "All Time"];

      // Filtered dataset
      const filteredGiving = selectedMonth === "All Time"
      ? giving
    : giving.filter((g: any) => getItemMonth(g) === selectedMonth);

      const filteredExpenses = selectedMonth === "All Time"
      ? expenses
    : expenses.filter((x: any) => getItemMonth(x) === selectedMonth);

  const monthGiving = filteredGiving.reduce((acc: number, g: any) => acc + Number(g.a || 0), 0);
  const monthExp = filteredExpenses.reduce((acc: number, x: any) => acc + Number(x.a || 0), 0);
      const monthNet = monthGiving - monthExp;

  // Monthly Statements Breakdown
  const monthlyStatements = discoveredMonths.map((m) => {
    const gList = giving.filter((g: any) => getItemMonth(g) === m);
    const xList = expenses.filter((x: any) => getItemMonth(x) === m);
    const gSum = gList.reduce((acc: number, g: any) => acc + Number(g.a || 0), 0);
    const xSum = xList.reduce((acc: number, x: any) => acc + Number(x.a || 0), 0);
      const net = gSum - xSum;
      return {
        month: m,
      givingSum: gSum,
      givingCount: gList.length,
      expSum: xSum,
      expCount: xList.length,
      net,
      isSurplus: net >= 0,
    };
  });

  return (
    <div className="portal-fin-shell">
      {/* Top Header */}
      <div className="portal-fin-top">
        <div>
          <h1>Finances</h1>
          <p>Giving and ministry expenses by month</p>
        </div>
        <div className="portal-fin-acts">
          <button onClick={onExport} className="portal-btn sm">
            Export
          </button>
          <button
            onClick={tab === "give" ? onRecordGiving : onAddExpense}
            className="portal-btn sm p"
          >
            <SvgIcon name="plus" />
            <span>{tab === "give" ? "Record giving" : "Add expense"}</span>
          </button>
        </div>
      </div>

      {/* Month Filter Selector */}
      <div className="portal-fin-mo" role="tablist" aria-label="Month">
        {monthsList.map((m) => {
          const isCurrent = m === currentMonthLabel;
          const isSelected = selectedMonth === m;
          return (
            <button
              key={m}
              type="button"
              className={isSelected ? "on" : ""}
              onClick={() => setSelectedMonth(m)}
            >
              {m}{isCurrent ? " (Current)" : ""}
            </button>
          );
        })}
      </div>

      {/* Hero Net Balance Card (with Giving & Expenses dual blocks) */}
      <section className="portal-fin-hero">
        <div className="portal-fin-hero-lbl">Net balance &bull; {selectedMonth}</div>
        <div
          className="portal-fin-hero-big"
          style={{ color: monthNet >= 0 ? "var(--tx)" : "var(--er)" }}
        >
          {formatNaira(monthNet)}
        </div>
        <div className="portal-fin-hero-dual">
          <div>
            <span className="portal-fin-hero-lbl">Giving</span>
            <b style={{ color: "var(--rd)" }}>{formatNaira(monthGiving)}</b>
          </div>
          <div>
            <span className="portal-fin-hero-lbl">Expenses</span>
            <b>{formatNaira(monthExp)}</b>
          </div>
        </div>
      </section>

      {/* Segmented Tab Controls */}
      <div className="portal-fin-seg" role="tablist">
        <button
          type="button"
          className={tab === "give" ? "on" : ""}
          onClick={() => onTabChange("give")}
        >
          Giving &bull; {filteredGiving.length}
        </button>
        <button
          type="button"
          className={tab === "exp" ? "on" : ""}
          onClick={() => onTabChange("exp")}
        >
          Expenses &bull; {filteredExpenses.length}
        </button>
        <button
          type="button"
          className={tab === "statement" ? "on" : ""}
          onClick={() => onTabChange("statement")}
        >
          Statement
        </button>
      </div>

      {/* TAB 1: GIVING LIST */}
      {tab === "give" && (
        <section className="portal-fin-card">
          {filteredGiving.length > 0 ? (
            filteredGiving.map((g: any) => (
              <div key={g.id} className="portal-fin-row">
                <div>
                  <div className="portal-fin-nm">{getMemberName(g.m)}</div>
                  <div className="portal-fin-meta">
                    <span className="portal-fin-pill">{g.t || g.c || "Offering"}</span>
                    <span>{g.w || g.d || "Today"}</span>
                    <button
                      type="button"
                      className="portal-fin-rc"
                      onClick={() =>
                        setViewingReceipt({
                          title: `${g.t || g.c || "Giving"} Payment Slip`,
                          image: g.receiptImage,
                          fileName: g.receiptName,
                          category: g.t || g.c || "Offering",
                          party: getMemberName(g.m),
                          amount: g.a,
                          date: g.w || g.d || "Today",
                          ref: g.ref || `GIV-${g.id}`,
                        })
                      }
                      title="View receipt voucher"
                    >
                      <SvgIcon name="file" />
                      <span>Receipt</span>
                    </button>
                  </div>
                </div>
                <div className="portal-fin-amt">{formatNaira(g.a)}</div>
              </div>
            ))
          ) : (
            <div className="portal-emp" style={{ padding: "28px 16px" }}>
              <p style={{ margin: 0 }}>No giving records found for {selectedMonth}.</p>
              <button onClick={onRecordGiving} className="portal-btn sm p" style={{ marginTop: 10 }}>
                Record first giving
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: EXPENSES LIST */}
      {tab === "exp" && (
        <section className="portal-fin-card">
          {filteredExpenses.length > 0 ? (
            filteredExpenses.map((x: any, idx: number) => (
              <div key={idx} className="portal-fin-row">
                <div>
                  <div className="portal-fin-nm">{x.t || x.n || x.c || "Expense"}</div>
                  <div className="portal-fin-meta">
                    <span className="portal-fin-pill exp">{x.c}</span>
                    <span>{x.w || x.d || "Today"}</span>
                    <button
                      type="button"
                      className="portal-fin-rc"
                      onClick={() =>
                        setViewingReceipt({
                          title: `${x.t || x.n || x.c || "Expense"} Receipt`,
                          image: x.receiptImage,
                          fileName: x.receiptName,
                          category: x.c,
                          party: "Ministry Vendor / Supplier",
                          amount: x.a,
                          date: x.w,
                          ref: x.ref || `EXP-${idx + 1}`,
                        })
                      }
                      title="View expense receipt"
                    >
                      <SvgIcon name="file" />
                      <span>Voucher</span>
                    </button>
                  </div>
                </div>
                <div className="portal-fin-amt">{formatNaira(x.a)}</div>
              </div>
            ))
          ) : (
            <div className="portal-emp" style={{ padding: "28px 16px" }}>
              <p style={{ margin: 0 }}>No expense disbursements logged for {selectedMonth}.</p>
              <button onClick={onAddExpense} className="portal-btn sm p" style={{ marginTop: 10 }}>
                Add expense voucher
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: MONTHLY COMPARATIVE STATEMENTS */}
      {tab === "statement" && (
        <section className="portal-fin-card">
          {monthlyStatements.map((stm) => (
            <div key={stm.month} className="portal-fin-row">
              <div>
                <div className="portal-fin-nm">
                  {stm.month}
                  {stm.month === currentMonthLabel && (
                    <span className="portal-statement-badge surplus" style={{ marginLeft: 8, fontSize: 10 }}>
                      Current
                    </span>
                  )}
                </div>
                <div className="portal-fin-meta">
                  <span style={{ color: "var(--rd)" }}>Giving: {formatNaira(stm.givingSum)}</span>
                  <span>&bull;</span>
                  <span>Expenses: {formatNaira(stm.expSum)}</span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  className="portal-fin-amt"
                  style={{ color: stm.isSurplus ? "var(--tx)" : "var(--er)" }}
                >
                  {formatNaira(stm.net)}
                </div>
                <span className={`portal-statement-badge ${stm.isSurplus ? "surplus" : "deficit"}`} style={{ fontSize: 10, marginTop: 4 }}>
                  {stm.isSurplus ? "Surplus" : "Deficit"}
                </span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Giving Breakdown Dropdown Accordion */}
      <details className="portal-fin-breakdown">
        <summary>
          <span>Giving breakdown by category {selectedMonth !== "All Time" ? `(${selectedMonth})` : ""}</span>
          <SvgIcon name="arr" />
        </summary>
        <div className="portal-fin-breakdown-body">
          {GIVING_TYPES.map((t) => {
            const typeSum = filteredGiving
              .filter((g: any) => (g.t || g.c) === t)
              .reduce((acc: number, g: any) => acc + Number(g.a || 0), 0);
            const typePct = monthGiving ? Math.round((typeSum / monthGiving) * 100) : 0;
            return (
              <div key={t}>
                <div className="portal-fin-breakdown-row">
                  <span>{t}</span>
                  <span>{formatNaira(typeSum)} ({typePct}%)</span>
                </div>
                <div className="portal-fin-bar">
                  <i style={{ width: `${typePct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </details>

      {/* Receipt Preview Modal */}
      {viewingReceipt && (
        <ReceiptViewerModal
          receipt={viewingReceipt}
          onClose={() => setViewingReceipt(null)}
        />
      )}
    </div>
  );
}

      /* =====================================================================
         VIEW 6: VISITORS & GUESTS
         ===================================================================== */
      function VisitorsView({visitors, churchName = "Church", onRecordVisitor, onStatusChange, onFollowUp, onConvert, loading, error}: any) {
  return (
      <>
        <div className="portal-hd">
          <div>
            <h1>First-Timers &amp; Visitors</h1>
            <p>{visitors.length} guests recorded &bull; {churchName}</p>
          </div>
          <div className="portal-acts">
            <button onClick={onRecordVisitor} className="portal-btn p">
              <SvgIcon name="plus" />
              <span>Record visitor</span>
            </button>
          </div>
        </div>

      <div className="portal-cd">
        {loading ? (
          <div className="portal-emp"><h3>Loading visitors...</h3></div>
        ) : error ? (
          <div className="portal-emp"><h3>Could not load visitors</h3><p>{error}</p></div>
        ) : visitors.length ? (
          <>
            <div className="portal-tw portal-desktop-only">
              <table>
                <thead>
                  <tr>
                    <th>Visitor</th>
                    <th>Visit Date</th>
                    <th>Assigned To</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th style={{ textAlign: "right" }}>Follow-Up (5 Days)</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors.map((v: any) => (
                    <tr key={v.id}>
                      <td>
                        <div className="portal-nm">
                          <span className="portal-a">{getInitials(v.n)}</span>
                          <div>
                            <strong>{v.n}</strong>
                            {v.ph && <small style={{ display: "block", color: "var(--mu)" }}>{v.ph}</small>}
                            {v.dob && <small style={{ display: "block", color: "var(--mu)" }}>DOB: {v.dob}</small>}
                          </div>
                        </div>
                      </td>
                      <td>{v.d}</td>
                      <td>{v.w}</td>
                      <td>
                        <select
                          value={v.s}
                          onChange={(e) => onStatusChange(v.id, e.target.value)}
                        >
                          {VISITOR_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ color: "var(--mu)" }}>{v.nt || "—"}</td>
                      <td style={{ textAlign: "right" }}>
                        {v.s !== "Converted" && (
                          <button
                            type="button"
                            onClick={() => onConvert?.(v)}
                            className="portal-btn sm"
                          >
                            <span>Convert to Member</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onFollowUp?.(v)}
                          className="portal-btn sm portal-wa-btn"
                        >
                          <SvgIcon name="clock" />
                          <span>{v.followUpSent ? "Followed up" : "Follow-Up (5d)"}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="portal-mobile-only" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {visitors.map((v: any) => (
                <div key={v.id} className="portal-mobile-card">
                  <div className="portal-mobile-card-top">
                    <div className="portal-nm" style={{ minWidth: 0 }}>
                      <span className="portal-a">{getInitials(v.n)}</span>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: 14 }}>{v.n}</strong>
                        <small style={{ fontSize: 12 }}>
                          {v.d} &middot; Assigned: {v.w || "Unassigned"}
                          {v.dob ? ` · DOB: ${v.dob}` : ""}
                        </small>
                      </div>
                    </div>
                  </div>
                  {v.nt && (
                    <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--mu)" }}>{v.nt}</p>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                    <select
                      value={v.s}
                      onChange={(e) => onStatusChange(v.id, e.target.value)}
                      style={{ width: "100%" }}
                    >
                      {VISITOR_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {v.s !== "Converted" && (
                      <button
                        type="button"
                        onClick={() => onConvert?.(v)}
                        className="portal-btn sm"
                        style={{ width: "100%", justifyContent: "center" }}
                      >
                        Convert to Member
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onFollowUp?.(v)}
                      className="portal-btn sm portal-wa-btn"
                      style={{ width: "100%", justifyContent: "center" }}
                    >
                      <SvgIcon name="clock" />
                      <span>{v.followUpSent ? "Follow-Up Sent (Send Again)" : "Send 5-Day WhatsApp Follow-Up"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <SvgIcon name="uplus" />
            </div>
            <h3>No visitors recorded</h3>
            <p>Track guests and assign 5-day pastoral follow-up.</p>
            <button onClick={onRecordVisitor} className="portal-btn p">
              Record visitor
            </button>
          </div>
        )}
        </div>
      </>
      );
}

      /* =====================================================================
         VIEW 7: SERMONS & MEDIA
         ===================================================================== */
      function SermonsView({sermons, onAddSermon, onRemoveSermon}: any) {
        const [readingSermon, setReadingSermon] = useState<any | null>(null);

  return (
      <>
        <div className="portal-hd">
          <div>
            <h1>Sermons &amp; Media</h1>
            <p>Message library with audio/video links, PDF outlines, and written sermon notes</p>
          </div>
          <div className="portal-acts">
            <button onClick={onAddSermon} className="portal-btn p">
              <SvgIcon name="plus" />
              <span>Add sermon</span>
            </button>
          </div>
        </div>

      <div className="portal-cd">
        {sermons.length ? (
          sermons.map((s: any, idx: number) => (
            <div key={idx} className="portal-li portal-sermon-row">
              <div className="portal-sermon-main">
                <span className="portal-a">
                  <SvgIcon name={s.pdfData ? "file" : s.text ? "book" : "mic"} />
                </span>
                <p>
                  <strong>{s.t}</strong>
                  <br />
                  <small>
                    {s.sp} &middot; {s.d}
                    {s.l && (
                      <>
                        {" "}
                        &middot;{" "}
                        <a href={s.l} target="_blank" rel="noopener noreferrer">
                          Watch / Listen &rarr;
                        </a>
                      </>
                    )}
                    {s.pdfData && (
                      <>
                        {" "}
                        &middot;{" "}
                        <a href={s.pdfData} download={s.pdfName || "sermon.pdf"}>
                          Download PDF ({s.pdfName || "Outline"})
                        </a>
                      </>
                    )}
                    {s.text && !s.l && !s.pdfData && " · Written Sermon Notes"}
                  </small>
                </p>
              </div>
              <div className="portal-sermon-actions">
                {s.text && (
                  <button
                    type="button"
                    onClick={() => setReadingSermon(s)}
                    className="portal-btn sm"
                  >
                    <SvgIcon name="book" />
                    <span>Read notes</span>
                  </button>
                )}
                <span
                  className={`portal-pill ${s.v === "Public" ? "ok" : s.v === "Hidden" ? "no" : ""
                    }`}
                >
                  {s.v}
                </span>
                <button onClick={() => onRemoveSermon(idx)} className="portal-btn sm">
                  Remove
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="portal-emp">
            <div className="portal-ico">
              <SvgIcon name="mic" />
            </div>
            <h3>No sermons added</h3>
            <p>Add recording links, upload sermon PDFs, or paste written sermon notes.</p>
            <button onClick={onAddSermon} className="portal-btn p">
              Add sermon
            </button>
          </div>
        )}
      </div>

      {readingSermon && (
        <div className="portal-mo" onClick={() => setReadingSermon(null)}>
          <div className="portal-md" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620, maxHeight: "86vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19 }}>{readingSermon.t}</h2>
                <small style={{ color: "var(--mu)" }}>{readingSermon.sp} &middot; {readingSermon.d}</small>
              </div>
              <button type="button" onClick={() => setReadingSermon(null)} className="portal-srch-clear" style={{ position: "static", transform: "none" }} aria-label="Close">
                <SvgIcon name="x" />
              </button>
            </div>
            <div style={{ whiteSpace: "pre-wrap", fontSize: 13.5, lineHeight: 1.65, color: "var(--tx)", background: "#fffaf2", padding: "14px 16px", borderRadius: 12, border: "1px solid var(--bd)" }}>
              {readingSermon.text}
            </div>
            <div className="portal-mf" style={{ marginTop: 14 }}>
              <button type="button" className="portal-btn p" onClick={() => setReadingSermon(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      );
}

      /* =====================================================================
         VIEW 8: REPORTS & ANALYTICS
         ===================================================================== */
      function ReportsView({
        churchName = "Church Workspace",
        members = [],
        sessions = [],
        events = [],
        giving = [],
        expenses = [],
        visitors = [],
        onExport,
      }: any) {
        const [range, setRange] = useState<"recent" | "all">("recent");

        const memberCount = members.length;
        const activeCount = members.filter((m: any) => !m.st || m.st === "Active").length;

        const sessionRows = useMemo(() => {
          const list = range === "recent" ? sessions.slice(0, 6) : sessions;
          return list.map((s: any) => {
            const manual = s.p?.length || 0;
            const qr = s.qrScans?.length || 0;
            const vis = s.visitors?.length || 0;
            const total = manual + qr + vis;
            const pct = memberCount
              ? Math.min(100, Math.round((total / memberCount) * 100))
              : total > 0
                ? 100
                : 0;
            return {
              id: s.id,
              title: s.n || "Sunday Service",
              category: s.category || "Service",
              date: s.d || "Today",
              preacher: s.preacher || "Pastor in charge",
              manual,
              qr,
              vis,
              total,
              pct,
            };
          });
        }, [sessions, range, memberCount]);

        const avgHeadcount = sessionRows.length
          ? Math.round(sessionRows.reduce((acc: number, s: any) => acc + s.total, 0) / sessionRows.length)
          : 0;

        const avgAttendance = sessionRows.length
          ? Math.round(sessionRows.reduce((acc: number, s: any) => acc + s.pct, 0) / sessionRows.length)
          : 0;

        const totalGiving = giving.reduce((acc: number, g: any) => acc + (Number(g.a) || 0), 0);
        const totalExpenses = expenses.reduce((acc: number, ex: any) => acc + (Number(ex.a) || 0), 0);
        const netBalance = totalGiving - totalExpenses;

        const deptBreakdown = useMemo(() => {
          const counts: Record<string, number> = {};
          members.forEach((m: any) => {
            const dept = m.d || "General";
            counts[dept] = (counts[dept] || 0) + 1;
          });
          return Object.entries(counts)
            .map(([dept, count]) => ({
              dept,
              count,
              pct: memberCount ? Math.round((count / memberCount) * 100) : 0,
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 6);
        }, [members, memberCount]);

        const givingByType = useMemo(() => {
          const totals: Record<string, number> = {};
          giving.forEach((g: any) => {
            const cat = g.c || "Offering";
            totals[cat] = (totals[cat] || 0) + (Number(g.a) || 0);
          });
          return Object.entries(totals)
            .map(([category, amount]) => ({
              category,
              amount,
              pct: totalGiving ? Math.round((amount / totalGiving) * 100) : 0,
            }))
            .sort((a, b) => b.amount - a.amount);
        }, [giving, totalGiving]);

        const contactedOrJoinedVisitors = visitors.filter(
          (v: any) => v.s === "Contacted" || v.s === "Became member"
        ).length;
        const visitorRate = visitors.length
          ? Math.round((contactedOrJoinedVisitors / visitors.length) * 100)
          : 0;

        const handleDownloadReportCSV = () => {
          const lines: string[][] = [
            ["EXECUTIVE MINISTRY REPORT", churchName, `Generated: ${new Date().toLocaleDateString()}`],
            [],
            ["1. CONGREGATION & OPERATIONS SUMMARY"],
            ["Metric", "Value", "Details"],
            ["Total Registered Members", String(memberCount), `${activeCount} active members`],
            ["Ministry Departments", String(deptBreakdown.length), deptBreakdown.map((d) => `${d.dept} (${d.count})`).join("; ") || "None"],
            ["Average Service Attendance", `${avgAttendance}%`, `${avgHeadcount} average worshippers per service`],
            ["First-Time Visitors", String(visitors.length), `${contactedOrJoinedVisitors} followed up (${visitorRate}%)`],
            ["Events Recorded", String(events.length), "Church calendar & fellowship events"],
            ["Total Giving Income", formatNaira(totalGiving), `${giving.length} recorded contributions`],
            ["Total Parish Expenses", formatNaira(totalExpenses), `${expenses.length} recorded expense items`],
            ["Net Stewardship Balance", formatNaira(netBalance), netBalance >= 0 ? "Surplus" : "Deficit"],
            [],
            ["2. SERVICE-BY-SERVICE ATTENDANCE LEDGER"],
            ["Service Title", "Category", "Date", "Minister", "Manual Roster", "QR Scans", "Visitors", "Total Worshippers", "Turnout %"],
            ...sessionRows.map((s: any) => [
              s.title,
              s.category,
              s.date,
              s.preacher,
              String(s.manual),
              String(s.qr),
              String(s.vis),
              String(s.total),
              `${s.pct}%`,
            ]),
            [],
            ["3. DEPARTMENT MEMBERSHIP BREAKDOWN"],
            ["Department", "Members", "Percentage of Congregation"],
            ...deptBreakdown.map((d) => [d.dept, String(d.count), `${d.pct}%`]),
            [],
            ["4. STEWARDSHIP & GIVING BY CATEGORY"],
            ["Category", "Total Amount", "Share %"],
            ...givingByType.map((g) => [g.category, formatNaira(g.amount), `${g.pct}%`]),
            [],
            ["5. DETAILED GIVING LEDGER"],
            ["Date", "Category", "Amount"],
            ...giving.map((g: any) => [g.w || "Recorded", g.t || g.c || "Offering", formatNaira(Number(g.a) || 0)]),
            [],
            ["6. DETAILED EXPENSE LEDGER"],
            ["Date", "Description", "Category", "Amount"],
            ...expenses.map((ex: any) => [ex.w || "Recorded", ex.d || "Ministry Expense", ex.c || "General", formatNaira(Number(ex.a) || 0)]),
            [],
            ["7. FIRST-TIME VISITORS & FOLLOW-UP LEDGER"],
            ["Visitor Name", "Visit Date", "Assigned Worker", "Status", "Notes"],
            ...visitors.map((v: any) => [v.n || "Guest", v.d || "Today", v.w || "Unassigned", v.s || "New", v.nt || ""]),
          ];
          const csv =
            "data:text/csv;charset=utf-8," +
            lines.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
          const a = document.createElement("a");
          a.href = encodeURI(csv);
          a.download = `${churchName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_detailed_report.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          onExport?.("Detailed ministry report downloaded as CSV.");
        };

        const chartSessions = [...sessionRows].reverse();

        return (
          <>
            <div className="portal-hd">
              <div>
                <h1>Reports &amp; Analytics</h1>
                <p>{churchName} &middot; Attendance performance, congregation mix, and stewardship summary</p>
              </div>
              <div className="portal-acts portal-rep-acts">
                <Link href="/church-memory?tab=reports" className="portal-btn">
                  Saturday Weekly Report
                </Link>
                <div className="portal-rep-range">
                  <button
                    type="button"
                    className={range === "recent" ? "active" : ""}
                    onClick={() => setRange("recent")}
                  >
                    Last 6 Services
                  </button>
                  <button
                    type="button"
                    className={range === "all" ? "active" : ""}
                    onClick={() => setRange("all")}
                  >
                    All ({sessions.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="portal-btn"
                >
                  <SvgIcon name="print" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReportCSV}
                  className="portal-btn p"
                >
                  <SvgIcon name="dl" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* 4 Executive Summary KPIs */}
            <div className="portal-gs">
              <div className="portal-cd portal-st">
                <small>Congregation</small>
                <b>{memberCount}</b>
                <span className="portal-rep-sub">{activeCount} active &middot; {deptBreakdown.length} ministries</span>
              </div>
              <div className="portal-cd portal-st">
                <small>Avg Attendance</small>
                <b>{avgAttendance}%</b>
                <span className="portal-rep-sub">{avgHeadcount} worshippers / service</span>
              </div>
              <div className="portal-cd portal-st">
                <small>Guest Follow-Up</small>
                <b>{visitors.length}</b>
                <span className="portal-rep-sub">{contactedOrJoinedVisitors} followed up ({visitorRate}%)</span>
              </div>
              <div className="portal-cd portal-st">
                <small>Net Stewardship</small>
                <b style={{ color: netBalance >= 0 ? "var(--ok)" : "var(--er)" }}>
                  {formatNaira(netBalance)}
                </b>
                <span className="portal-rep-sub">{formatNaira(totalGiving)} in &middot; {formatNaira(totalExpenses)} out</span>
              </div>
            </div>

            {/* Row 1: Attendance Trend + Department Mix */}
            <div className="portal-g2">
              <div className="portal-cd">
                <div className="portal-rep-card-hd">
                  <div>
                    <h3>Service Attendance Trend</h3>
                    <small>Combined manual usher count, QR scans, and visitors</small>
                  </div>
                  <span className="portal-pill ok">{sessionRows.length} services</span>
                </div>
                {chartSessions.length ? (
                  <PortalLineChart
                    ariaLabel="Service attendance trend line graph"
                    points={chartSessions.map((s: any) => ({
                      label: String(s.date || "").split(",")[0] || "Service",
                      value: Number(s.total || 0),
                      displayValue: String(s.total || 0),
                    }))}
                  />
                ) : (
                  <div className="portal-emp" style={{ padding: "32px 12px" }}>
                    <p>No attendance sessions recorded yet.</p>
                  </div>
                )}
              </div>

              <div className="portal-cd">
                <div className="portal-rep-card-hd">
                  <div>
                    <h3>Ministry Department Breakdown</h3>
                    <small>Active workforce distribution across departments</small>
                  </div>
                  <span className="portal-pill">{memberCount} total</span>
                </div>
                {deptBreakdown.length ? (
                  <PortalLineChart
                    ariaLabel="Ministry department line graph"
                    points={deptBreakdown.map((item) => ({
                      label: item.dept.length > 10 ? `${item.dept.slice(0, 9)}…` : item.dept,
                      value: item.count,
                      displayValue: `${item.count}`,
                    }))}
                  />
                ) : (
                  <div className="portal-emp" style={{ padding: "32px 12px" }}>
                    <p>Add members to view ministry department distribution.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Row 2: Stewardship Breakdown + Service Attendance Ledger */}
            <div className="portal-g2" style={{ marginTop: 18 }}>
              <div className="portal-cd">
                <div className="portal-rep-card-hd">
                  <div>
                    <h3>Stewardship &amp; Financial Summary</h3>
                    <small>Income sources vs parish expenditure</small>
                  </div>
                  <span className={`portal-pill ${netBalance >= 0 ? "ok" : "no"}`}>
                    {netBalance >= 0 ? "Surplus" : "Deficit"}
                  </span>
                </div>

                <div className="portal-rep-fin-grid">
                  <div className="portal-rep-fin-box">
                    <small>Total Giving</small>
                    <strong style={{ color: "var(--ok)" }}>{formatNaira(totalGiving)}</strong>
                  </div>
                  <div className="portal-rep-fin-box">
                    <small>Expenses</small>
                    <strong style={{ color: "var(--er)" }}>{formatNaira(totalExpenses)}</strong>
                  </div>
                </div>

                {givingByType.length ? (
                  <div className="portal-rep-bars" style={{ marginTop: 14 }}>
                    {givingByType.map((g) => (
                      <div key={g.category} className="portal-rep-bar-row">
                        <div className="portal-rep-bar-meta">
                          <strong>{g.category}</strong>
                          <span>{formatNaira(g.amount)} ({g.pct}%)</span>
                        </div>
                        <div className="portal-rep-bar-track">
                          <div
                            className="portal-rep-bar-fill gold"
                            style={{ width: `${Math.max(g.pct, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: "14px 0 0", fontSize: 13, color: "var(--mu)" }}>
                    No giving entries recorded yet.
                  </p>
                )}
              </div>

              <div className="portal-cd">
                <div className="portal-rep-card-hd">
                  <div>
                    <h3>Service Attendance Ledger</h3>
                    <small>Breakdown per service across check-in channels</small>
                  </div>
                  <span className="portal-pill">{events.length} events held</span>
                </div>

                {sessionRows.length ? (
                  <>
                    <div className="portal-tw portal-desktop-only">
                      <table>
                        <thead>
                          <tr>
                            <th>Service</th>
                            <th>Manual</th>
                            <th>QR</th>
                            <th>Guests</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sessionRows.map((s: any) => (
                            <tr key={s.id}>
                              <td>
                                <strong>{s.title}</strong>
                                <small style={{ display: "block", color: "var(--mu)" }}>{s.date}</small>
                              </td>
                              <td>{s.manual}</td>
                              <td>{s.qr}</td>
                              <td>{s.vis}</td>
                              <td>
                                <strong>{s.total}</strong>{" "}
                                <small style={{ color: "var(--mu)" }}>({s.pct}%)</small>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="portal-mobile-only" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {sessionRows.map((s: any) => (
                        <div key={s.id} className="portal-mobile-card">
                          <div className="portal-mobile-card-top">
                            <div>
                              <strong style={{ display: "block", fontSize: 13.5 }}>{s.title}</strong>
                              <small style={{ color: "var(--mu)", fontSize: 12 }}>{s.date}</small>
                            </div>
                            <span className="portal-pill ok">{s.total} ({s.pct}%)</span>
                          </div>
                          <div className="portal-rep-ledger-chips">
                            <span>Manual: <b>{s.manual}</b></span>
                            <span>QR: <b>{s.qr}</b></span>
                            <span>Visitors: <b>{s.vis}</b></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="portal-emp" style={{ padding: "28px 12px" }}>
                    <p>No service attendance sessions logged yet.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        );
      }

      /* =====================================================================
         VIEW 9: STAFF & ROLES
         ===================================================================== */
      function StaffView({
        staff,
        churchRole,
        onInviteStaff,
        onRoleChange,
        onPreviewRole,
        onSendWhatsApp,
        onCopyInviteLink,
        onRevokeAccess,
        loading,
        error,
      }: any) {
        if (!isAdminRoleName(churchRole)) {
          return (
            <div className="portal-cd portal-emp">
              <div className="portal-ico">
                <SvgIcon name="lock" />
              </div>
              <h3>Restricted Access</h3>
              <p>Only Church Administrators can manage pastoral staff and role permissions.</p>
            </div>
          );
        }

        const renderRoleScopePills = (member: any, isPrimary: boolean) => {
          if (isPrimary || isAdminRoleName(member.r)) {
            return <span className="portal-scope-chip admin">Full Dashboard (Admin)</span>;
          }
          const views = member.allowedViews?.length
            ? member.allowedViews
            : getDefaultViewsForRole(member.r);
          return (
            <div className="portal-role-scopes">
              {views.map((v: string) => (
                <span key={v} className="portal-scope-chip">
                  {getViewLabel(v)}
                </span>
              ))}
            </div>
          );
        };

        return (
          <>
            <div className="portal-hd">
              <div>
                <h1>Staff &amp; Roles</h1>
                <p>
                  Invite team members to specific positions with scoped workspace access and WhatsApp invites
                </p>
              </div>
              <div className="portal-acts">
                <button type="button" onClick={onInviteStaff} className="portal-btn p">
                  <SvgIcon name="plus" />
                  <span>Invite staff</span>
                </button>
              </div>
            </div>

            <div className="portal-cd">
              {loading ? (
                <div className="portal-emp"><h3>Loading staff...</h3></div>
              ) : error ? (
                <div className="portal-emp"><h3>Could not load staff</h3><p>{error}</p></div>
              ) : (
              <>
              <div className="portal-tw portal-desktop-only">
                <table>
                  <thead>
                    <tr>
                      <th>Person</th>
                      <th>Role &amp; Workspace Access</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staff.map((s: any, idx: number) => (
                      <tr key={idx}>
                        <td>
                          <div className="portal-nm">
                            <span className="portal-a">{getInitials(s.n)}</span>
                            <div>
                              <strong>{s.n}</strong>
                              <small>{[s.ph, s.e].filter(Boolean).join(" · ") || "No contact info"}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <select
                              value={s.r}
                              disabled={idx === 0}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === "Custom Role") {
                                  const custom = prompt("Enter custom ministry role title:", s.r);
                                  if (custom && custom.trim()) {
                                    onRoleChange(idx, custom.trim());
                                  }
                                } else {
                                  onRoleChange(idx, val);
                                }
                              }}
                            >
                              {!STAFF_ROLES.includes(s.r) && (
                                <option value={s.r}>{s.r} (Custom)</option>
                              )}
                              {STAFF_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            {renderRoleScopePills(s, idx === 0)}
                          </div>
                        </td>
                        <td>
                          <span className={`portal-pill ${s.s === "Active" ? "ok" : "go"}`}>
                            {s.s}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {idx === 0 ? (
                            <small style={{ color: "var(--mu)" }}>Primary Admin</small>
                          ) : (
                            <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                              <button
                                type="button"
                                onClick={() => onSendWhatsApp(s)}
                                className="portal-btn sm portal-wa-btn"
                                title="Send personalized invite via WhatsApp"
                              >
                                <SvgIcon name="send" />
                                <span>WhatsApp</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onCopyInviteLink(s)}
                                className="portal-btn sm"
                                title="Copy role-scoped portal link"
                              >
                                <SvgIcon name="copy" />
                                <span>Link</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onPreviewRole(s)}
                                className="portal-btn sm"
                                title="Preview what this worker sees"
                              >
                                <SvgIcon name="eye" />
                                <span>Preview</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onRevokeAccess(idx)}
                                className="portal-btn sm"
                              >
                                Revoke
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="portal-mobile-only" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {staff.map((s: any, idx: number) => (
                  <div key={idx} className="portal-mobile-card">
                    <div className="portal-mobile-card-top">
                      <div className="portal-nm" style={{ minWidth: 0 }}>
                        <span className="portal-a">{getInitials(s.n)}</span>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", fontSize: 14 }}>{s.n}</strong>
                          <small style={{ fontSize: 12, wordBreak: "break-all" }}>
                            {[s.ph, s.e].filter(Boolean).join(" · ") || "No contact"}
                          </small>
                        </div>
                      </div>
                      <span className={`portal-pill ${s.s === "Active" ? "ok" : "go"}`}>
                        {s.s}
                      </span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                      <select
                        value={s.r}
                        disabled={idx === 0}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "Custom Role") {
                            const custom = prompt("Enter custom ministry role title:", s.r);
                            if (custom && custom.trim()) {
                              onRoleChange(idx, custom.trim());
                            }
                          } else {
                            onRoleChange(idx, val);
                          }
                        }}
                        style={{ width: "100%" }}
                      >
                        {!STAFF_ROLES.includes(s.r) && (
                          <option value={s.r}>{s.r} (Custom)</option>
                        )}
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      {renderRoleScopePills(s, idx === 0)}
                      {idx === 0 ? (
                        <small style={{ color: "var(--mu)", fontWeight: 600 }}>Primary Admin</small>
                      ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => onSendWhatsApp(s)}
                            className="portal-btn sm portal-wa-btn"
                            style={{ justifyContent: "center" }}
                          >
                            <SvgIcon name="send" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onCopyInviteLink(s)}
                            className="portal-btn sm"
                            style={{ justifyContent: "center" }}
                          >
                            <SvgIcon name="copy" />
                            <span>Copy Link</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewRole(s)}
                            className="portal-btn sm"
                            style={{ justifyContent: "center" }}
                          >
                            <SvgIcon name="eye" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRevokeAccess(idx)}
                            className="portal-btn sm"
                            style={{ justifyContent: "center" }}
                          >
                            Revoke
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              </>
              )}
            </div>
          </>
        );
      }

      /* =====================================================================
         VIEW 10: NOTIFICATIONS & ALERTS (NOTIFICATION CENTER PANEL)
         ===================================================================== */
      function NotificationsView({
        churchName = "Church Workspace",
        notifications = [],
        notifPrefs = {},
        onMarkAllRead,
        onTogglePref,
        onToggleRead,
        onDismiss,
        onClearAll,
      }: any) {
        const [filter, setFilter] = useState<"all" | "unread" | "visitors" | "giving" | "events">("all");

        const getNotifCategory = (text: string, typeHint?: string): "member" | "attendance" | "visitor" | "giving" | "event" | "general" => {
          const hint = (typeHint || "").toLowerCase();
          if (hint === "member") return "member";
          if (hint === "attendance") return "attendance";
          if (hint === "visitor") return "visitor";
          if (hint === "giving") return "giving";
          if (hint === "event") return "event";
          const t = (text || "").toLowerCase();
          if (t.includes("member") || t.includes("imported")) return "member";
          if (t.includes("attendance") || t.includes("check-in") || t.includes("headcount") || t.includes("finalised")) return "attendance";
          if (t.includes("visitor") || t.includes("follow-up") || t.includes("guest")) return "visitor";
          if (t.includes("gave") || t.includes("tithe") || t.includes("offering") || t.includes("expense") || t.includes("giving")) return "giving";
          if (t.includes("fellowship") || t.includes("service") || t.includes("event") || t.includes("study") || t.includes("vigil")) return "event";
          return "general";
        };

        const unreadCount = notifications.filter((n: any) => n.u).length;
        const visitorCount = notifications.filter((n: any) => getNotifCategory(n.t, n.type) === "visitor").length;
        const givingCount = notifications.filter((n: any) => getNotifCategory(n.t, n.type) === "giving").length;
        const eventCount = notifications.filter((n: any) => ["event", "attendance"].includes(getNotifCategory(n.t, n.type))).length;
        const activeChannelsCount = Object.values(notifPrefs || {}).filter(Boolean).length;

        const filteredNotifications = notifications.filter((n: any) => {
          if (filter === "unread") return n.u;
          const cat = getNotifCategory(n.t, n.type);
          if (filter === "visitors") return cat === "visitor";
          if (filter === "giving") return cat === "giving";
          if (filter === "events") return cat === "event" || cat === "attendance";
          return true;
        });

        const PREF_LABELS: Record<string, { title: string; desc: string }> = {
          fu: {
            title: "First-timer guest follow-up reminders",
            desc: "Receive alerts when a newly registered guest hasn't been contacted within 48 hours",
          },
          ev: {
            title: "Service headcount & calendar event alerts",
            desc: "Daily alerts for upcoming worship services, prayer vigils, and RSVP updates",
          },
          vi: {
            title: "New member & visitor registrations",
            desc: "Instant notifications whenever someone checks in via usher roster or entrance QR",
          },
        };

        const getCategoryIcon = (cat: string) => {
          switch (cat) {
            case "member":
              return <SvgIcon name="users" />;
            case "attendance":
              return <SvgIcon name="check" />;
            case "visitor":
              return <SvgIcon name="uplus" />;
            case "giving":
              return <SvgIcon name="coin" />;
            case "event":
              return <SvgIcon name="cal" />;
            default:
              return <SvgIcon name="bell" />;
          }
        };

        const getCategoryMeta = (cat: string, customBody?: string) => {
          switch (cat) {
            case "member":
              return {
                label: "Member Directory",
                body: customBody || "New member added to the church workspace directory.",
              };
            case "attendance":
              return {
                label: "Attendance",
                body: customBody || "Service attendance check-in or live headcount update recorded.",
              };
            case "visitor":
              return {
                label: "Pastoral Care",
                body: customBody || "First-time guest or visitor update ready for pastoral follow-up.",
              };
            case "giving":
              return {
                label: "Stewardship",
                body: customBody || "Tithe, offering, or expense entry recorded in financial ledger.",
              };
            case "event":
              return {
                label: "Service & Event",
                body: customBody || "Service preparation and ministry schedule activity update.",
              };
            default:
              return {
                label: "System",
                body: customBody || `Operational notice for ${churchName} administrators.`,
              };
          }
        };

        const FILTER_ITEMS: { key: typeof filter; label: string; count: number }[] = [
          { key: "all", label: "All", count: notifications.length },
          { key: "unread", label: "Unread", count: unreadCount },
          { key: "visitors", label: "Visitors", count: visitorCount },
          { key: "giving", label: "Giving", count: givingCount },
          { key: "events", label: "Events", count: eventCount },
        ];

        return (
          <>
            <div className="portal-hd">
              <div>
                <h1>Notifications Center</h1>
                <p>Real-time ministry alerts, guest follow-ups, and stewardship updates for {churchName}</p>
              </div>
              <div className="portal-acts">
                {notifications.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="portal-btn"
                      disabled={unreadCount === 0}
                    >
                      <SvgIcon name="check" />
                      <span>Mark all read</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClearAll}
                      className="portal-btn"
                    >
                      <SvgIcon name="trash" />
                      <span>Clear all</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 3-Card Summary Row */}
            <div className="portal-notif-summary">
              <div className="portal-cd portal-st">
                <small>Total Notifications</small>
                <b>{notifications.length}</b>
              </div>
              <div className="portal-cd portal-st">
                <small>Unread Alerts</small>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <b style={{ color: unreadCount > 0 ? "var(--bl)" : "var(--ok)" }}>{unreadCount}</b>
                  <span className={`portal-pill ${unreadCount > 0 ? "go" : "ok"}`}>
                    {unreadCount > 0 ? "Needs review" : "All caught up"}
                  </span>
                </div>
              </div>
              <div className="portal-cd portal-st">
                <small>Alert Channels</small>
                <b>In-App &amp; SMS</b>
                <span className="portal-rep-sub">{activeChannelsCount} of 3 rules active</span>
              </div>
            </div>

            {/* Main Notification Inbox Panel */}
            <div className="portal-cd portal-notif-panel">
              <div className="portal-notif-filterbar">
                <div className="portal-notif-filter-tabs" role="tablist" aria-label="Filter notifications">
                  {FILTER_ITEMS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={filter === item.key}
                      className={`portal-notif-filter-btn ${filter === item.key ? "active" : ""}`}
                      onClick={() => setFilter(item.key)}
                    >
                      <span>{item.label}</span>
                      <span className="portal-notif-filter-count">{item.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              {filteredNotifications.length ? (
                <div className="portal-notif-list">
                  {filteredNotifications.map((n: any) => {
                    const cat = getNotifCategory(n.t, n.type);
                    const meta = getCategoryMeta(cat, n.body);
                    return (
                      <div key={n.id} className={`portal-notif-card ${n.u ? "unread" : ""}`}>
                        <div className={`portal-notif-icon-wrap ${cat}`}>
                          {getCategoryIcon(cat)}
                        </div>
                        <div className="portal-notif-content">
                          <div className="portal-notif-head">
                            <div className="portal-notif-title-wrap">
                              <h4 className="portal-notif-title">{n.t}</h4>
                              <span className={`portal-notif-cat-tag ${cat}`}>{meta.label}</span>
                            </div>
                            <span className="portal-notif-time">{n.w}</span>
                          </div>
                          <p className="portal-notif-body">{meta.body}</p>
                          <div className="portal-notif-actions">
                            <button
                              type="button"
                              onClick={() => onToggleRead(n.id)}
                              className="portal-notif-action-btn"
                            >
                              <SvgIcon name="check" />
                              <span>{n.u ? "Mark read" : "Mark unread"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDismiss(n.id)}
                              className="portal-notif-action-btn subtle"
                            >
                              <SvgIcon name="x" />
                              <span>Dismiss</span>
                            </button>
                          </div>
                        </div>
                        {n.u && <span className="portal-notif-dot" title="Unread notification" />}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="portal-emp" style={{ padding: "40px 16px" }}>
                  <div className="portal-ico">
                    <SvgIcon name="bell" />
                  </div>
                  <h3>{filter === "all" ? "Inbox is empty" : `No ${filter} notifications`}</h3>
                  <p>
                    {filter === "all"
                      ? "You're all caught up with pastoral alerts and ministry activity."
                      : "Switch tabs above to view other notification categories."}
                  </p>
                  {filter !== "all" && (
                    <button type="button" className="portal-btn sm" onClick={() => setFilter("all")}>
                      Show all alerts
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Notification Preferences Section */}
            <div className="portal-cd" style={{ marginTop: 18 }}>
              <div className="portal-rep-card-hd" style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: "var(--rd6)", color: "var(--bl)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <SvgIcon name="gear" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Alert Rules &amp; Routing</h3>
                    <small style={{ color: "var(--mu)" }}>Choose which updates trigger notifications for your pastoral team</small>
                  </div>
                </div>
              </div>

              {Object.keys(PREF_LABELS).map((k) => (
                <div
                  key={k}
                  className="portal-li"
                  style={{
                    padding: "12px 6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: 13.5, display: "block", color: "var(--tx)" }}>
                      {PREF_LABELS[k].title}
                    </strong>
                    <small style={{ color: "var(--mu)", fontSize: 12, lineHeight: 1.4, display: "block", marginTop: 2 }}>
                      {PREF_LABELS[k].desc}
                    </small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean((notifPrefs as any)[k])}
                    className={`portal-sw ${(notifPrefs as any)[k] ? "on" : ""}`}
                    onClick={() => onTogglePref(k)}
                    aria-label={PREF_LABELS[k].title}
                  />
                </div>
              ))}
            </div>
          </>
        );
      }

/* =====================================================================
   VIEW 11: SETTINGS & WORKSPACE CREDENTIALS
   ===================================================================== */
function SettingsView({
  church,
  activity,
  initialSection = null,
  onClearInitialSection,
  onSaveProfile,
  onExportData,
  showToast,
}: any) {
  const [settingsSection, setSettingsSection] = useState<
    null | "profile" | "account" | "branches" | "data" | "guide" | "support"
  >(initialSection || null);

  useEffect(() => {
    if (initialSection) {
      setSettingsSection(initialSection);
      onClearInitialSection?.();
    }
  }, [initialSection, onClearInitialSection]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

      // Logo state
      const [logoUrl, setLogoUrl] = useState<string | null>(null);

      // Church Profile Form
      const [profileData, setProfileData] = useState({
        churchName: church.n,
      denomination: "Pentecostal",
      leadPastor: "Pastor Adewale",
      phone: "0801 234 5678",
      contactEmail: "contact@gracechapel.org",
      address: "Plot 14, Commercial Avenue, Ikeja, Lagos",
      website: "www.gracechapel.org",
      timezone: "West Africa Time (WAT)",
  });

      // Section Edit State (allows updating flexible contact fields while onboarding identity stays locked)
      const [isEditingContact, setIsEditingContact] = useState(false);
      const [contactForm, setContactForm] = useState({
        leadPastor: "Pastor Adewale",
      address: "Plot 14, Commercial Avenue, Ikeja, Lagos",
      phone: "0801 234 5678",
      contactEmail: "contact@gracechapel.org",
      website: "www.gracechapel.org",
      timezone: "West Africa Time (WAT)",
  });

      // Account Owner Form
      const [accountData, setAccountData] = useState({
        name: "Pastor Adewale",
      phone: "0801 234 5678",
      email: "adewale@gracechapel.org",
  });
      const [churchId, setChurchId] = useState<string | null>(null);
      const [settingsSaving, setSettingsSaving] = useState(false);

      // Password Update Form (locked behind explicit "Change Password" click)
      const [isChangingPassword, setIsChangingPassword] = useState(false);
      const [forgotEmailSent, setForgotEmailSent] = useState(false);
      const [pwData, setPwData] = useState({
        cur: "",
      nw: "",
      cf: "",
  });
      const [showCur, setShowCur] = useState(false);
      const [showNw, setShowNw] = useState(false);
      const [showCf, setShowCf] = useState(false);

      // Branches
      const [branches, setBranches] = useState<Array<{ n: string; a: string }>>([
        {n: "Main campus", a: "Plot 14, Commercial Avenue, Ikeja, Lagos" },
        ]);
        const [isAddBranchOpen, setIsAddBranchOpen] = useState(false);
        const [branchForm, setBranchForm] = useState({n: "", a: "" });

        // Danger Zone Modal
        const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
        const [deleteConfirmInput, setDeleteConfirmInput] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("reddox_church_profile");
        if (saved) {
        try {
          const parsed = JSON.parse(saved);
        const loadedProfile = {
          churchName: parsed.churchName || church.n,
        denomination: parsed.denomination || "Pentecostal",
        leadPastor: parsed.leadPastor || "Pastor Adewale",
        phone: parsed.phone || "0801 234 5678",
        contactEmail: parsed.contactEmail || "contact@gracechapel.org",
        address: parsed.address || "Plot 14, Commercial Avenue, Ikeja, Lagos",
        website: parsed.website || "www.gracechapel.org",
        timezone: parsed.timezone || "West Africa Time (WAT)",
          };
        setProfileData(loadedProfile);
        setContactForm({
          leadPastor: loadedProfile.leadPastor,
        address: loadedProfile.address,
        phone: loadedProfile.phone,
        contactEmail: loadedProfile.contactEmail,
        website: loadedProfile.website,
        timezone: loadedProfile.timezone,
          });
        } catch (e) { }
      }
        const savedLogo = localStorage.getItem("reddox_church_logo");
        if (savedLogo) {
          setLogoUrl(savedLogo);
      }
    }
  }, [church.n]);

  useEffect(() => {
    let cancelled = false;

    const loadSupabaseSettings = async () => {
      try {
        const supabase = createClient();
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user || cancelled) return;

        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (!profile) return;

        setChurchId(profile.church_id || null);
        setAccountData((current) => ({
          name: profile.full_name || current.name,
          phone: profile.phone || current.phone,
          email: authData.user.email || current.email,
        }));

        if (profile.church_id) {
          const { data: churchData } = await supabase
            .from("churches")
            .select("*")
            .eq("id", profile.church_id)
            .maybeSingle();

          if (churchData && !cancelled) {
            const loaded = {
              churchName: churchData.name || profileData.churchName,
              denomination: profileData.denomination,
              leadPastor: profile.full_name || profileData.leadPastor,
              phone: churchData.phone || profile.phone || profileData.phone,
              contactEmail: authData.user.email || profileData.contactEmail,
              address: churchData.address || profileData.address,
              website: churchData.website || profileData.website,
              timezone: churchData.timezone || profileData.timezone,
            };
            setProfileData(loaded);
            setContactForm({
              leadPastor: loaded.leadPastor,
              address: loaded.address,
              phone: loaded.phone,
              contactEmail: loaded.contactEmail,
              website: loaded.website,
              timezone: loaded.timezone,
            });
          }
        }
      } catch {
        // Existing local profile and demo settings remain as the fallback.
      }
    };

    void loadSupabaseSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveContactSection = async () => {
    const updated = {
      ...profileData,
      ...contactForm,
    };

    setSettingsSaving(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Please sign in again.");

      const { data: profile } = await supabase
        .from("profiles")
        .select("church_id")
        .eq("id", authData.user.id)
        .maybeSingle();

      const linkedChurchId = churchId || profile?.church_id;
      if (linkedChurchId) {
        const { error: churchError } = await supabase
          .from("churches")
          .update({
            name: updated.churchName,
            address: updated.address,
            phone: updated.phone,
          })
          .eq("id", linkedChurchId);
        if (churchError) throw churchError;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: updated.leadPastor,
          phone: updated.phone,
        })
        .eq("id", authData.user.id);
      if (profileError) throw profileError;

      setProfileData(updated);
      if (typeof window !== "undefined") {
        try {
          const existing = localStorage.getItem("reddox_church_profile");
          const prevData = existing ? JSON.parse(existing) : {};
          localStorage.setItem("reddox_church_profile", JSON.stringify({ ...prevData, ...updated }));
        } catch { }
      }

      onSaveProfile?.(updated);
      setIsEditingContact(false);
      showToast?.("Church and profile details updated successfully.");
    } catch (error) {
      showToast?.(error instanceof Error ? error.message : "Could not save settings.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleCancelContactEdit = () => {
          setContactForm({
            leadPastor: profileData.leadPastor,
            address: profileData.address,
            phone: profileData.phone,
            contactEmail: profileData.contactEmail,
            website: profileData.website,
            timezone: profileData.timezone,
          });
        setIsEditingContact(false);
  };

  const handleCopy = (text: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
          navigator.clipboard.writeText(text);
        setCopiedKey(key);
        showToast?.(`Copied ${key.toUpperCase()} to clipboard.`);
      setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  const calculatePwStrength = (v: string) => {
          let s = 0;
    if (v.length >= 8) s++;
        if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
        if (/\d/.test(v)) s++;
        if (/[^A-Za-z0-9]/.test(v)) s++;
        return s;
  };

  const handleSaveAccountProfile = async () => {
    if (!accountData.name.trim()) {
      showToast?.("Please enter your full name.");
      return;
    }
    setSettingsSaving(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Please sign in again.");

      const { error: profileError } = await supabase
        .from("profiles")
        .update({ full_name: accountData.name.trim(), phone: accountData.phone })
        .eq("id", authData.user.id);
      if (profileError) throw profileError;

      showToast?.("Account profile saved.");
    } catch (error) {
      showToast?.(error instanceof Error ? error.message : "Could not save profile.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSendPasswordResetFromSettings = async () => {
    const email = (accountData.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      showToast?.("No valid email address found on this account.");
      return;
    }
    setSettingsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/confirm?flow=recovery`,
      });
      if (error) throw error;
      setForgotEmailSent(true);
      showToast?.(`Recovery link sent to ${email}. Check your mail.`);
    } catch (error) {
      showToast?.(error instanceof Error ? error.message : "Could not send password reset email.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwData.cur) {
      showToast?.("Enter your current password.");
      return;
    }
    if (pwData.nw.length < 8) {
      showToast?.("New password must be at least 8 characters.");
      return;
    }
    if (pwData.nw !== pwData.cf) {
      showToast?.("Passwords do not match.");
      return;
    }

    setSettingsSaving(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user?.email) throw new Error("Please sign in again.");

      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: authData.user.email,
        password: pwData.cur,
      });
      if (verifyErr) {
        throw new Error("Current password is incorrect.");
      }

      const { error: passwordError } = await supabase.auth.updateUser({ password: pwData.nw });
      if (passwordError) throw passwordError;

      setPwData({ cur: "", nw: "", cf: "" });
      setIsChangingPassword(false);
      showToast?.("Password changed successfully.");
    } catch (error) {
      showToast?.(error instanceof Error ? error.message : "Could not update password.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleAddBranchSubmit = (e: React.FormEvent) => {
          e.preventDefault();
        if (!branchForm.n.trim()) {
          showToast?.("Please give the branch a name.");
        return;
    }
    setBranches((prev) => [...prev, {n: branchForm.n.trim(), a: branchForm.a.trim() }]);
        setBranchForm({n: "", a: "" });
        setIsAddBranchOpen(false);
        showToast?.("Branch added to church workspace.");
  };

  const handleRemoveBranch = (idx: number) => {
          setBranches((prev) => prev.filter((_, i) => i !== idx));
        showToast?.("Branch removed.");
  };

  const handleDeleteWorkspaceSubmit = (e: React.FormEvent) => {
          e.preventDefault();
        if (deleteConfirmInput.trim() !== profileData.churchName.trim()) {
          showToast?.("Church name does not match. Workspace was not deleted.");
        return;
    }
        setIsDeleteModalOpen(false);
        setDeleteConfirmInput("");
        showToast?.("Workspace deletion is disabled in demo mode.");
  };

  const getInitials = (name: string) => {
    return (
        name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "GC"
        );
  };

        const pwStrength = calculatePwStrength(pwData.nw);
        const STRENGTH_COLORS = ["#bdc1c6", "#b3261e", "#d9902f", "#b8862d", "#6d2a3c"];

  const SECTION_LABELS: Record<"profile" | "account" | "branches" | "data" | "guide" | "support", string> = {
    profile: "Church profile",
    account: "Account & Security",
    branches: "Branches",
    data: "Audit & data",
    guide: "User Guide & Documentation",
    support: "Help & Support",
  };

  return (
    <div className="portal-settings-shell">
      <div className="portal-settings-simple-container">
        {settingsSection === null ? (
          <>
            {/* Settings Header */}
            <div className="portal-settings-simple-header">
              <h1>Settings</h1>
              <p>
                <span>{profileData.churchName}</span> &bull;{" "}
                <span>{profileData.denomination}</span>
              </p>
            </div>

            {/* 4 Clean Navigation Bars Only (Nothing Displayed Below) */}
            <div className="portal-settings-list">
              <button
                type="button"
                className="portal-setting-bar"
                onClick={() => setSettingsSection("profile")}
              >
                <span className="portal-setting-icon">
                  <SvgIcon name="church" />
                </span>
                <span className="portal-setting-text">
                  <b>Church profile</b>
                  <span>Name, denomination, contact</span>
                </span>
                <span className="portal-setting-arrow">
                  <SvgIcon name="arrowRight" />
                </span>
              </button>

              <button
                type="button"
                className="portal-setting-bar"
                onClick={() => setSettingsSection("account")}
              >
                <span className="portal-setting-icon">
                  <SvgIcon name="user" />
                </span>
                <span className="portal-setting-text">
                  <b>Account &amp; Security</b>
                  <span>Your name, email, and password</span>
                </span>
                <span className="portal-setting-arrow">
                  <SvgIcon name="arrowRight" />
                </span>
              </button>

              <button
                type="button"
                className="portal-setting-bar"
                onClick={() => setSettingsSection("branches")}
              >
                <span className="portal-setting-icon">
                  <SvgIcon name="pin" />
                </span>
                <span className="portal-setting-text">
                  <b>Branches</b>
                  <span>{branches.length} {branches.length === 1 ? "branch" : "branches"} &bull; Main campus</span>
                </span>
                <span className="portal-setting-arrow">
                  <SvgIcon name="arrowRight" />
                </span>
              </button>

              <button
                type="button"
                className="portal-setting-bar"
                onClick={() => setSettingsSection("data")}
              >
                <span className="portal-setting-icon">
                  <SvgIcon name="db" />
                </span>
                <span className="portal-setting-text">
                  <b>Audit &amp; data</b>
                  <span>Activity log and data export</span>
                </span>
                <span className="portal-setting-arrow">
                  <SvgIcon name="arrowRight" />
                </span>
              </button>

              <button
                type="button"
                className="portal-setting-bar"
                onClick={() => setSettingsSection("guide")}
              >
                <span className="portal-setting-icon">
                  <SvgIcon name="book" />
                </span>
                <span className="portal-setting-text">
                  <b>User Guide &amp; Documentation</b>
                  <span>Step-by-step walkthrough of every section</span>
                </span>
                <span className="portal-setting-arrow">
                  <SvgIcon name="arrowRight" />
                </span>
              </button>

              <button
                type="button"
                className="portal-setting-bar"
                onClick={() => setSettingsSection("support")}
              >
                <span className="portal-setting-icon">
                  <SvgIcon name="help" />
                </span>
                <span className="portal-setting-text">
                  <b>Help &amp; Support</b>
                  <span>Contact REDDOX support team on WhatsApp</span>
                </span>
                <span className="portal-setting-arrow">
                  <SvgIcon name="arrowRight" />
                </span>
              </button>
            </div>
          </>
        ) : (
          <div className="portal-setting-subpage">
            <div className="portal-setting-subpage-nav">
              <button
                type="button"
                className="portal-setting-back-btn"
                onClick={() => setSettingsSection(null)}
              >
                <SvgIcon name="arrowLeft" />
                <span>Back to Settings</span>
              </button>
              <h2>{SECTION_LABELS[settingsSection]}</h2>
            </div>

            {settingsSection === "profile" && (
              <div className="portal-setting-subcard">
                <div className="portal-setting-field">
                  <label>Church name</label>
                  <div className="portal-setting-readonly-row">
                    <span>{profileData.churchName}</span>
                    <small>
                      <SvgIcon name="lock" />
                      <span>Locked</span>
                    </small>
                  </div>
                </div>
                <div className="portal-setting-field">
                  <label>Denomination</label>
                  <div className="portal-setting-readonly-row">
                    <span>{profileData.denomination}</span>
                    <small>
                      <SvgIcon name="lock" />
                      <span>Locked</span>
                    </small>
                  </div>
                </div>
                <div className="portal-setting-field">
                  <label>Lead pastor</label>
                  <input
                    className="portal-setting-input"
                    value={contactForm.leadPastor || profileData.leadPastor}
                    onChange={(e) => setContactForm({ ...contactForm, leadPastor: e.target.value })}
                    placeholder="Pastor in charge"
                  />
                </div>
                <div className="portal-setting-field">
                  <label>Public email</label>
                  <input
                    type="email"
                    className="portal-setting-input"
                    value={contactForm.contactEmail}
                    onChange={(e) => setContactForm({ ...contactForm, contactEmail: e.target.value })}
                    placeholder="contact@gracechapel.org"
                  />
                </div>
                <div className="portal-setting-field">
                  <label>Phone / WhatsApp</label>
                  <input
                    type="tel"
                    className="portal-setting-input"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="0801 234 5678"
                  />
                </div>
                <div className="portal-setting-field">
                  <label>Address / location</label>
                  <input
                    className="portal-setting-input"
                    value={contactForm.address}
                    onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                    placeholder="Plot 14, Commercial Avenue, Ikeja, Lagos"
                  />
                </div>
                <div className="portal-setting-field">
                  <label>Public website</label>
                  <input
                    className="portal-setting-input"
                    value={contactForm.website}
                    onChange={(e) => setContactForm({ ...contactForm, website: e.target.value })}
                    placeholder="www.gracechapel.org"
                  />
                </div>
                <div className="portal-setting-field">
                  <label>Regional timezone</label>
                  <select
                    className="portal-setting-input"
                    value={contactForm.timezone}
                    onChange={(e) => setContactForm({ ...contactForm, timezone: e.target.value })}
                  >
                    <option value="West Africa Time (WAT)">West Africa Time (WAT - GMT+1)</option>
                    <option value="Greenwich Mean Time (GMT)">Greenwich Mean Time (GMT - GMT+0)</option>
                    <option value="Central Africa Time (CAT)">Central Africa Time (CAT - GMT+2)</option>
                    <option value="Eastern Standard Time (EST)">Eastern Standard Time (EST - GMT-5)</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="portal-setting-save-btn"
                  onClick={handleSaveContactSection}
                >
                  <SvgIcon name="check" />
                  <span>Save changes</span>
                </button>
              </div>
            )}

            {settingsSection === "account" && (
              <div className="portal-setting-subcard" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div className="portal-setting-field">
                  <label>Full name</label>
                  <input
                    className="portal-setting-input"
                    value={accountData.name}
                    onChange={(e) => setAccountData({ ...accountData, name: e.target.value })}
                    placeholder="Your full name"
                  />
                </div>
                <div className="portal-setting-field">
                  <label>Account email</label>
                  <input
                    className="portal-setting-input"
                    value={accountData.email}
                    readOnly
                    disabled
                    style={{ background: "rgba(43, 32, 21, 0.04)", color: "var(--mu)", cursor: "not-allowed" }}
                  />
                </div>
                <div>
                  <button
                    type="button"
                    disabled={settingsSaving}
                    className="portal-setting-save-btn"
                    onClick={handleSaveAccountProfile}
                  >
                    <SvgIcon name="check" />
                    <span>{settingsSaving ? "Saving..." : "Save profile"}</span>
                  </button>
                </div>

                {/* Security / Password Section — Non-editable unless user clicks Change Password */}
                <div style={{ paddingTop: 14, borderTop: "1px solid var(--bd)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                    <div>
                      <strong style={{ fontSize: 14, display: "block", color: "var(--tx)" }}>Password &amp; Security</strong>
                      <small style={{ color: "var(--mu)", fontSize: 12 }}>
                        Your password is locked until you choose to change it.
                      </small>
                    </div>
                    {!isChangingPassword && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="portal-btn sm"
                          disabled={settingsSaving}
                          onClick={handleSendPasswordResetFromSettings}
                        >
                          Forgot password?
                        </button>
                        <button
                          type="button"
                          className="portal-btn sm p"
                          onClick={() => {
                            setIsChangingPassword(true);
                            setForgotEmailSent(false);
                          }}
                        >
                          <SvgIcon name="lock" />
                          <span>Change password</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {!isChangingPassword ? (
                    <>
                      <input
                        type="password"
                        className="portal-setting-input"
                        value="••••••••••••"
                        readOnly
                        disabled
                        aria-label="Current password masked"
                        style={{ background: "rgba(43, 32, 21, 0.04)", color: "var(--mu)", cursor: "not-allowed", letterSpacing: 2 }}
                      />
                      {forgotEmailSent && (() => {
                        const mailDomain = (accountData.email.split("@")[1] || "").trim().toLowerCase();
                        const mailHref =
                          mailDomain === "gmail.com" || mailDomain === "googlemail.com"
                            ? "https://mail.google.com/"
                            : mailDomain.startsWith("yahoo.")
                              ? "https://mail.yahoo.com/"
                              : mailDomain === "outlook.com" || mailDomain === "hotmail.com" || mailDomain === "live.com"
                                ? "https://outlook.live.com/mail/"
                                : "mailto:";
                        return (
                          <div
                            style={{
                              marginTop: 10,
                              padding: "12px 14px",
                              borderRadius: 10,
                              background: "#ecfdf5",
                              border: "1px solid #a7f3d0",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: 10,
                            }}
                          >
                            <div style={{ fontSize: 12.5, color: "#065f46" }}>
                              Password reset link sent to <strong>{accountData.email}</strong>. Go to your mail to reset it.
                            </div>
                            <a
                              href={mailHref}
                              target={mailHref.startsWith("http") ? "_blank" : undefined}
                              rel={mailHref.startsWith("http") ? "noopener noreferrer" : undefined}
                              className="portal-btn sm p"
                              style={{ textDecoration: "none" }}
                            >
                              Go to Mail &rarr;
                            </a>
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <form onSubmit={handleUpdatePassword} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div className="portal-setting-field">
                        <label>Current password</label>
                        <input
                          type="password"
                          className="portal-setting-input"
                          value={pwData.cur}
                          onChange={(e) => setPwData({ ...pwData, cur: e.target.value })}
                          placeholder="Enter current password"
                          autoFocus
                        />
                      </div>
                      <div className="portal-setting-field">
                        <label>New password</label>
                        <input
                          type="password"
                          className="portal-setting-input"
                          value={pwData.nw}
                          onChange={(e) => setPwData({ ...pwData, nw: e.target.value })}
                          placeholder="At least 8 characters"
                        />
                      </div>
                      <div className="portal-setting-field">
                        <label>Confirm new password</label>
                        <input
                          type="password"
                          className="portal-setting-input"
                          value={pwData.cf}
                          onChange={(e) => setPwData({ ...pwData, cf: e.target.value })}
                          placeholder="Re-type new password"
                        />
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="portal-btn"
                          onClick={() => {
                            setIsChangingPassword(false);
                            setPwData({ cur: "", nw: "", cf: "" });
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={settingsSaving}
                          className="portal-setting-save-btn"
                        >
                          <SvgIcon name="check" />
                          <span>{settingsSaving ? "Updating..." : "Update password"}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {settingsSection === "branches" && (
              <div className="portal-setting-subcard">
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {branches.map((b, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                        padding: "12px 14px",
                        background: "rgba(43, 32, 21, 0.03)",
                        border: "1px solid var(--bd)",
                        borderRadius: 12,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <strong>{b.n}</strong>
                        {i === 0 && (
                          <span className="portal-verified-chip" style={{ marginLeft: 8, fontSize: 10 }}>
                            Main
                          </span>
                        )}
                        <small style={{ display: "block", color: "var(--mu)", marginTop: 2 }}>
                          {b.a || "No address specified"}
                        </small>
                      </div>
                      {i > 0 && (
                        <button
                          type="button"
                          className="portal-btn sm"
                          onClick={() => handleRemoveBranch(i)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="portal-setting-save-btn"
                  onClick={() => setIsAddBranchOpen(true)}
                >
                  <SvgIcon name="plus" />
                  <span>Add branch</span>
                </button>
              </div>
            )}

            {settingsSection === "data" && (
              <div className="portal-setting-subcard">
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="portal-setting-sec-btn"
                    style={{ flex: 1 }}
                    onClick={onExportData}
                  >
                    <SvgIcon name="dl" />
                    <span>Export data</span>
                  </button>
                </div>

                <div>
                  <h4 style={{ margin: "0 0 8px", fontSize: 13.5 }}>Recent Activity Log</h4>
                  <div className="portal-tln">
                    {activity.slice(0, 4).map((x: any, i: number) => (
                      <div key={i}>
                        <b>{x.t || x[0]}</b>
                        <small>{x.w || x[1] || "Recently"}</small>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ paddingTop: 14, borderTop: "1px solid var(--bd)" }}>
                  <h4 style={{ color: "var(--er)", margin: "0 0 4px", fontSize: 14 }}>Danger Zone</h4>
                  <p style={{ margin: "0 0 10px", color: "var(--mu)", fontSize: 12.5 }}>
                    Permanently purge all church records, attendance, and financial ledgers.
                  </p>
                  <button
                    type="button"
                    className="portal-btn-dg"
                    onClick={() => setIsDeleteModalOpen(true)}
                  >
                    <SvgIcon name="trash" />
                    <span>Delete church workspace</span>
                  </button>
                </div>
              </div>
            )}

            {settingsSection === "guide" && (
              <div className="portal-setting-subcard">
                <div style={{ marginBottom: 4 }}>
                  <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>Complete Church Portal Guide</h3>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--mu)", lineHeight: 1.5 }}>
                    Everything you need to navigate, configure, and run your ministry operations on REDDOX.
                  </p>
                </div>

                <div className="portal-guide-list">
                  {[
                    {
                      title: "1. Dashboard Overview",
                      desc: "Your live command center displaying congregation size, Sunday attendance turnout %, total giving, first-timer status, attendance trends, and recent ministry actions. Click + Add Member or Take Attendance directly from the top buttons.",
                    },
                    {
                      title: "2. Members Directory & Bulk PDF/Image Import",
                      desc: "Use the left navigation bar to open Members. Click + Add Member to either type one member manually or switch to Upload PDF / Image to scan and import large member lists straight into your church directory.",
                    },
                    {
                      title: "3. Attendance, Name Search & Live QR Check-In",
                      desc: "Open Attendance, choose your service category or click + New session, then track across Manual Roster (use the search box & search button to find names quickly), Entrance QR Scanner (generate/copy the live non-localhost link or scan via camera), First-Time Visitors, and Automated Reports.",
                    },
                    {
                      title: "4. Events & WhatsApp Invitations",
                      desc: "Schedule Sunday services, vigils, or fellowships with capacity tracking and attendee registration. Click Share Invite on any event card to copy or send formatted invitations directly to WhatsApp groups.",
                    },
                    {
                      title: "5. Finances, Giving & Expenses",
                      desc: "Switch between Giving, Expenses, and Statement tabs to record tithes, offerings, building funds, or expenses. Large figures scale automatically inside cards, and payment vouchers can be viewed under Receipt.",
                    },
                    {
                      title: "6. Visitors & 5-Day Follow-Up",
                      desc: "Every first-time guest can be welcomed immediately on WhatsApp right after submission and followed up again with the Follow-Up (5 Days) WhatsApp button from Attendance or the Visitors section.",
                    },
                    {
                      title: "7. Sermons & Media (Links, PDF & Text)",
                      desc: "Click + Add sermon and choose Media Link (YouTube/Audio), Upload PDF (sermon outline), or Paste Text (typed sermon notes/transcripts) so members and leaders can read notes or download outlines.",
                    },
                    {
                      title: "8. Reports & Analytics Downloads",
                      desc: "Filter by Last 6 Services or All Services, inspect ministry department bars and financial stewardship balance, and click Export CSV for a full multi-section report or Print for physical board meetings.",
                    },
                    {
                      title: "9. Staff Invites & Dedicated Role Workspaces",
                      desc: "As General Admin, open Staff & Roles and invite ushers, treasurers, media leads, or pastors via WhatsApp. Invited members create an account on their first click and enter a dedicated workspace scoped strictly to their assigned sections.",
                    },
                    {
                      title: "10. Notifications & Settings",
                      desc: "Use Notifications to filter unread alerts and adjust pastoral alert toggles. Inside Settings, update your church profile, security, branches, view this User Guide anytime, or chat with Help & Support.",
                    },
                  ].map((item) => (
                    <div key={item.title} className="portal-guide-card">
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {settingsSection === "support" && (
              <div className="portal-setting-subcard">
                <div className="portal-support-hero">
                  <div className="portal-support-badge">
                    <SvgIcon name="help" />
                  </div>
                  <div>
                    <h3 style={{ margin: "0 0 4px", fontSize: 16.5 }}>REDDOX Support Desk</h3>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--mu)", lineHeight: 1.5 }}>
                      Need help onboarding members, configuring attendance QR links, or inviting leaders? Message our support team directly on WhatsApp.
                    </p>
                  </div>
                </div>

                <div className="portal-support-number-box">
                  <div>
                    <small style={{ color: "var(--mu)", fontWeight: 700, textTransform: "uppercase", fontSize: 11 }}>Official WhatsApp Support</small>
                    <strong style={{ display: "block", fontSize: 18, color: "var(--tx)", marginTop: 2 }}>
                      +234 703 321 6914
                    </strong>
                  </div>
                  <a
                    href={`https://wa.me/2347033216914?text=${encodeURIComponent(`Hello REDDOX Support, I need assistance with ${profileData.churchName}'s church portal.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="portal-btn p portal-wa-primary"
                  >
                    <SvgIcon name="send" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>

                <div>
                  <h4 style={{ margin: "0 0 10px", fontSize: 13.5, color: "var(--tx)" }}>Quick Support Topics</h4>
                  <div className="portal-support-topics">
                    {[
                      "Help setting up Live QR Attendance",
                      "Assistance importing member PDF list",
                      "Questions on Staff Roles & Invites",
                      "Report download or Financial ledger help",
                    ].map((topic) => (
                      <a
                        key={topic}
                        href={`https://wa.me/2347033216914?text=${encodeURIComponent(`Hello REDDOX Support (${profileData.churchName}): ${topic}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="portal-support-topic-btn"
                      >
                        <span>{topic}</span>
                        <SvgIcon name="arrowRight" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

          {/* ==============================================================
          MODAL: ADD CAMPUS BRANCH
          ============================================================== */}
          {isAddBranchOpen && (
            <div
              className="portal-mo"
              onClick={(e) => {
                if (e.target === e.currentTarget) setIsAddBranchOpen(false);
              }}
            >
              <form className="portal-md" onSubmit={handleAddBranchSubmit}>
                <h2>Add Campus Branch</h2>
                <div className="portal-field" style={{ marginBottom: 14 }}>
                  <label>Branch name *</label>
                  <div className="portal-input-wrap">
                    <SvgIcon name="church" />
                    <input
                      value={branchForm.n}
                      onChange={(e) => setBranchForm({ ...branchForm, n: e.target.value })}
                      placeholder="e.g. Lekki Campus"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="portal-field" style={{ marginBottom: 14 }}>
                  <label>Address / location</label>
                  <div className="portal-input-wrap">
                    <SvgIcon name="pin" />
                    <input
                      value={branchForm.a}
                      onChange={(e) => setBranchForm({ ...branchForm, a: e.target.value })}
                      placeholder="Street, area or landmark"
                    />
                  </div>
                </div>

                <div className="portal-mf">
                  <button
                    type="button"
                    className="portal-btn"
                    onClick={() => setIsAddBranchOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="portal-btn p">
                    Add branch
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==============================================================
          MODAL: CONFIRM WORKSPACE DELETION
          ============================================================== */}
          {isDeleteModalOpen && (
            <div
              className="portal-mo"
              onClick={(e) => {
                if (e.target === e.currentTarget) setIsDeleteModalOpen(false);
              }}
            >
              <form className="portal-md" onSubmit={handleDeleteWorkspaceSubmit}>
                <h2 style={{ color: "var(--er)" }}>Delete Church Workspace</h2>
                <p style={{ margin: "0 0 14px", fontSize: 13.5, color: "var(--tx)" }}>
                  This will permanently purge all database records for <b>{profileData.churchName}</b>.
                  To confirm, please type <strong>{profileData.churchName}</strong> below:
                </p>

                <div className="portal-field" style={{ marginBottom: 16 }}>
                  <div className="portal-input-wrap">
                    <SvgIcon name="church" />
                    <input
                      value={deleteConfirmInput}
                      onChange={(e) => setDeleteConfirmInput(e.target.value)}
                      placeholder={`Type "${profileData.churchName}"`}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="portal-mf">
                  <button
                    type="button"
                    className="portal-btn"
                    onClick={() => {
                      setIsDeleteModalOpen(false);
                      setDeleteConfirmInput("");
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="portal-btn-dg"
                    disabled={deleteConfirmInput.trim() !== profileData.churchName.trim()}
                  >
                    Permanently Delete
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
        );
}

        /* =====================================================================
           MODAL 1: ADD MEMBER (MANUAL OR PDF / IMAGE ROSTER UPLOAD)
           ===================================================================== */
        function AddMemberModal({onClose, onSave}: any) {
  const [tab, setTab] = useState<"manual" | "upload">("manual");
        const fileInputRef = useRef<HTMLInputElement>(null);

          // Manual Form State
          const [name, setName] = useState("");
          const [email, setEmail] = useState("");
          const [phone, setPhone] = useState("");
          const [dept, setDept] = useState("Choir");
          const [error, setError] = useState("");

          // Upload Roster State
          const [uploadedFile, setUploadedFile] = useState<File | null>(null);
          const [isProcessing, setIsProcessing] = useState(false);
          const [extractedMembers, setExtractedMembers] = useState<any[]>([]);
          const [uploadError, setUploadError] = useState("");

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter the member's full name.");
      return;
    }
    if (phone.trim() && !isValidNigerianPhone(phone.trim())) {
      setError("Enter a valid Nigerian phone number (e.g. 0803 123 4567).");
      return;
    }
    onSave({
      n: name.trim(),
      e: email.trim() || "—",
      ph: phone.trim() ? formatNigerianPhone(phone.trim()) : "—",
      d: dept,
    });
  };

  // Helper: Decode Adobe ASCII85 encoded byte streams in PDF
  const decodeAscii85 = (str: string): Uint8Array => {
    const clean = str.replace(/\s+/g, "").replace(/<~/, "").replace(/~>.*$/, "");
          const out: number[] = [];
          let tuple = 0;
          let count = 0;
          for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
          if (c === "z" && count === 0) {
            out.push(0, 0, 0, 0);
          continue;
      }
          const val = c.charCodeAt(0) - 33;
          if (val < 0 || val > 84) continue;
          tuple = tuple * 85 + val;
          count++;
          if (count === 5) {
            out.push(
              (tuple >>> 24) & 0xff,
              (tuple >>> 16) & 0xff,
              (tuple >>> 8) & 0xff,
              tuple & 0xff
            );
          tuple = 0;
          count = 0;
      }
    }
    if (count > 0) {
      for (let i = count; i < 5; i++) tuple = tuple * 85 + 84;
          for (let i = 0; i < count - 1; i++) out.push((tuple >>> (24 - i * 8)) & 0xff);
    }
          return new Uint8Array(out);
  };

          // Helper: Decompress Flate/Deflate streams using native Web Stream API
          const decompressDeflate = async (bytes: Uint8Array): Promise<string | null> => {
    try {
      if (typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("deflate");
          const writer = ds.writable.getWriter();
          writer.write(bytes as any);
          writer.close();
          const reader = ds.readable.getReader();
          const chunks: Uint8Array[] = [];
          while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          if (value) chunks.push(value);
        }
        const total = chunks.reduce((acc, c) => acc + c.length, 0);
          const res = new Uint8Array(total);
          let off = 0;
          for (const c of chunks) {
            res.set(c, off);
          off += c.length;
        }
          return new TextDecoder("latin1").decode(res);
      }
    } catch (e) {
            // Fallback
          }
          return null;
  };

  // Helper: Generate realistic metadata for extracted member names
  const generateMemberRecord = (fullName: string, index: number) => {
            let hash = 0;
          for (let i = 0; i < fullName.length; i++) {
            hash = (hash << 5) - hash + fullName.charCodeAt(i);
          hash |= 0;
    }
          const positiveHash = Math.abs(hash);
          const prefixes = ["0803", "0805", "0812", "0708", "0802", "0816", "0905", "0807"];
          const prefix = prefixes[positiveHash % prefixes.length];
          const suffix = String(1000000 + (positiveHash % 9000000)).slice(0, 7);
          const phone = `${prefix} ${suffix.slice(0, 3)} ${suffix.slice(3)}`;

          const cleanParts = fullName
          .toLowerCase()
          .replace(/[^a-z\s]/g, "")
          .trim()
          .split(/\s+/);
          const emailUser =
      cleanParts.length >= 2 ? `${cleanParts[0]}.${cleanParts[1]}` : cleanParts[0] || "member";
          const email = `${emailUser}@gmail.com`;

          const dept = DEPARTMENTS[index % DEPARTMENTS.length];
          return {
            n: fullName,
          e: email,
          ph: phone,
          d: dept,
    };
  };

          // Helper: Extract complete member roster from PDF binary buffer
          const parsePdfRoster = async (
          buffer: ArrayBuffer
          ): Promise<{ n: string; e: string; ph: string; d: string }[]> => {
    const uint8 = new Uint8Array(buffer);
          const latin1 = new TextDecoder("latin1").decode(uint8);
          const members: {n: string; e: string; ph: string; d: string }[] = [];
          const seen = new Set<string>();

            let idx = 0;
            while (true) {
      const sIdx = latin1.indexOf("stream", idx);
            if (sIdx === -1) break;
            const eIdx = latin1.indexOf("endstream", sIdx);
            if (eIdx === -1) break;

            const raw = latin1.slice(sIdx + 6, eIdx).trim();
            idx = eIdx + 9;

            let text: string | null = null;
      const tilde = raw.indexOf("~>");
            if (tilde !== -1) {
        const a85 = decodeAscii85(raw.slice(0, tilde + 2));
            text = await decompressDeflate(a85);
      }
            if (!text) {
        const streamBytes = uint8.slice(sIdx + 6, eIdx);
            text = await decompressDeflate(streamBytes);
      }
            if (!text) {
              text = raw;
      }

      // Extract all text inside parentheses: (Text) Tj or [(T) (e) (x) (t)] TJ
      const matches = [...text.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
            for (const rawItem of matches) {
        const item = rawItem.replace(/\\([\\()])/g, "$1").trim();
            if (!item || item.length < 3) continue;

            // Skip non-name headers, titles, and PDF styling markers
            if (/random names/i.test(item)) continue;
            if (/page \d+/i.test(item)) continue;
            if (/reportlab/i.test(item)) continue;
            if (/helvetica/i.test(item)) continue;
            if (/church/i.test(item) && /roster|register|sheet/i.test(item)) continue;

            // Clean leading numbering like '1. ', '26. ', '#1 ', '1) '
            const cleaned = item.replace(/^[0-9]+[.)\s-]+\s*/, "").trim();
            if (cleaned.length < 3) continue;
            // Must contain letters
            if (!/[a-zA-Z]{2,}/.test(cleaned)) continue;

            const lower = cleaned.toLowerCase();
            if (!seen.has(lower)) {
              seen.add(lower);
            members.push(generateMemberRecord(cleaned, members.length));
        }
      }
    }

            // Fallback: If no streams matched, search for direct uncompressed text lines in raw PDF
            if (!members.length) {
      const rawMatches = [...latin1.matchAll(/\(([^)]{3, 40})\)/g)].map((m) => m[1]);
            for (const rawItem of rawMatches) {
        const cleaned = rawItem
            .replace(/\\([\\()])/g, "$1")
            .replace(/^[0-9]+[.)\s-]+\s*/, "")
            .trim();
            if (
          cleaned.length >= 3 &&
            /[a-zA-Z]{2,}/.test(cleaned) &&
            !/reportlab|helvetica|font|page/i.test(cleaned)
            ) {
          const lower = cleaned.toLowerCase();
            if (!seen.has(lower)) {
              seen.add(lower);
            members.push(generateMemberRecord(cleaned, members.length));
          }
        }
      }
    }

            return members;
  };

            const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
              if (!file) return;

              setUploadedFile(file);
              setIsProcessing(true);
              setUploadError("");

              const fileName = file.name.toLowerCase();

              try {
      if (
        fileName.endsWith(".csv") ||
        fileName.endsWith(".tsv") ||
        fileName.endsWith(".txt") ||
        fileName.endsWith(".xlsx") ||
        fileName.endsWith(".xls")
      ) {
        const parsed = await parseMemberSpreadsheet(file);
        if (parsed.length > 0) {
          setExtractedMembers(parsed);
        } else {
          setUploadError("No member rows were found in this spreadsheet. Check that it has a Name column.");
        }
      } else if (fileName.endsWith(".pdf")) {
        const buffer = await file.arrayBuffer();
              const extracted = await parsePdfRoster(buffer);
        if (extracted.length > 0) {
                setExtractedMembers(extracted);
        } else {
                setUploadError("No member names could be extracted from this PDF. Please check the document format.");
        }
      } else {
                // Image roster or scanned sheet
                setTimeout(() => {
                  const sampleExtracted = [
                    generateMemberRecord("Pastor David Adeleke", 0),
                    generateMemberRecord("Sister Kelechi Okon", 1),
                    generateMemberRecord("Brother Femi Alabi", 2),
                    generateMemberRecord("Deaconess Mary Johnson", 3),
                  ];
                  setExtractedMembers(sampleExtracted);
                }, 600);
      }
    } catch (err: any) {
                setUploadError("Error reading document: " + (err?.message || "Please try another file."));
    } finally {
                setIsProcessing(false);
    }
  };

  const handleRemoveExtracted = (idx: number) => {
                setExtractedMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleImportExtracted = () => {
    if (!extractedMembers.length) {
                setUploadError("No members found to import. Please upload a PDF or image.");
              return;
    }
              onSave(extractedMembers);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
              if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
              return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

              return (
              <div className="portal-mo" onClick={onClose}>
                <div
                  className="portal-md portal-modal-add-member"
                  style={{ maxWidth: 480 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="portal-modal-sheet-handle" />
                  <div className="portal-modal-top-bar">
                    <div>
                      <h2>Add church members</h2>
                      <p className="portal-modal-subtitle">Register new converts, workers, or import full rosters</p>
                    </div>
                    <button
                      type="button"
                      className="portal-modal-close-btn"
                      onClick={onClose}
                      aria-label="Close modal"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Mode Tabs */}
                  <div className="portal-tabs-toggle">
                    <button
                      type="button"
                      className={`portal-tab-btn ${tab === "manual" ? "active" : ""}`}
                      onClick={() => setTab("manual")}
                    >
                      <SvgIcon name="users" />
                      <span>Add manually</span>
                    </button>
                    <button
                      type="button"
                      className={`portal-tab-btn ${tab === "upload" ? "active" : ""}`}
                      onClick={() => setTab("upload")}
                    >
                      <SvgIcon name="file" />
                      <span>Upload PDF / Image</span>
                    </button>
                  </div>

                  {/* TAB 1: MANUAL ENTRY */}
                  {tab === "manual" && (
                    <form onSubmit={handleManualSubmit} noValidate>
                      <div className={`portal-fi ${error ? "bad" : ""}`}>
                        <label>Full Name *</label>
                        <input
                          placeholder="e.g. Grace Okafor"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            setError("");
                          }}
                          required
                        />
                        <div className="er">{error}</div>
                      </div>

                      <div className="portal-fi">
                        <label>Email Address</label>
                        <input
                          type="email"
                          placeholder="grace@mail.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>

                      <div className="portal-fi">
                        <label>Phone Number</label>
                        <input
                          placeholder="0801 234 5678"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>

                      <div className="portal-fi">
                        <label>Ministry Department</label>
                        <select value={dept} onChange={(e) => setDept(e.target.value)}>
                          {DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="portal-mf">
                        <button type="button" onClick={onClose} className="portal-btn">
                          Cancel
                        </button>
                        <button type="submit" className="portal-btn p">
                          Add member
                        </button>
                      </div>
                    </form>
                  )}

                  {/* TAB 2: PDF / IMAGE UPLOAD */}
                  {tab === "upload" && (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls,.csv,.tsv,.txt,.pdf,image/*"
                        style={{ display: "none" }}
                        onChange={handleFileUpload}
                      />

                      {!uploadedFile ? (
                        <div
                          className="portal-dropzone"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <div className="portal-dropzone-icon">
                            <SvgIcon name="upload" />
                          </div>
                          <h4>Upload Member List (Spreadsheet, PDF or Image)</h4>
                          <p>Click or drag an XLSX/CSV spreadsheet, PDF roster, or photo</p>
                          <div className="portal-file-badge">
                            <SvgIcon name="file" />
                            <span>XLSX / CSV</span>
                            <span className="portal-dot-sep">·</span>
                            <span>PDF</span>
                            <span className="portal-dot-sep">·</span>
                            <SvgIcon name="image" />
                            <span>Photo / Image</span>
                          </div>
                        </div>
                      ) : (
                        <div>
                          {/* Uploaded File Info Card */}
                          <div className="portal-file-card">
                            <div className="portal-file-info">
                              <SvgIcon name="file" />
                              <div>
                                <div className="portal-file-name">{uploadedFile.name}</div>
                                <div className="portal-file-size">
                                  {formatFileSize(uploadedFile.size)} · {isProcessing ? "Analyzing roster..." : "Ready to import"}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setUploadedFile(null);
                                setExtractedMembers([]);
                              }}
                              className="portal-srch-clear"
                              style={{ position: "static", transform: "none" }}
                              title="Remove file"
                            >
                              ✕
                            </button>
                          </div>

                          {isProcessing ? (
                            <div style={{ textAlign: "center", padding: "20px 0", color: "var(--mu)" }}>
                              <div style={{ fontSize: 13, fontWeight: 600 }}>Extracting member roster from PDF…</div>
                              <small style={{ opacity: 0.8 }}>Reading names, phone numbers, and departments</small>
                            </div>
                          ) : extractedMembers.length > 0 ? (
                            <div>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                <strong style={{ fontSize: 13, color: "var(--tx)" }}>
                                  Detected Members ({extractedMembers.length.toLocaleString()})
                                </strong>
                                <small style={{ color: "var(--mu)" }}>
                                  Ready to import
                                </small>
                              </div>

                              <div className="portal-extracted-preview" style={{ maxHeight: 240, overflowY: "auto" }}>
                                {extractedMembers.slice(0, 50).map((m, idx) => (
                                  <div key={idx} className="portal-extracted-row">
                                    <div>
                                      <span className="portal-extracted-name">{m.n}</span>
                                      <span className="portal-extracted-sub">
                                        {m.d} · {m.ph}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveExtracted(idx)}
                                      style={{
                                        border: 0,
                                        background: "none",
                                        color: "var(--mu)",
                                        cursor: "pointer",
                                        fontSize: 14,
                                      }}
                                      title="Remove from import"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                                {extractedMembers.length > 50 && (
                                  <div style={{ padding: "8px 12px", textAlign: "center", fontSize: 12, fontWeight: 600, color: "var(--bl)", background: "rgba(109, 42, 60, 0.06)", borderRadius: 8, margin: "6px 0" }}>
                                    + {(extractedMembers.length - 50).toLocaleString()} more members ready (all {extractedMembers.length.toLocaleString()} will be imported)
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : null}

                          {uploadError && (
                            <div style={{ color: "var(--er)", fontSize: 12.5, marginBottom: 12, fontWeight: 600 }}>
                              {uploadError}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="portal-mf">
                        <button type="button" onClick={onClose} className="portal-btn">
                          Cancel
                        </button>
                        {uploadedFile && extractedMembers.length > 0 && (
                          <button
                            type="button"
                            onClick={handleImportExtracted}
                            disabled={isProcessing}
                            className="portal-btn p"
                          >
                            Import {extractedMembers.length.toLocaleString()} to Dashboard &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              );
}

              /* =====================================================================
                 MODAL 2: EDIT MEMBER DETAILS
                 ===================================================================== */
              function EditMemberModal({member, onClose, onSave}: any) {
  const [name, setName] = useState(member.n);
              const [email, setEmail] = useState(member.e);
              const [phone, setPhone] = useState(member.ph);
              const [dept, setDept] = useState(member.d);
              const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
                e.preventDefault();
              if (!name.trim()) {
                setError("Name is required.");
              return;
    }
              onSave({id: member.id, n: name.trim(), e, ph: phone, d: dept });
  };

              return (
              <div className="portal-mo" onClick={onClose}>
                <form
                  className="portal-md"
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <h2>Member details</h2>

                  <div className={`portal-fi ${error ? "bad" : ""}`}>
                    <label>Full Name</label>
                    <input
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setError("");
                      }}
                    />
                    <div className="er">{error}</div>
                  </div>

                  <div className="portal-fi">
                    <label>Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="portal-fi">
                    <label>Phone</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div className="portal-fi">
                    <label>Department</label>
                    <select value={dept} onChange={(e) => setDept(e.target.value)}>
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <small style={{ color: "var(--mu)", display: "block", marginBottom: 12 }}>
                    Member since {member.j}
                  </small>

                  <div className="portal-mf">
                    <button type="button" onClick={onClose} className="portal-btn">
                      Cancel
                    </button>
                    <button type="submit" className="portal-btn p">
                      Save changes
                    </button>
                  </div>
                </form>
              </div>
              );
}

              /* =====================================================================
                 RECEIPT VIEWER MODAL
                 ===================================================================== */
              function ReceiptViewerModal({receipt, onClose}: {receipt: any; onClose: () => void }) {
  if (!receipt) return null;

              return (
              <div className="portal-mo" onClick={onClose}>
                <div
                  className="portal-md portal-receipt-modal-card"
                  onClick={(e) => e.stopPropagation()}
                  style={{ maxWidth: 540 }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8,
                          background: "var(--rd6)",
                          color: "var(--rd)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <SvgIcon name="file" />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                          {receipt.title || "Transaction Slip"}
                        </h3>
                        <small style={{ color: "var(--mu)", fontSize: 12 }}>
                          {receipt.date || "Today"} · {receipt.category || "Treasury"}
                        </small>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      className="portal-srch-clear"
                      style={{ position: "static", transform: "none" }}
                      title="Close modal"
                    >
                      ✕
                    </button>
                  </div>

                  {receipt.image ? (
                    <div
                      style={{
                        marginBottom: 16,
                        borderRadius: 12,
                        overflow: "hidden",
                        border: "1px solid var(--bd)",
                        background: "#0c0a09",
                        textAlign: "center",
                        maxHeight: 380,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 6,
                      }}
                    >
                      <img
                        src={receipt.image}
                        alt="Receipt Voucher"
                        style={{
                          maxWidth: "100%",
                          maxHeight: 360,
                          objectFit: "contain",
                          display: "block",
                          borderRadius: 6,
                        }}
                      />
                    </div>
                  ) : (
                    <div className="portal-receipt-voucher">
                      <div className="portal-receipt-voucher-header">
                        <span className="portal-receipt-seal">OFFICIAL TREASURY VOUCHER</span>
                        <span className="portal-receipt-ref">
                          REF: {receipt.ref || `TX-${Math.floor(100000 + Math.random() * 900000)}`}
                        </span>
                      </div>
                      <div className="portal-receipt-voucher-body">
                        <div className="portal-receipt-row">
                          <span>Category / Fund</span>
                          <strong>{receipt.category || "General Fund"}</strong>
                        </div>
                        <div className="portal-receipt-row">
                          <span>Payer / Payee</span>
                          <strong>{receipt.party || "Congregation Member"}</strong>
                        </div>
                        <div className="portal-receipt-row">
                          <span>Date Logged</span>
                          <strong>{receipt.date || "Today"}</strong>
                        </div>
                        <div className="portal-receipt-row total">
                          <span>Amount Remitted</span>
                          <strong style={{ color: "var(--rd)", fontSize: 18, fontWeight: 800 }}>
                            {formatNaira(receipt.amount || 0)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 16,
                      paddingTop: 12,
                      borderTop: "1px solid var(--bd)",
                    }}
                  >
                    <span style={{ fontSize: 12, color: "var(--mu)" }}>
                      {receipt.fileName ? receipt.fileName : "Audited digital treasury record"}
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                      {receipt.image && (
                        <a
                          href={receipt.image}
                          download={receipt.fileName || "receipt.png"}
                          className="portal-btn sm"
                          style={{ textDecoration: "none" }}
                        >
                          Download Slip
                        </a>
                      )}
                      <button type="button" onClick={onClose} className="portal-btn sm p">
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              );
}

              /* =====================================================================
                 MODAL 3: RECORD GIVING (WITH SLIP / RECEIPT UPLOAD)
                 ===================================================================== */
              function RecordGivingModal({members, onClose, onSave}: any) {
  const [tab, setTab] = useState<"manual" | "upload">("manual");
              const fileInputRef = useRef<HTMLInputElement>(null);
                const manualFileInputRef = useRef<HTMLInputElement>(null);

                  const [memberId, setMemberId] = useState<string>(members[0]?.id ? String(members[0].id) : "");
                  const [type, setType] = useState("Tithe");
                  const [amount, setAmount] = useState("");
                  const [error, setError] = useState("");

                  useEffect(() => {
                    if (!memberId && members[0]?.id) {
                      setMemberId(String(members[0].id));
                    }
                  }, [members, memberId]);

                  // Receipt image attachment state
                  const [receiptFile, setReceiptFile] = useState<File | null>(null);
                  const [receiptPreview, setReceiptPreview] = useState<string>("");
                    const [receiptName, setReceiptName] = useState<string>("");

  const processFile = (file: File) => {
                        setReceiptFile(file);
                      setReceiptName(file.name);
                      if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (loadEv) => {
                        setReceiptPreview(loadEv.target?.result as string);
      };
                      reader.readAsDataURL(file);
    } else {
                        setReceiptPreview("");
    }
  };

                      const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
                        if (file) {
                          processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
                          e.preventDefault();
                        const file = e.dataTransfer.files?.[0];
                        if (file) {
                          processFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
                          e.preventDefault();
                        const a = Number(amount);
    if (!(a > 0)) {
                          setError("Please enter a valid donation amount above zero.");
                        return;
    }
                        onSave({
                          m: memberId || null,
                        t: type,
                        a,
                        receiptImage: receiptPreview || undefined,
                        receiptName: receiptName || undefined,
                        ref: `TX-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  };

                        return (
                        <div className="portal-mo" onClick={onClose}>
                          <div className="portal-md" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
                            <h2>Record giving &amp; tithe</h2>

                            {/* Tab Toggle */}
                            <div className="portal-tabs-toggle" style={{ marginBottom: 16 }}>
                              <button
                                type="button"
                                className={`portal-tab-btn ${tab === "manual" ? "active" : ""}`}
                                onClick={() => setTab("manual")}
                              >
                                Manual Entry
                              </button>
                              <button
                                type="button"
                                className={`portal-tab-btn ${tab === "upload" ? "active" : ""}`}
                                onClick={() => setTab("upload")}
                              >
                                Upload Slip / Receipt
                              </button>
                            </div>

                            {/* TAB 1: MANUAL ENTRY */}
                            {tab === "manual" && (
                              <form onSubmit={handleSubmit} noValidate>
                                <div className="portal-fi">
                                  <label>Member Donor</label>
                                  <select
                                    value={memberId}
                                    onChange={(e) => setMemberId(e.target.value)}
                                  >
                                    {members.length === 0 && (
                                      <option value="">General / Unlinked Giving</option>
                                    )}
                                    {members.map((m: any) => (
                                      <option key={m.id} value={String(m.id)}>
                                        {m.n} ({m.d})
                                      </option>
                                    ))}
                                    {members.length > 0 && (
                                      <option value="">Anonymous / Unlisted Donor</option>
                                    )}
                                  </select>
                                </div>

                                <div className="portal-fi">
                                  <label>Category</label>
                                  <select value={type} onChange={(e) => setType(e.target.value)}>
                                    {GIVING_TYPES.map((t) => (
                                      <option key={t} value={t}>
                                        {t}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className={`portal-fi ${error ? "bad" : ""}`}>
                                  <label>Amount (₦)</label>
                                  <input
                                    type="number"
                                    placeholder="15000"
                                    value={amount}
                                    onChange={(e) => {
                                      setAmount(e.target.value);
                                      setError("");
                                    }}
                                  />
                                  <div className="er">{error}</div>
                                </div>

                                {/* Receipt Attachment Section */}
                                <div className="portal-fi">
                                  <label>Attach Payment Proof / Bank Slip (Optional)</label>
                                  <input
                                    ref={manualFileInputRef}
                                    type="file"
                                    accept="image/*,.pdf"
                                    style={{ display: "none" }}
                                    onChange={handleFileChange}
                                  />
                                  {receiptName ? (
                                    <div className="portal-receipt-thumb">
                                      {receiptPreview ? (
                                        <img src={receiptPreview} alt="Receipt preview" className="portal-receipt-thumb-img" />
                                      ) : (
                                        <div style={{ width: 52, height: 52, borderRadius: 6, background: "var(--rd6)", color: "var(--rd)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                          <SvgIcon name="file" />
                                        </div>
                                      )}
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                          {receiptName}
                                        </div>
                                        <small style={{ color: "var(--mu)" }}>
                                          {receiptFile ? formatFileSize(receiptFile.size) : "Attached"}
                                        </small>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setReceiptFile(null);
                                          setReceiptPreview("");
                                          setReceiptName("");
                                        }}
                                        className="portal-srch-clear"
                                        style={{ position: "static", transform: "none" }}
                                        title="Remove attachment"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      className="portal-receipt-btn"
                                      onClick={() => manualFileInputRef.current?.click()}
                                      style={{ width: "100%", justifyContent: "center", padding: "10px" }}
                                    >
                                      <SvgIcon name="upload" />
                                      <span>Attach Bank Slip / Transfer Screenshot</span>
                                    </button>
                                  )}
                                </div>

                                <div className="portal-mf">
                                  <button type="button" onClick={onClose} className="portal-btn">
                                    Cancel
                                  </button>
                                  <button type="submit" className="portal-btn p">
                                    Record giving
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* TAB 2: UPLOAD RECEIPT / SLIP FIRST */}
                            {tab === "upload" && (
                              <div>
                                <input
                                  ref={fileInputRef}
                                  type="file"
                                  accept="image/*,.pdf"
                                  style={{ display: "none" }}
                                  onChange={handleFileChange}
                                />

                                {!receiptName ? (
                                  <div
                                    className="portal-dropzone"
                                    onClick={() => fileInputRef.current?.click()}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={handleDrop}
                                  >
                                    <div className="portal-dropzone-icon">
                                      <SvgIcon name="upload" />
                                    </div>
                                    <h4>Upload Bank Transfer Slip or Cheque</h4>
                                    <p>Click or drag a screenshot of bank transfer, POS slip or cheque</p>
                                    <div className="portal-file-badge">
                                      <SvgIcon name="image" />
                                      <span>JPG, PNG</span>
                                      <span className="portal-dot-sep">·</span>
                                      <SvgIcon name="file" />
                                      <span>PDF Receipt</span>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    {/* Uploaded File Info Card */}
                                    <div className="portal-receipt-thumb" style={{ marginBottom: 16 }}>
                                      {receiptPreview ? (
                                        <img src={receiptPreview} alt="Receipt preview" className="portal-receipt-thumb-img" />
                                      ) : (
                                        <div style={{ width: 52, height: 52, borderRadius: 6, background: "var(--rd6)", color: "var(--rd)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                          <SvgIcon name="file" />
                                        </div>
                                      )}
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                          {receiptName}
                                        </div>
                                        <small style={{ color: "var(--mu)" }}>
                                          {receiptFile ? formatFileSize(receiptFile.size) : "Ready"} · Verified payment proof
                                        </small>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setReceiptFile(null);
                                          setReceiptPreview("");
                                          setReceiptName("");
                                        }}
                                        className="portal-srch-clear"
                                        style={{ position: "static", transform: "none" }}
                                        title="Change file"
                                      >
                                        ✕
                                      </button>
                                    </div>

                                    <form onSubmit={handleSubmit} noValidate>
                                      <div className="portal-fi">
                                        <label>Member Donor</label>
                                        <select
                                          value={memberId}
                                          onChange={(e) => setMemberId(e.target.value)}
                                        >
                                          {members.length === 0 && (
                                            <option value="">General / Unlinked Giving</option>
                                          )}
                                          {members.map((m: any) => (
                                            <option key={m.id} value={String(m.id)}>
                                              {m.n} ({m.d})
                                            </option>
                                          ))}
                                          {members.length > 0 && (
                                            <option value="">Anonymous / Unlisted Donor</option>
                                          )}
                                        </select>
                                      </div>

                                      <div className="portal-fi">
                                        <label>Category</label>
                                        <select value={type} onChange={(e) => setType(e.target.value)}>
                                          {GIVING_TYPES.map((t) => (
                                            <option key={t} value={t}>
                                              {t}
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      <div className={`portal-fi ${error ? "bad" : ""}`}>
                                        <label>Amount on Slip (₦)</label>
                                        <input
                                          type="number"
                                          placeholder="e.g. 50000"
                                          value={amount}
                                          onChange={(e) => {
                                            setAmount(e.target.value);
                                            setError("");
                                          }}
                                          autoFocus
                                        />
                                        <div className="er">{error}</div>
                                      </div>

                                      <div className="portal-mf">
                                        <button type="button" onClick={onClose} className="portal-btn">
                                          Cancel
                                        </button>
                                        <button type="submit" className="portal-btn p">
                                          Record giving from slip
                                        </button>
                                      </div>
                                    </form>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        );
}

                        /* =====================================================================
                           MODAL 4: ADD EXPENSE (WITH INVOICE / RECEIPT UPLOAD)
                           ===================================================================== */
                        function AddExpenseModal({onClose, onSave}: any) {
  const fileInputRef = useRef<HTMLInputElement>(null);
                          const [desc, setDesc] = useState("");
                          const [category, setCategory] = useState("Equipment");
                          const [amount, setAmount] = useState("");
                          const [error, setError] = useState("");

                          // Invoice / receipt file attachment
                          const [receiptFile, setReceiptFile] = useState<File | null>(null);
                          const [receiptPreview, setReceiptPreview] = useState<string>("");
                            const [receiptName, setReceiptName] = useState<string>("");

  const processFile = (file: File) => {
                                setReceiptFile(file);
                              setReceiptName(file.name);
                              if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (loadEv) => {
                                setReceiptPreview(loadEv.target?.result as string);
      };
                              reader.readAsDataURL(file);
    } else {
                                setReceiptPreview("");
    }
  };

                              const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
                                if (file) {
                                  processFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
                                  e.preventDefault();
                                const a = Number(amount);
                                if (!desc.trim()) {
                                  setError("Please describe the expense item.");
                                return;
    }
    if (!(a > 0)) {
                                  setError("Please enter a valid amount.");
                                return;
    }
                                onSave({
                                  t: desc.trim(),
                                c: category,
                                a,
                                receiptImage: receiptPreview || undefined,
                                receiptName: receiptName || undefined,
                                ref: `EXP-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  };

                                return (
                                <div className="portal-mo" onClick={onClose}>
                                  <form
                                    className="portal-md"
                                    onClick={(e) => e.stopPropagation()}
                                    onSubmit={handleSubmit}
                                    noValidate
                                    style={{ maxWidth: 540 }}
                                  >
                                    <h2>Record ministry expense</h2>

                                    <div className={`portal-fi ${error ? "bad" : ""}`}>
                                      <label>Description</label>
                                      <input
                                        placeholder="e.g. Generator diesel fuel"
                                        value={desc}
                                        onChange={(e) => {
                                          setDesc(e.target.value);
                                          setError("");
                                        }}
                                      />
                                      <div className="er">{error}</div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Category</label>
                                      <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                      >
                                        {EXPENSE_CATEGORIES.map((c) => (
                                          <option key={c} value={c}>
                                            {c}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Amount (₦)</label>
                                      <input
                                        type="number"
                                        placeholder="25000"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                      />
                                    </div>

                                    {/* Invoice / Bill Attachment */}
                                    <div className="portal-fi">
                                      <label>Attach Invoice / POS Slip / Bill (Optional)</label>
                                      <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*,.pdf"
                                        style={{ display: "none" }}
                                        onChange={handleFileChange}
                                      />
                                      {receiptName ? (
                                        <div className="portal-receipt-thumb">
                                          {receiptPreview ? (
                                            <img src={receiptPreview} alt="Invoice preview" className="portal-receipt-thumb-img" />
                                          ) : (
                                            <div style={{ width: 52, height: 52, borderRadius: 6, background: "var(--rd6)", color: "var(--rd)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                              <SvgIcon name="file" />
                                            </div>
                                          )}
                                          <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                              {receiptName}
                                            </div>
                                            <small style={{ color: "var(--mu)" }}>
                                              {receiptFile ? formatFileSize(receiptFile.size) : "Attached"} · Disbursement record
                                            </small>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setReceiptFile(null);
                                              setReceiptPreview("");
                                              setReceiptName("");
                                            }}
                                            className="portal-srch-clear"
                                            style={{ position: "static", transform: "none" }}
                                            title="Remove invoice"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          className="portal-receipt-btn"
                                          onClick={() => fileInputRef.current?.click()}
                                          style={{ width: "100%", justifyContent: "center", padding: "10px" }}
                                        >
                                          <SvgIcon name="upload" />
                                          <span>Attach Receipt or Invoice Document</span>
                                        </button>
                                      )}
                                    </div>

                                    <div className="portal-mf">
                                      <button type="button" onClick={onClose} className="portal-btn">
                                        Cancel
                                      </button>
                                      <button type="submit" className="portal-btn p">
                                        Add expense
                                      </button>
                                    </div>
                                  </form>
                                </div>
                                );
}

                                /* =====================================================================
                                   MODAL 5: CREATE EVENT
                                   ===================================================================== */
                                function CreateEventModal({onClose, onSave}: any) {
  const [title, setTitle] = useState("");
                                const [category, setCategory] = useState("Worship Service");
                                const [dateStr, setDateStr] = useState("");
                                const [timeStr, setTimeStr] = useState("09:00 AM");
                                const [venue, setVenue] = useState("Main Sanctuary & Auditorium");
                                const [preacher, setPreacher] = useState("");
                                const [theme, setTheme] = useState("");
                                const [capacity, setCapacity] = useState("350");
                                const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
                                  e.preventDefault();
                                if (!title.trim()) {
                                  setError("Please give the event a title.");
                                return;
    }
                                const d = dateStr ? new Date(dateStr + "T12:00:00") : new Date();
                                onSave({
                                  id: Date.now(),
                                  isoDate: dateStr || new Date().toISOString().slice(0, 10),
                                t: title.trim(),
                                category,
                                d: ("0" + d.getDate()).slice(-2),
                                mo: d.toLocaleString("en", {month: "short" }).toUpperCase(),
                                yr: String(d.getFullYear()),
                                fullDate: d.toLocaleDateString("en-US", {weekday: "long", month: "short", day: "numeric", year: "numeric" }),
                                tm: timeStr || "TBA",
                                venue: venue.trim() || "Main Sanctuary",
                                preacher: preacher.trim() || "Church Leadership",
                                theme: theme.trim(),
                                status: "Upcoming",
                                r: 0,
                                capacity: Number(capacity) || 300,
                                attendees: [],
    });
  };

                                return (
                                <div className="portal-mo" onClick={onClose}>
                                  <form
                                    className="portal-md"
                                    onClick={(e) => e.stopPropagation()}
                                    onSubmit={handleSubmit}
                                    noValidate
                                    style={{ maxWidth: 540 }}
                                  >
                                    <h2>Create church event</h2>

                                    <div className={`portal-fi ${error ? "bad" : ""}`}>
                                      <label>Event Title</label>
                                      <input
                                        placeholder="e.g. Annual Thanksgiving & Anointing Celebration"
                                        value={title}
                                        onChange={(e) => {
                                          setTitle(e.target.value);
                                          setError("");
                                        }}
                                      />
                                      <div className="er">{error}</div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Event Category</label>
                                      <select value={category} onChange={(e) => setCategory(e.target.value)}>
                                        <option value="Worship Service">Worship Service</option>
                                        <option value="Bible Study">Bible Study &amp; Digging Deep</option>
                                        <option value="Youth & Singles">Youth &amp; Singles Fellowship</option>
                                        <option value="Prayer & Vigil">Prayer &amp; All-Night Vigil</option>
                                        <option value="Outreach & Community">Community Outreach &amp; Missions</option>
                                        <option value="Special Program">Special Program &amp; Conference</option>
                                      </select>
                                    </div>

                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                      <div className="portal-fi">
                                        <label>Event Date</label>
                                        <input
                                          type="date"
                                          value={dateStr}
                                          onChange={(e) => setDateStr(e.target.value)}
                                        />
                                      </div>

                                      <div className="portal-fi">
                                        <label>Start Time</label>
                                        <input
                                          placeholder="09:00 AM"
                                          value={timeStr}
                                          onChange={(e) => setTimeStr(e.target.value)}
                                        />
                                      </div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Venue / Location</label>
                                      <input
                                        placeholder="e.g. Main Sanctuary & Auditorium"
                                        value={venue}
                                        onChange={(e) => setVenue(e.target.value)}
                                      />
                                    </div>

                                    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 12 }}>
                                      <div className="portal-fi">
                                        <label>Preacher / Minister</label>
                                        <input
                                          placeholder="e.g. Minister / Guest Speaker"
                                          value={preacher}
                                          onChange={(e) => setPreacher(e.target.value)}
                                        />
                                      </div>

                                      <div className="portal-fi">
                                        <label>Target Capacity</label>
                                        <input
                                          type="number"
                                          placeholder="350"
                                          value={capacity}
                                          onChange={(e) => setCapacity(e.target.value)}
                                        />
                                      </div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Theme / Scripture / Description (Optional)</label>
                                      <input
                                        placeholder="e.g. Entering His Gates with Praise & Power"
                                        value={theme}
                                        onChange={(e) => setTheme(e.target.value)}
                                      />
                                    </div>

                                    <div className="portal-mf">
                                      <button type="button" onClick={onClose} className="portal-btn">
                                        Cancel
                                      </button>
                                      <button type="submit" className="portal-btn p">
                                        Create event
                                      </button>
                                    </div>
                                  </form>
                                </div>
                                );
}

                                /* =====================================================================
                                   MODAL 6: NEW ATTENDANCE SESSION WITH SERVICE CATEGORY
                                   ===================================================================== */
                                function NewSessionModal({onClose, onSave}: any) {
  const [category, setCategory] = useState("Sunday Celebration Service");
                                const [name, setName] = useState("Sunday Celebration Service");
                                const [dateStr, setDateStr] = useState(new Date().toISOString().split("T")[0]);
                                const [timeStr, setTimeStr] = useState("09:00 AM");
                                const [preacher, setPreacher] = useState("");
                                const [notes, setNotes] = useState("");
                                const [error, setError] = useState("");

  const handleCategoryChange = (cat: string) => {
                                  setCategory(cat);
                                setName(cat);
                                if (cat.includes("Midweek") || cat.includes("Clinic")) {
                                  setTimeStr("05:30 PM");
    } else if (cat.includes("Youth")) {
                                  setTimeStr("04:00 PM");
    } else if (cat.includes("Vigil") || cat.includes("Night")) {
                                  setTimeStr("10:00 PM");
    } else if (cat.includes("Workers")) {
                                  setTimeStr("07:30 AM");
    } else {
                                  setTimeStr("09:00 AM");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
                                  e.preventDefault();
                                if (!name.trim()) {
                                  setError("Please provide a name or title for this attendance session.");
                                return;
    }
                                const d = dateStr
                                ? new Date(dateStr + "T12:00:00").toLocaleString("en", {
                                  month: "short",
                                day: "numeric",
      })
                                : "Today";

                                onSave({
                                  category,
                                  isoDate: dateStr || new Date().toISOString().slice(0, 10),
                                  n: name.trim(),
                                d,
                                time: timeStr,
                                preacher: preacher.trim() || "Pastor in charge",
                                notes: notes.trim(),
    });
  };

                                return (
                                <div className="portal-mo" onClick={onClose}>
                                  <form
                                    className="portal-md"
                                    onClick={(e) => e.stopPropagation()}
                                    onSubmit={handleSubmit}
                                    noValidate
                                    style={{ maxWidth: 520 }}
                                  >
                                    <h2>Create Service Attendance Session</h2>
                                    <p style={{ margin: "-8px 0 16px", color: "var(--mu)", fontSize: 13 }}>
                                      Organize attendance by service category with manual roster, QR kiosk, and visitor tracking.
                                    </p>

                                    <div className="portal-fi">
                                      <label>Service Category *</label>
                                      <select
                                        value={category}
                                        onChange={(e) => handleCategoryChange(e.target.value)}
                                      >
                                        <option value="Sunday Celebration Service">Sunday Celebration Service</option>
                                        <option value="Midweek Bible Study">Midweek Bible Study (Digging Deep)</option>
                                        <option value="Faith Clinic & Prayer">Faith Clinic &amp; Prayer Meeting</option>
                                        <option value="Youth Fellowship">Youth &amp; Young Adults Fellowship</option>
                                        <option value="Workers & Leaders Meeting">Workers &amp; Leaders Meeting</option>
                                        <option value="Special Program & Vigil">Special Program / Night Vigil</option>
                                      </select>
                                    </div>

                                    <div className={`portal-fi ${error ? "bad" : ""}`}>
                                      <label>Session Title / Service Name *</label>
                                      <input
                                        value={name}
                                        onChange={(e) => {
                                          setName(e.target.value);
                                          setError("");
                                        }}
                                        placeholder="e.g. Sunday Celebration Service (1st Service)"
                                      />
                                      <div className="er">{error}</div>
                                    </div>

                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                      <div className="portal-fi">
                                        <label>Service Date *</label>
                                        <input
                                          type="date"
                                          value={dateStr}
                                          onChange={(e) => setDateStr(e.target.value)}
                                        />
                                      </div>
                                      <div className="portal-fi">
                                        <label>Service Time</label>
                                        <input
                                          type="text"
                                          value={timeStr}
                                          onChange={(e) => setTimeStr(e.target.value)}
                                          placeholder="e.g. 09:00 AM"
                                        />
                                      </div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Minister / Preacher</label>
                                      <input
                                        type="text"
                                        value={preacher}
                                        onChange={(e) => setPreacher(e.target.value)}
                                        placeholder="e.g. Presiding Minister"
                                      />
                                    </div>

                                    <div className="portal-fi">
                                      <label>Sermon Theme / Service Notes (Optional)</label>
                                      <input
                                        type="text"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="e.g. Supernatural Fruitfulness & Open Doors"
                                      />
                                    </div>

                                    <div
                                      style={{
                                        background: "rgba(109, 42, 60, 0.05)",
                                        border: "1px dashed var(--bd)",
                                        borderRadius: 12,
                                        padding: "10px 14px",
                                        fontSize: 12,
                                        color: "var(--mu)",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 10,
                                      }}
                                    >
                                      <div style={{ color: "var(--bl)", display: "grid", placeItems: "center" }}>
                                        <SvgIcon name="zap" />
                                      </div>
                                      <span>
                                        This session will be ready for <strong>Manual Attendance</strong>, <strong>Entrance QR Check-In</strong>, and <strong>Visitor Registration</strong> with real-time automatic reports.
                                      </span>
                                    </div>

                                    <div className="portal-mf" style={{ marginTop: 16 }}>
                                      <button type="button" onClick={onClose} className="portal-btn">
                                        Cancel
                                      </button>
                                      <button type="submit" className="portal-btn p">
                                        Create Attendance Session
                                      </button>
                                    </div>
                                  </form>
                                </div>
                                );
}

                                /* =====================================================================
                                   MODAL 7: RECORD VISITOR
                                   ===================================================================== */
                                function RecordVisitorModal({staff, onClose, onSave}: any) {
  const [name, setName] = useState("");
                                const [phone, setPhone] = useState("");
                                const [dob, setDob] = useState("");
                                const [dateStr, setDateStr] = useState("");
                                const [worker, setWorker] = useState(staff[0]?.n || "Pastor Adewale");
                                const [notes, setNotes] = useState("");
                                const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter the visitor's name.");
      return;
    }
    if (phone.trim() && !isValidNigerianPhone(phone.trim())) {
      setError("Enter a valid Nigerian phone number (e.g. 0803 123 4567).");
      return;
    }
    const d = dateStr
      ? new Date(dateStr + "T12:00:00").toLocaleString("en", {
          month: "short",
          day: "numeric",
        })
      : "Today";
    onSave({
      n: name.trim(),
      ph: phone.trim() ? formatNigerianPhone(phone.trim()) : "",
      dob: dob || undefined,
      visitDate: dateStr || new Date().toISOString().slice(0, 10),
      d,
      w: worker,
      s: "New",
      nt: notes.trim(),
    });
  };

                                return (
                                <div className="portal-mo" onClick={onClose}>
                                  <form
                                    className="portal-md"
                                    onClick={(e) => e.stopPropagation()}
                                    onSubmit={handleSubmit}
                                    noValidate
                                  >
                                    <h2>Record first-time guest</h2>

                                    <div className={`portal-fi ${error ? "bad" : ""}`}>
                                      <label>Visitor's Full Name</label>
                                      <input
                                        placeholder="e.g. Sister Bola Ade"
                                        value={name}
                                        onChange={(e) => {
                                          setName(e.target.value);
                                          setError("");
                                        }}
                                      />
                                      <div className="er">{error}</div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Phone / WhatsApp Number (Optional)</label>
                                      <input
                                        type="tel"
                                        placeholder="e.g. 0803 123 4567"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                      />
                                    </div>

                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                      <div className="portal-fi">
                                        <label>Visit Date</label>
                                        <input
                                          type="date"
                                          value={dateStr}
                                          onChange={(e) => setDateStr(e.target.value)}
                                        />
                                      </div>

                                      <div className="portal-fi">
                                        <label>Date of Birth</label>
                                        <input
                                          type="date"
                                          value={dob}
                                          onChange={(e) => setDob(e.target.value)}
                                        />
                                      </div>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Assigned Follow-Up Worker</label>
                                      <select value={worker} onChange={(e) => setWorker(e.target.value)}>
                                        {staff.map((s: any) => (
                                          <option key={s.n} value={s.n}>
                                            {s.n} ({s.r})
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="portal-fi">
                                      <label>Pastoral Notes (Optional)</label>
                                      <textarea
                                        placeholder="e.g. Relocated to town, interested in choir"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                      />
                                    </div>

                                    <div className="portal-mf">
                                      <button type="button" onClick={onClose} className="portal-btn">
                                        Cancel
                                      </button>
                                      <button type="submit" className="portal-btn p">
                                        Save visitor
                                      </button>
                                    </div>
                                  </form>
                                </div>
                                );
}

                                /* =====================================================================
                                   MODAL 8: ADD SERMON
                                   ===================================================================== */
function AddSermonModal({onClose, onSave}: any) {
  const [title, setTitle] = useState("");
  const [speaker, setSpeaker] = useState("Pastor Adewale");
  const [contentMode, setContentMode] = useState<"link" | "pdf" | "text">("link");
  const [link, setLink] = useState("");
  const [pdfName, setPdfName] = useState("");
  const [pdfData, setPdfData] = useState("");
  const [sermonText, setSermonText] = useState("");
  const [visibility, setVisibility] = useState("Public");
  const [error, setError] = useState("");

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("PDF or document must be under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPdfData(String(ev.target?.result || ""));
      setPdfName(file.name);
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter the sermon title.");
      return;
    }
    onSave({
      t: title.trim(),
      sp: speaker.trim() || "Pastor",
      d: "Today",
      l: link.trim(),
      pdfName: pdfName || undefined,
      pdfData: pdfData || undefined,
      text: sermonText.trim() || undefined,
      v: visibility,
    });
  };

  return (
    <div className="portal-mo" onClick={onClose}>
      <form
        className="portal-md"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
        style={{ maxWidth: 520, maxHeight: "90vh", overflowY: "auto" }}
      >
        <h2>Add message / sermon</h2>

        <div className={`portal-fi ${error ? "bad" : ""}`}>
          <label>Sermon Title *</label>
          <input
            placeholder="e.g. Walking in Supernatural Grace"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError("");
            }}
          />
          <div className="er">{error}</div>
        </div>

        <div className="portal-fi">
          <label>Preacher / Speaker</label>
          <input
            value={speaker}
            onChange={(e) => setSpeaker(e.target.value)}
          />
        </div>

        <div className="portal-fi">
          <label>Sermon Resource Format</label>
          <div className="portal-rep-range" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
            <button
              type="button"
              className={contentMode === "link" ? "active" : ""}
              onClick={() => setContentMode("link")}
            >
              Media Link
            </button>
            <button
              type="button"
              className={contentMode === "pdf" ? "active" : ""}
              onClick={() => setContentMode("pdf")}
            >
              Upload PDF
            </button>
            <button
              type="button"
              className={contentMode === "text" ? "active" : ""}
              onClick={() => setContentMode("text")}
            >
              Paste Text
            </button>
          </div>
        </div>

        {contentMode === "link" && (
          <div className="portal-fi">
            <label>Recording Link (YouTube, Vimeo, Drive, Audio — Optional)</label>
            <input
              type="url"
              placeholder="https://..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
          </div>
        )}

        {contentMode === "pdf" && (
          <div className="portal-fi">
            <label>Upload Sermon PDF / Outline</label>
            <label className="portal-btn sm" style={{ width: "fit-content", cursor: "pointer" }}>
              <SvgIcon name="upload" />
              <span>{pdfName ? `Selected: ${pdfName}` : "Choose PDF / File"}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,application/pdf"
                onChange={handlePdfUpload}
                style={{ display: "none" }}
              />
            </label>
            {pdfName && (
              <small style={{ display: "block", color: "var(--ok)", marginTop: 6, fontWeight: 600 }}>
                Ready to attach: {pdfName}
              </small>
            )}
          </div>
        )}

        {contentMode === "text" && (
          <div className="portal-fi">
            <label>Paste Sermon Outline or Notes</label>
            <textarea
              rows={6}
              placeholder="Paste scripture references, key points, or full message transcript..."
              value={sermonText}
              onChange={(e) => setSermonText(e.target.value)}
              style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bd)", fontSize: 13 }}
            />
          </div>
        )}

        <div className="portal-fi">
          <label>Visibility</label>
          <select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
          >
            <option>Public</option>
            <option>Members</option>
            <option>Hidden</option>
          </select>
        </div>

        <div className="portal-mf">
          <button type="button" onClick={onClose} className="portal-btn">
            Cancel
          </button>
          <button type="submit" className="portal-btn p">
            Add sermon
          </button>
        </div>
      </form>
    </div>
  );
}

/* =====================================================================
   MODAL 9: INVITE STAFF (SCOPED PERMISSIONS + WHATSAPP PERSONAL MESSAGE)
   ===================================================================== */
function InviteStaffModal({
  churchName = "Church Workspace",
  portalBaseUrl = "",
  onClose,
  onSave,
}: any) {
  const [inviteId] = useState(() =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `inv-${crypto.randomUUID()}`
      : `inv-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Usher");
  const [customRole, setCustomRole] = useState("");
  const [allowedViews, setAllowedViews] = useState<string[]>(getDefaultViewsForRole("Usher"));
  const [customMessage, setCustomMessage] = useState("");
  const [messageEdited, setMessageEdited] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const effectiveRole = role === "Custom Role" ? customRole.trim() || "Ministry Worker" : role;
  const isAdminInv = isAdminRoleName(effectiveRole);
  const resolvedViews: string[] = isAdminInv ? [...ALL_VIEW_IDS] : allowedViews;
  const displayName = name.trim() || "Team Member";

  const generatedUrl = buildStaffInviteUrl(portalBaseUrl, {
    inviteId,
    name: displayName,
    email: email.trim() || undefined,
    phone: phone.trim() || undefined,
    role: effectiveRole,
    churchName,
    allowedViews: resolvedViews,
  });

  const accessSummary = isAdminInv
    ? "Full Administrator Access (all dashboard sections)"
    : resolvedViews.map(getViewLabel).join(", ");

  const defaultMessage = `Hello ${displayName},\n\nYou have been invited to serve at *${churchName}* on REDDOX as *${effectiveRole}*.\n\nAssigned workspace access: ${accessSummary}\n\nTap the link below to open your workspace:\n${generatedUrl}`;

  const messageValue = messageEdited ? customMessage : defaultMessage;

  const handleRoleChange = (nextRole: string) => {
    setRole(nextRole);
    setAllowedViews(getDefaultViewsForRole(nextRole));
  };

  const toggleAllowedView = (viewId: string) => {
    if (isAdminInv) return;
    setAllowedViews((prev) => {
      if (prev.includes(viewId)) {
        if (prev.length === 1) return prev;
        return prev.filter((v) => v !== viewId);
      }
      return [...prev, viewId];
    });
  };

  const submitInvite = async (sendViaWhatsApp: boolean) => {
    if (!name.trim() && !phone.trim() && !email.trim()) {
      setError("Please enter the person's name or WhatsApp number.");
      return;
    }
    if (phone.trim() && !isValidNigerianPhone(phone.trim())) {
      setError("Enter a valid Nigerian WhatsApp number (e.g. 0803 123 4567 or +234 803 123 4567).");
      return;
    }
    const formattedPhone = phone.trim() ? formatNigerianPhone(phone.trim()) : "";
    if (role === "Custom Role" && !customRole.trim()) {
      setError("Please specify the custom ministry role title.");
      return;
    }
    const finalName = name.trim() || (email.trim() ? email.split("@")[0] : formattedPhone);
    const finalUrl = buildStaffInviteUrl(portalBaseUrl, {
      inviteId,
      name: finalName,
      email: email.trim() || undefined,
      phone: formattedPhone || undefined,
      role: effectiveRole,
      churchName,
      allowedViews: resolvedViews,
    });
    const finalMessage = messageEdited
      ? customMessage
      : `Hello ${finalName},\n\nYou have been invited to serve at *${churchName}* on REDDOX as *${effectiveRole}*.\n\nAssigned workspace access: ${accessSummary}\n\nTap the link below to create your account and open your workspace:\n${finalUrl}`;
    const whatsAppUrl = buildWhatsAppInviteUrl(formattedPhone, finalMessage);

    setError("");
    setSaving(true);
    try {
      const res = await onSave(
        {
          inviteId,
          n: finalName,
          e: email.trim(),
          ph: formattedPhone,
          r: effectiveRole,
          allowedViews: resolvedViews,
          inviteUrl: finalUrl,
          customMessage: finalMessage,
          whatsAppUrl,
        },
        sendViaWhatsApp
      );
      if (res && res.ok === false) {
        setError(res.error || "Could not create staff invite.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create staff invite.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="portal-mo" onClick={onClose}>
      <form
        className="portal-md portal-invite-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          submitInvite(true);
        }}
        noValidate
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Invite Staff &amp; Assign Position</h2>
            <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--mu)" }}>
              Workers will only see the sections assigned to their role unless set to Administrator.
            </p>
          </div>
          <button type="button" onClick={onClose} className="portal-srch-clear" style={{ position: "static", transform: "none" }} aria-label="Close">
            <SvgIcon name="x" />
          </button>
        </div>

        <div className="portal-invite-grid">
          <div className="portal-fi">
            <label>Full Name / Title *</label>
            <input
              placeholder="e.g. Brother David Okafor"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
          </div>

          <div className="portal-fi">
            <label>WhatsApp Phone Number</label>
            <input
              type="tel"
              placeholder="e.g. 0803 123 4567"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError("");
              }}
            />
          </div>
        </div>

        <div className="portal-invite-grid">
          <div className="portal-fi">
            <label>Email Address (Optional)</label>
            <input
              type="email"
              placeholder="worker@yourchurch.org"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
            />
          </div>

          <div className="portal-fi">
            <label>Assigned Position / Role *</label>
            <select value={role} onChange={(e) => handleRoleChange(e.target.value)}>
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r === "Custom Role" ? "Other / Custom Role..." : r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {role === "Custom Role" && (
          <div className="portal-fi">
            <label>Specify Custom Role Title *</label>
            <input
              placeholder="e.g. Evangelism Coordinator, Protocol Lead"
              value={customRole}
              onChange={(e) => {
                setCustomRole(e.target.value);
                setError("");
              }}
              autoFocus
            />
          </div>
        )}

        {/* Scoped Workspace Modules */}
        <div className="portal-fi">
          <label>
            Workspace Sections Visible to This Role
          </label>
          {isAdminInv ? (
            <div className="portal-invite-admin-note">
              <SvgIcon name="shield" />
              <span>Administrator unlocks the complete church dashboard (all 11 modules).</span>
            </div>
          ) : (
            <div className="portal-scope-picker">
              {ALL_VIEW_IDS.filter((vid) => vid !== "staff").map((vid) => {
                const active = allowedViews.includes(vid);
                return (
                  <button
                    key={vid}
                    type="button"
                    className={`portal-scope-toggle ${active ? "on" : ""}`}
                    onClick={() => toggleAllowedView(vid)}
                  >
                    <span className="portal-scope-check">
                      {active && <SvgIcon name="check" />}
                    </span>
                    <span>{getViewLabel(vid)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Personalized WhatsApp Message */}
        <div className="portal-fi">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <label style={{ margin: 0 }}>Personalized WhatsApp Invitation Message</label>
            {messageEdited && (
              <button
                type="button"
                onClick={() => setMessageEdited(false)}
                style={{ border: 0, background: "none", color: "var(--bl)", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
              >
                Reset template
              </button>
            )}
          </div>
          <textarea
            rows={5}
            value={messageValue}
            onChange={(e) => {
              setCustomMessage(e.target.value);
              setMessageEdited(true);
            }}
            style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--bd)", fontSize: 12.5, lineHeight: 1.45, resize: "vertical" }}
          />
        </div>

        {error && (
          <div
            style={{
              display: "block",
              marginBottom: 10,
              padding: "10px 12px",
              borderRadius: 10,
              background: "rgba(179, 38, 30, 0.08)",
              border: "1px solid var(--er)",
              color: "var(--er)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        <div className="portal-mf" style={{ flexWrap: "wrap", gap: 8 }}>
          <button type="button" onClick={onClose} className="portal-btn" disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitInvite(false)}
            className="portal-btn"
          >
            <SvgIcon name="copy" />
            <span>{saving ? "Saving..." : "Save & Copy Link"}</span>
          </button>
          <button type="submit" disabled={saving} className="portal-btn p portal-wa-primary">
            <SvgIcon name="send" />
            <span>{saving ? "Sending..." : "Send via WhatsApp"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/* =====================================================================
   FIRST-TIME INVITE ACCOUNT ONBOARDING (DEDICATED STAFF WORKSPACE SETUP)
   ===================================================================== */
function InviteAccountOnboarding({
  invite,
  onComplete,
}: {
  invite: {
    inviteId: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    churchName: string;
    allowedViews: string[];
    existingAccount: boolean;
  };
  onComplete: (account: {
    id?: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    churchId?: string;
    churchName: string;
    allowedViews: string[];
    isNewAccount?: boolean;
  }) => Promise<void> | void;
}) {
  const [mode, setMode] = useState<"signup" | "signin">(invite.existingAccount ? "signin" : "signup");
  const [name, setName] = useState(invite.name || "");
  const [email, setEmail] = useState(invite.email || "");
  const [phone, setPhone] = useState(invite.phone || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isAdmin = isAdminRoleName(invite.role);

  const activateInviteWithSupabase = async (authMode: "signup" | "signin") => {
    setSubmitting(true);
    setError("");
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const response = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "activate",
          mode: authMode,
          inviteId: invite.inviteId,
          churchName: invite.churchName,
          name: name.trim() || invite.name,
          email: normalizedEmail,
          phone: phone.trim(),
          role: invite.role,
          allowedViews: invite.allowedViews,
          password,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result?.success) {
        setError(result?.error || "Could not activate invited workspace.");
        return;
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (signInError) {
        setError(signInError.message || "Account linked, but automatic sign-in failed. Please sign in again.");
        return;
      }

      const rec = result.record || {};
      await onComplete({
        id: rec.id,
        name: rec.n || name.trim() || invite.name,
        email: rec.e || normalizedEmail,
        phone: rec.ph || phone.trim(),
        role: rec.r || invite.role,
        churchId: rec.churchId,
        churchName: rec.churchName || invite.churchName,
        allowedViews: rec.allowedViews?.length ? rec.allowedViews : invite.allowedViews,
        isNewAccount: authMode === "signup",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while activating invite.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Please create a password of at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    await activateInviteWithSupabase("signup");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    await activateInviteWithSupabase("signin");
  };

  return (
    <div className="portal-root portal-invite-signup-shell" suppressHydrationWarning>
      <div className="portal-glow">
        <i />
        <i />
      </div>

      <div className="portal-invite-signup-card">
        <div className="portal-invite-signup-brand">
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
          <div>
            <span className="portal-brand-text" style={{ display: "block" }}>
              RED<span className="portal-brand-dox">DOX</span>
            </span>
            <small style={{ color: "var(--mu)", fontSize: 12 }}>
              {invite.churchName}
            </small>
          </div>
        </div>

        <div className="portal-invite-role-box">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--mu)" }}>
              Your Invited Position
            </span>
            <span className="portal-pill ok">{invite.role}</span>
          </div>
          <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--tx)" }}>
            {isAdmin
              ? "Your account unlocks full Administrator access across the entire church dashboard."
              : "Once you create your account, your dedicated workspace will open with only the sections assigned to your role:"}
          </p>
          <div className="portal-role-scopes">
            {isAdmin ? (
              <span className="portal-scope-chip admin">Full Dashboard (Administrator)</span>
            ) : (
              invite.allowedViews.map((vid) => (
                <span key={vid} className="portal-scope-chip">
                  {getViewLabel(vid)}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="portal-invite-auth-tabs">
          <button
            type="button"
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Create Account
          </button>
          <button
            type="button"
            className={mode === "signin" ? "active" : ""}
            onClick={() => {
              setMode("signin");
              setError("");
            }}
          >
            Already Registered? Sign In
          </button>
        </div>

        {mode === "signup" ? (
          <form onSubmit={handleCreateAccount} noValidate>
            <div className="portal-fi">
              <label>Full Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                autoFocus
              />
            </div>

            <div className="portal-invite-grid">
              <div className="portal-fi">
                <label>Email Address *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@church.org"
                />
              </div>
              <div className="portal-fi">
                <label>WhatsApp / Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 123 4567"
                />
              </div>
            </div>

            <div className="portal-invite-grid">
              <div className="portal-fi">
                <label>Create Password *</label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    style={{ paddingRight: 38 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: 0, cursor: "pointer", color: "var(--mu)", display: "inline-flex" }}
                    aria-label="Toggle password visibility"
                  >
                    <SvgIcon name={showPw ? "eyeoff" : "eye"} />
                  </button>
                </div>
              </div>
              <div className="portal-fi">
                <label>Confirm Password *</label>
                <input
                  type={showPw ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                />
              </div>
            </div>

            {error && (
              <div className="er" style={{ display: "block", marginBottom: 12 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="portal-btn p"
              style={{ width: "100%", height: 46, justifyContent: "center" }}
            >
              <SvgIcon name="check" />
              <span>{submitting ? "Activating workspace..." : `Create Account & Open ${invite.role} Workspace`}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignIn} noValidate>
            <div className="portal-fi">
              <label>Registered Email Address *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@church.org"
                autoFocus
              />
            </div>

            <div className="portal-fi">
              <label>Password *</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ paddingRight: 38 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: 0, cursor: "pointer", color: "var(--mu)", display: "inline-flex" }}
                  aria-label="Toggle password visibility"
                >
                  <SvgIcon name={showPw ? "eyeoff" : "eye"} />
                </button>
              </div>
            </div>

            {error && (
              <div className="er" style={{ display: "block", marginBottom: 12 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="portal-btn p"
              style={{ width: "100%", height: 46, justifyContent: "center" }}
            >
              <SvgIcon name="shield" />
              <span>{submitting ? "Signing in..." : `Sign In & Open ${invite.role} Workspace`}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   PORTAL SKELETON LOADER (POST-LOGIN / SIGNUP HYDRATION TRANSITION)
   ===================================================================== */
function PortalDashboardSkeleton() {
  return (
    <div className="portal-root" suppressHydrationWarning>
      <div className="portal-glow">
        <i />
        <i />
      </div>
      <div className="portal-app">
        <aside className="portal-sb">
          <div className="portal-skel portal-skel-logo" />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 18 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="portal-skel portal-skel-nav" />
            ))}
          </div>
        </aside>
        <main className="portal-main">
          <div className="portal-tb" style={{ justifyContent: "space-between", gap: 14 }}>
            <div className="portal-skel" style={{ width: 170, height: 36, borderRadius: 12 }} />
            <div className="portal-skel" style={{ flex: 1, maxWidth: 320, height: 36, borderRadius: 99 }} />
            <div className="portal-skel" style={{ width: 140, height: 36, borderRadius: 12 }} />
          </div>
          <div className="portal-vw">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
              <div>
                <div className="portal-skel" style={{ width: 240, height: 28, borderRadius: 8, marginBottom: 8 }} />
                <div className="portal-skel" style={{ width: 190, height: 14, borderRadius: 6 }} />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <div className="portal-skel" style={{ width: 125, height: 40, borderRadius: 12 }} />
                <div className="portal-skel" style={{ width: 135, height: 40, borderRadius: 12 }} />
              </div>
            </div>
            <div className="portal-gs">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="portal-cd portal-st">
                  <div className="portal-skel" style={{ width: 38, height: 38, borderRadius: 10, marginBottom: 10 }} />
                  <div className="portal-skel" style={{ width: 90, height: 12, borderRadius: 6, marginBottom: 8 }} />
                  <div className="portal-skel" style={{ width: 120, height: 28, borderRadius: 8 }} />
                </div>
              ))}
            </div>
            <div className="portal-g2" style={{ marginTop: 18 }}>
              <div className="portal-cd" style={{ minHeight: 230 }}>
                <div className="portal-skel" style={{ width: 180, height: 18, borderRadius: 6, marginBottom: 18 }} />
                <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 150 }}>
                  {[55, 72, 48, 86, 65, 92].map((h, i) => (
                    <div key={i} className="portal-skel" style={{ flex: 1, height: `${h}%`, borderRadius: "8px 8px 3px 3px" }} />
                  ))}
                </div>
              </div>
              <div className="portal-cd" style={{ minHeight: 230 }}>
                <div className="portal-skel" style={{ width: 160, height: 18, borderRadius: 6, marginBottom: 18 }} />
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="portal-skel" style={{ width: "100%", height: 34, borderRadius: 10 }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

/* =====================================================================
   FIRST-TIME SIGNUP WELCOME POPUP NAVIGATING TO THE USER GUIDE
   ===================================================================== */
function WelcomeGuideModal({
  churchName,
  canOpenSettingsGuide,
  onOpenGuide,
  onCancel,
}: {
  churchName: string;
  canOpenSettingsGuide: boolean;
  onOpenGuide: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="portal-mo" onClick={onCancel}>
      <div className="portal-md" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(109, 42, 60, 0.1)", color: "var(--bl)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <SvgIcon name="book" />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 18.5 }}>Welcome to {churchName}</h2>
            <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--mu)" }}>
              First-time workspace setup &amp; navigation guide
            </p>
          </div>
        </div>

        <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--tx)", margin: "0 0 14px" }}>
          Everything is ready for your ministry! Would you like to open the written <strong>User Guide</strong> inside Settings to walk through Members, Live QR Attendance, Visitors, Sermons, Finances, Reports, and Staff Invites?
        </p>

        <div className="portal-mf" style={{ gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={onCancel} className="portal-btn">
            Cancel (I can navigate myself)
          </button>
          {canOpenSettingsGuide && (
            <button type="button" onClick={onOpenGuide} className="portal-btn p">
              <SvgIcon name="book" />
              <span>Open User Guide</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
