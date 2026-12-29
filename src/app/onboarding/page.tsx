// src/app/onboarding/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/utils/supabase/client";
import { formatNigerianPhone, isValidNigerianPhone } from "@/lib/phone";
import { parseMemberSpreadsheet, ParsedMemberRow } from "@/lib/spreadsheetParser";
import "./onboarding.css";

const DENOMINATIONS = [
  "Pentecostal",
  "Baptist",
  "Anglican",
  "Catholic",
  "Methodist",
  "Presbyterian",
  "Orthodox",
  "Non-denominational",
  "Other",
];

const SERVICE_TIMES = [
  "07:30 AM",
  "08:00 AM",
  "09:00 AM",
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
];

const CURRENCIES = [
  { code: "NGN", label: "NGN (₦) — Nigerian Naira" },
  { code: "USD", label: "USD ($) — US Dollar" },
  { code: "GBP", label: "GBP (£) — British Pound" },
  { code: "EUR", label: "EUR (€) — Euro" },
  { code: "GHS", label: "GHS (₵) — Ghanaian Cedi" },
  { code: "KES", label: "KES (KSh) — Kenyan Shilling" },
];

const ONBOARDING_STORAGE_KEY = "reddox-onboarding-draft";

export interface OnboardingData {
  churchName: string;
  pastorName: string;
  addr: string;
  city: string;
  stateRegion: string;
  phone: string;
  den: string;
  denO: string;
  members: string;
  branches: string;
  serviceTime: string;
  currency: string;
  imp: "yes" | "no";
  logoUrl?: string | null;
  logoName?: string;
  spreadsheetName?: string;
  importedMembers?: ParsedMemberRow[];
}

export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();

  // Signed-in Church Account Details
  const [account, setAccount] = useState({
    church: "Your Church",
    name: "Church Admin",
    email: "",
  });

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<"fw" | "bw">("fw");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [offlineError, setOfflineError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form State
  const [formData, setFormData] = useState<OnboardingData>({
    churchName: "",
    pastorName: "",
    addr: "",
    city: "",
    stateRegion: "",
    phone: "",
    den: "",
    denO: "",
    members: "",
    branches: "1",
    serviceTime: "09:00 AM",
    currency: "NGN",
    imp: "no",
    logoUrl: null,
    logoName: "",
    spreadsheetName: "",
    importedMembers: [],
  });

  const [logoError, setLogoError] = useState("");
  const [spreadsheetError, setSpreadsheetError] = useState("");
  const [parsingSpreadsheet, setParsingSpreadsheet] = useState(false);

  // Load registered church data from Supabase Auth + localStorage draft
  useEffect(() => {
    let active = true;

    const hydrateOnboarding = async () => {
      let resolvedChurch = "Your Church";
      let resolvedName = user?.name || "Church Admin";
      let resolvedEmail = user?.email || "";

      if (typeof window !== "undefined") {
        const registeredChurch = localStorage.getItem("reddox_pending_signup");
        if (registeredChurch) {
          try {
            const reg = JSON.parse(registeredChurch);
            if (reg.churchName) resolvedChurch = reg.churchName;
            if (reg.pastorName) resolvedName = reg.pastorName;
            if (reg.email) resolvedEmail = reg.email;
          } catch {
            // ignore
          }
        }
      }

      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        const sbUser = data?.user;
        if (sbUser) {
          resolvedChurch =
            (sbUser.user_metadata?.church_name as string) || resolvedChurch;
          resolvedName =
            (sbUser.user_metadata?.full_name as string) || resolvedName;
          resolvedEmail = sbUser.email || resolvedEmail;
        }
      } catch {
        // ignore
      }

      if (!active) return;
      setAccount({
        church: resolvedChurch,
        name: resolvedName,
        email: resolvedEmail,
      });

      const realPastorName =
        resolvedName && resolvedName !== "Church Admin" ? resolvedName : "";

      if (typeof window !== "undefined") {
        try {
          const draft = localStorage.getItem(ONBOARDING_STORAGE_KEY);
          if (draft) {
            const parsed = JSON.parse(draft);
            if (parsed.d) {
              setFormData((prev) => ({
                ...prev,
                ...parsed.d,
                churchName:
                  parsed.d.churchName ||
                  (resolvedChurch !== "Your Church" ? resolvedChurch : ""),
                pastorName: parsed.d.pastorName || realPastorName,
              }));
            } else {
              setFormData((prev) => ({
                ...prev,
                churchName: resolvedChurch !== "Your Church" ? resolvedChurch : "",
                pastorName: realPastorName,
              }));
            }
            if (parsed.step && parsed.step >= 1 && parsed.step <= 3) setStep(parsed.step);
            return;
          }
        } catch {
          // ignore
        }
      }

      setFormData((prev) => ({
        ...prev,
        churchName:
          prev.churchName || (resolvedChurch !== "Your Church" ? resolvedChurch : ""),
        pastorName: prev.pastorName || realPastorName,
      }));
    };

    void hydrateOnboarding();
    return () => {
      active = false;
    };
  }, [user]);

  // Save draft
  const saveDraft = (updatedData: OnboardingData, currentStep: number) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          ONBOARDING_STORAGE_KEY,
          JSON.stringify({ step: currentStep, d: updatedData })
        );
      } catch {
        // storage quota exceeded or disabled
      }
    }
  };

  const getInitials = (n: string) => {
    return (
      n
        .split(" ")
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "CH"
    );
  };

  const scrollToFirstError = () => {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      const firstBad = document.querySelector(".ob-fi.bad input, .ob-fi.bad select") as HTMLElement | null;
      if (firstBad) {
        firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
        firstBad.focus({ preventScroll: true });
      }
    });
  };

  // Step 1 Validation — every important leadership & location field is mandatory
  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    const resolvedChurchName = (
      formData.churchName ||
      (account.church !== "Your Church" ? account.church : "")
    ).trim();
    if (resolvedChurchName.length < 2) {
      errs.churchName = "Enter your church’s full name (at least 2 characters).";
    }
    if (formData.pastorName.trim().length < 2) {
      errs.pastorName = "Enter the Lead Pastor or primary administrator's full name.";
    }
    if (formData.addr.trim().length < 5) {
      errs.addr = "Enter your church’s street address or landmark (at least 5 characters).";
    }
    if (formData.city.trim().length < 2) {
      errs.city = "Enter the city or town where your church is located.";
    }
    if (formData.stateRegion.trim().length < 2) {
      errs.stateRegion = "Enter the state or region where your church is located.";
    }

    const cleanPhone = formData.phone.trim();
    if (!cleanPhone) {
      errs.phone = "Enter a church contact or WhatsApp phone number.";
    } else if (!isValidNigerianPhone(cleanPhone)) {
      errs.phone = "Enter a valid Nigerian phone number (e.g. 0803 123 4567 or +234 803 123 4567).";
    }

    if (!formData.den.trim()) {
      errs.den = "Select your church denomination.";
    } else if (formData.den === "Other") {
      if (formData.denO.trim().length < 2) {
        errs.denO = "Enter your church denomination name.";
      } else if (formData.denO.trim().length > 60) {
        errs.denO = "Keep this under 60 characters.";
      }
    }

    return errs;
  };

  // Step 2 Validation — congregation size, branches, worship schedule, currency required
  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    const rawMembers = formData.members.trim();
    const num = Number(rawMembers);
    if (!rawMembers || isNaN(num) || !Number.isInteger(num) || num < 1 || num > 1000000) {
      errs.members = "Enter your approximate number of members (at least 1).";
    }

    const rawBranches = formData.branches.trim();
    const brNum = Number(rawBranches);
    if (!rawBranches || isNaN(brNum) || !Number.isInteger(brNum) || brNum < 1 || brNum > 50) {
      errs.branches = "Enter a whole number of branches from 1 to 50.";
    }

    if (!formData.serviceTime.trim()) {
      errs.serviceTime = "Select your main Sunday service time.";
    }

    if (!formData.currency.trim()) {
      errs.currency = "Select your ledger currency.";
    }

    if (formData.imp === "yes" && (!formData.importedMembers || formData.importedMembers.length === 0)) {
      errs.spreadsheet = "Upload your member spreadsheet, or select 'No, start at zero'.";
    }

    return errs;
  };

  const handleNext = () => {
    if (busy) return;

    if (step === 1) {
      const errs1 = validateStep1();
      setErrors(errs1);
      if (Object.keys(errs1).length > 0) {
        scrollToFirstError();
        return;
      }
      setDirection("fw");
      setStep(2);
      saveDraft(formData, 2);
      window.scrollTo(0, 0);
      return;
    }

    if (step === 2) {
      const errs2 = validateStep2();
      setErrors(errs2);
      if (errs2.spreadsheet) setSpreadsheetError(errs2.spreadsheet);
      if (Object.keys(errs2).length > 0) {
        scrollToFirstError();
        return;
      }
      setDirection("fw");
      setStep(3);
      saveDraft(formData, 3);
      window.scrollTo(0, 0);
      return;
    }

    handleFinish();
  };

  const handleBack = (targetStep?: number) => {
    setDirection("bw");
    setErrors({});
    const nextS = targetStep || step - 1;
    setStep(nextS);
    saveDraft(formData, nextS);
    window.scrollTo(0, 0);
  };

  // Logo file pick & preview
  const handleLogoFile = (file: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) {
      setLogoError("Please choose a PNG, JPG, WebP or SVG image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError("That file is over 2 MB. Choose a smaller image.");
      return;
    }

    setLogoError("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      const updated = {
        ...formData,
        logoUrl: result,
        logoName: file.name,
      };
      setFormData(updated);
      saveDraft(updated, step);
    };
    reader.readAsDataURL(file);
  };

  // Spreadsheet upload & parse in Step 2
  const handleSpreadsheetFile = async (file: File) => {
    if (!file) return;
    setSpreadsheetError("");
    setParsingSpreadsheet(true);
    try {
      const parsed = await parseMemberSpreadsheet(file);
      if (!parsed.length) {
        setSpreadsheetError("No member rows were found. Make sure your sheet has a Name column.");
        return;
      }
      const updated: OnboardingData = {
        ...formData,
        imp: "yes",
        spreadsheetName: file.name,
        importedMembers: parsed,
        members: formData.members || String(parsed.length),
      };
      setFormData(updated);
      setSpreadsheetError("");
      if (errors.spreadsheet) setErrors({ ...errors, spreadsheet: "" });
      saveDraft(updated, step);
    } catch (err) {
      setSpreadsheetError(err instanceof Error ? err.message : "Could not read spreadsheet.");
    } finally {
      setParsingSpreadsheet(false);
    }
  };

  const downloadSampleCsv = () => {
    const csv = [
      "Full Name,Email,Phone,Department",
      "Adaeze Okoye,adaeze@example.com,08031234567,Choir",
      "Tunde Bakare,tunde@example.com,08059876543,Ushering",
      "Grace Eze,grace@example.com,08123456789,Children",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reddox_members_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // Complete Onboarding & Save
  const handleFinish = async () => {
    if (busy) return;

    const errs1 = validateStep1();
    if (Object.keys(errs1).length > 0) {
      setErrors(errs1);
      setDirection("bw");
      setStep(1);
      scrollToFirstError();
      return;
    }

    const errs2 = validateStep2();
    if (Object.keys(errs2).length > 0) {
      setErrors(errs2);
      if (errs2.spreadsheet) setSpreadsheetError(errs2.spreadsheet);
      setDirection("bw");
      setStep(2);
      scrollToFirstError();
      return;
    }

    if (!navigator.onLine) {
      setOfflineError("You appear to be offline. Check your connection and retry.");
      return;
    }

    setBusy(true);
    setOfflineError("");

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        throw new Error("Please sign in again before completing onboarding.");
      }

      const userId = authData.user.id;
      const resolvedChurchName =
        formData.churchName.trim() ||
        (account.church !== "Your Church" ? account.church : "");
      const resolvedOwnerName = formData.pastorName.trim() || account.name;
      const denomination =
        formData.den === "Other" ? formData.denO.trim() : formData.den.trim();
      const fullCity = `${formData.city.trim()}, ${formData.stateRegion.trim()}`;

      const { data: church, error: churchError } = await supabase
        .from("churches")
        .insert({
          name: resolvedChurchName,
          address: formData.addr.trim(),
          city: fullCity,
          phone: formData.phone.trim(),
          currency: formData.currency || "NGN",
        })
        .select("id")
        .single();

      if (churchError || !church) {
        throw new Error(churchError?.message || "Could not save your church details.");
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          full_name: resolvedOwnerName,
          phone: formData.phone.trim(),
          church_id: church.id,
          role: "admin",
          onboarding_completed: true,
        });

      if (profileError) {
        throw new Error(profileError.message);
      }

      if (formData.imp === "yes" && formData.importedMembers && formData.importedMembers.length > 0) {
        const importRes = await fetch("/api/members", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ members: formData.importedMembers }),
        });
        if (!importRes.ok) {
          const importJson = await importRes.json().catch(() => ({}));
          throw new Error(importJson.error || "Could not import uploaded spreadsheet members.");
        }
      }

      const profile = {
        churchName: resolvedChurchName,
        pastorName: resolvedOwnerName,
        contactEmail: account.email,
        address: formData.addr.trim(),
        city: fullCity,
        phone: formData.phone.trim(),
        denomination,
        branchesCount: parseInt(formData.branches, 10) || 1,
        serviceTime: formData.serviceTime || "09:00 AM",
        currency: formData.currency || "NGN",
        approximateMembers: parseInt(formData.members, 10) || 0,
        importPreference: formData.imp,
        logoUrl: formData.logoUrl,
        onboardedAt: new Date().toISOString(),
      };

      if (typeof window !== "undefined") {
        localStorage.setItem("reddox_church_profile", JSON.stringify(profile));
        localStorage.setItem("reddox_portal_boot", "1");
        localStorage.setItem("reddox_first_signup_guide", "1");
        localStorage.removeItem(ONBOARDING_STORAGE_KEY);
        localStorage.removeItem("reddox_pending_signup");
      }

      setDone(true);
      window.scrollTo(0, 0);
      window.location.assign("/dashboard");
    } catch (error) {
      setOfflineError(error instanceof Error ? error.message : "Could not complete onboarding. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const resolvedChurchDisplay =
    formData.churchName.trim() || account.church;

  const denominationDisplay =
    formData.den === "Other" ? formData.denO.trim() : formData.den;

  const ownerDisplayName = formData.pastorName.trim() || account.name;

  return (
    <div className="onboarding-shell">
      {/* Background Luminous Glow */}
      <div className="onboarding-glow">
        <i />
        <i />
      </div>

      {/* Top Navbar */}
      <header className="ob-top">
        <Link href="/" className="ob-brand">
          <span className="ob-logo">
            <Image src="/logo.png" alt="REDDOX" width={22} height={22} priority />
          </span>
          <span>REDDOX</span>
        </Link>
        <div className="ob-who">
          {account.email ? `Signed in as ${account.email}` : account.church}
        </div>
      </header>

      {/* Main Flow Card */}
      <main className="ob-main">
        <section className="ob-card" aria-live="polite">
          {done ? (
            /* ================= SUCCESS DONE VIEW ================= */
            <div className="ob-done">
              <div className="ob-ck">
                <svg className="ob-c" viewBox="0 0 84 84">
                  <circle cx="42" cy="42" r="36" />
                  <path d="M28 43l10 10 19-21" />
                </svg>
              </div>
              <div className="ob-eyebrow">Workspace ready</div>
              <h1>Welcome to REDDOX, {ownerDisplayName.split(" ").pop()}</h1>
              <p className="ob-sub" style={{ maxWidth: 460, margin: "0 auto" }}>
                <b>{resolvedChurchDisplay}</b>’s General Admin workspace is set up and ready.
              </p>
              <div className="ob-acts">
                <button
                  type="button"
                  className="ob-btn p"
                  onClick={() => router.push("/dashboard")}
                >
                  <span>Go to Dashboard</span>
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Stepper Progress Bar */}
              <div className="ob-stp" role="list">
                <div className="ob-ln">
                  <i style={{ width: `${(step - 1) * 50}%` }} />
                </div>
                {[
                  { n: 1, title: "Church & Leadership" },
                  { n: 2, title: "Scale & Import" },
                  { n: 3, title: "Review & Launch" },
                ].map((s) => {
                  const isDone = s.n < step;
                  const isCurrent = s.n === step;
                  return (
                    <div
                      key={s.n}
                      className={`ob-s ${isDone ? "dn" : isCurrent ? "on" : ""}`}
                      role="listitem"
                      aria-current={isCurrent ? "step" : undefined}
                    >
                      <b>
                        {isDone ? (
                          <svg viewBox="0 0 24 24">
                            <path d="m5 12 4 4 10-10" />
                          </svg>
                        ) : (
                          s.n
                        )}
                      </b>
                      <span>{s.title}</span>
                    </div>
                  );
                })}
              </div>

              {/* Step Forms */}
              <form
                className={`ob-stepv ${direction === "bw" ? "bw" : ""}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleNext();
                }}
                noValidate
              >
                {step === 1 && (
                  /* ================= STEP 1: CHURCH & LEADERSHIP ================= */
                  <div>
                    <div className="ob-eyebrow">Step 1 of 3</div>
                    <h1>Complete your church profile</h1>
                    <p className="ob-sub">
                      Confirm who leads this workspace and where your congregation meets.
                    </p>

                    {/* Verified Account Banner */}
                    <div className="ob-acct">
                      <span className="ob-a">{getInitials(resolvedChurchDisplay)}</span>
                      <div>
                        <b>{resolvedChurchDisplay}</b>
                        <small>
                          General Admin · {account.email || "Verified account"}
                        </small>
                      </div>
                      <svg viewBox="0 0 24 24" aria-label="From your account">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    </div>

                    {/* Section 1: Leadership & Contact */}
                    <div className="ob-sec">
                      <div className="ob-sec-hd">
                        <span className="ob-sec-title">1. Leadership &amp; Contact</span>
                        <span className="ob-sec-sub">All fields required</span>
                      </div>

                      {(!account.church || account.church === "Your Church" || errors.churchName) && (
                        <div className={`ob-fi ${errors.churchName ? "bad" : ""}`}>
                          <label htmlFor="f-church-name">Church Name *</label>
                          <input
                            id="f-church-name"
                            type="text"
                            required
                            placeholder="e.g. Living Faith Chapel, Abeokuta"
                            value={formData.churchName}
                            onChange={(e) => {
                              const updated = { ...formData, churchName: e.target.value };
                              setFormData(updated);
                              if (errors.churchName) setErrors({ ...errors, churchName: "" });
                              saveDraft(updated, 1);
                            }}
                          />
                          <div className="ob-er">{errors.churchName}</div>
                        </div>
                      )}

                      <div className="ob-g2">
                        <div className={`ob-fi ${errors.pastorName ? "bad" : ""}`}>
                          <label htmlFor="f-pastor">Lead Pastor / Admin Name *</label>
                          <input
                            id="f-pastor"
                            type="text"
                            required
                            autoComplete="name"
                            placeholder="e.g. Pastor Daniel Adeyemi"
                            value={formData.pastorName}
                            onChange={(e) => {
                              const updated = { ...formData, pastorName: e.target.value };
                              setFormData(updated);
                              if (errors.pastorName) setErrors({ ...errors, pastorName: "" });
                              saveDraft(updated, 1);
                            }}
                          />
                          <div className="ob-er">{errors.pastorName}</div>
                        </div>

                        <div className={`ob-fi ${errors.phone ? "bad" : ""}`}>
                          <label htmlFor="f-phone">Church Phone / WhatsApp *</label>
                          <input
                            id="f-phone"
                            type="tel"
                            required
                            autoComplete="tel"
                            placeholder="0803 123 4567"
                            value={formData.phone}
                            onBlur={() => {
                              if (isValidNigerianPhone(formData.phone)) {
                                const formatted = formatNigerianPhone(formData.phone);
                                const updated = { ...formData, phone: formatted };
                                setFormData(updated);
                                saveDraft(updated, 1);
                              }
                            }}
                            onChange={(e) => {
                              const updated = { ...formData, phone: e.target.value };
                              setFormData(updated);
                              if (errors.phone) setErrors({ ...errors, phone: "" });
                              saveDraft(updated, 1);
                            }}
                          />
                          <div className="ob-er">{errors.phone}</div>
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Location & Identity */}
                    <div className="ob-sec">
                      <div className="ob-sec-hd">
                        <span className="ob-sec-title">2. Location &amp; Identity</span>
                        <span className="ob-sec-sub">Used on check-in forms &amp; reports</span>
                      </div>

                      <div className={`ob-fi ${errors.addr ? "bad" : ""}`}>
                        <label htmlFor="f-addr">Street address or landmark *</label>
                        <input
                          id="f-addr"
                          type="text"
                          required
                          autoComplete="street-address"
                          placeholder="e.g. Plot 14 Redemption Way, Leme"
                          value={formData.addr}
                          onChange={(e) => {
                            const updated = { ...formData, addr: e.target.value };
                            setFormData(updated);
                            if (errors.addr) setErrors({ ...errors, addr: "" });
                            saveDraft(updated, 1);
                          }}
                        />
                        <div className="ob-er">{errors.addr}</div>
                      </div>

                      <div className="ob-g2">
                        <div className={`ob-fi ${errors.city ? "bad" : ""}`}>
                          <label htmlFor="f-city">City / Town *</label>
                          <input
                            id="f-city"
                            type="text"
                            required
                            autoComplete="address-level2"
                            placeholder="e.g. Abeokuta"
                            value={formData.city}
                            onChange={(e) => {
                              const updated = { ...formData, city: e.target.value };
                              setFormData(updated);
                              if (errors.city) setErrors({ ...errors, city: "" });
                              saveDraft(updated, 1);
                            }}
                          />
                          <div className="ob-er">{errors.city}</div>
                        </div>

                        <div className={`ob-fi ${errors.stateRegion ? "bad" : ""}`}>
                          <label htmlFor="f-state">State / Region *</label>
                          <input
                            id="f-state"
                            type="text"
                            required
                            autoComplete="address-level1"
                            placeholder="e.g. Ogun State"
                            value={formData.stateRegion}
                            onChange={(e) => {
                              const updated = { ...formData, stateRegion: e.target.value };
                              setFormData(updated);
                              if (errors.stateRegion) setErrors({ ...errors, stateRegion: "" });
                              saveDraft(updated, 1);
                            }}
                          />
                          <div className="ob-er">{errors.stateRegion}</div>
                        </div>
                      </div>

                      <div className="ob-g2">
                        <div className={`ob-fi ${errors.den ? "bad" : ""}`}>
                          <label htmlFor="f-den">Denomination *</label>
                          <select
                            id="f-den"
                            required
                            value={formData.den}
                            onChange={(e) => {
                              const updated = { ...formData, den: e.target.value };
                              setFormData(updated);
                              if (errors.den) setErrors({ ...errors, den: "" });
                              saveDraft(updated, 1);
                            }}
                          >
                            <option value="">Select denomination</option>
                            {DENOMINATIONS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <div className="ob-er">{errors.den}</div>
                        </div>

                        {formData.den === "Other" ? (
                          <div className={`ob-fi ${errors.denO ? "bad" : ""}`}>
                            <label htmlFor="f-denO">Your denomination *</label>
                            <input
                              id="f-denO"
                              type="text"
                              required
                              placeholder="Type your denomination"
                              value={formData.denO}
                              onChange={(e) => {
                                const updated = { ...formData, denO: e.target.value };
                                setFormData(updated);
                                if (errors.denO) setErrors({ ...errors, denO: "" });
                                saveDraft(updated, 1);
                              }}
                            />
                            <div className="ob-er">{errors.denO}</div>
                          </div>
                        ) : (
                          <div />
                        )}
                      </div>

                      {/* Logo Upload Field */}
                      <div className={`ob-fi ${logoError ? "bad" : ""}`}>
                        <div className="ob-lab">
                          <span>Church logo</span>
                          <span className="ob-opt">Optional · PNG, JPG, SVG</span>
                        </div>
                        <label
                          className="ob-drop"
                          id="drop"
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.currentTarget.classList.add("ov");
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            e.currentTarget.classList.remove("ov");
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.currentTarget.classList.remove("ov");
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                              handleLogoFile(e.dataTransfer.files[0]);
                            }
                          }}
                        >
                          <input
                            id="f-logo"
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleLogoFile(e.target.files[0]);
                              }
                            }}
                          />
                          <span className="ob-thumb">
                            {formData.logoUrl ? (
                              <img alt="Logo preview" src={formData.logoUrl} />
                            ) : (
                              <svg viewBox="0 0 24 24">
                                <rect x="3" y="3" width="18" height="18" rx="3" />
                                <circle cx="9" cy="9" r="2" />
                                <path d="m21 15-5-5L5 21" />
                              </svg>
                            )}
                          </span>
                          <p>
                            <b>{formData.logoName || "Upload church logo"}</b>
                            <small>
                              {formData.logoUrl
                                ? "Click or drag to replace"
                                : "Up to 2 MB. Shown on your workspace and QR check-in header."}
                            </small>
                          </p>
                          {formData.logoUrl && (
                            <button
                              type="button"
                              className="ob-lk"
                              onClick={(e) => {
                                e.preventDefault();
                                const updated = {
                                  ...formData,
                                  logoUrl: null,
                                  logoName: "",
                                };
                                setFormData(updated);
                                setLogoError("");
                                saveDraft(updated, 1);
                              }}
                            >
                              Remove
                            </button>
                          )}
                        </label>
                        <div className="ob-er">{logoError}</div>
                      </div>
                    </div>

                    {/* Step 1 Action Bar */}
                    <div className="ob-bar">
                      <span />
                      <div className="ob-r">
                        <button type="submit" className="ob-btn p" id="nx">
                          <span>Continue</span>
                          <svg viewBox="0 0 24 24">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  /* ================= STEP 2: SCALE & IMPORT ================= */
                  <div>
                    <div className="ob-eyebrow">Step 2 of 3</div>
                    <h1>Service schedule &amp; member import</h1>
                    <p className="ob-sub">
                      Set your worship defaults and optionally upload an existing member spreadsheet.
                    </p>

                    {/* Section 1: Congregation & Worship Schedule */}
                    <div className="ob-sec">
                      <div className="ob-sec-hd">
                        <span className="ob-sec-title">1. Congregation &amp; Worship Defaults</span>
                        <span className="ob-sec-sub">Adjustable anytime in Settings</span>
                      </div>

                      <div className="ob-g2">
                        <div className={`ob-fi ${errors.members ? "bad" : ""}`}>
                          <label htmlFor="f-members">Approximate members *</label>
                          <input
                            id="f-members"
                            type="number"
                            required
                            inputMode="numeric"
                            min="1"
                            placeholder="e.g. 120"
                            value={formData.members}
                            onChange={(e) => {
                              const updated = { ...formData, members: e.target.value };
                              setFormData(updated);
                              if (errors.members) setErrors({ ...errors, members: "" });
                              saveDraft(updated, 2);
                            }}
                          />
                          <div className="ob-er">{errors.members}</div>
                        </div>

                        <div className={`ob-fi ${errors.branches ? "bad" : ""}`}>
                          <label htmlFor="f-branches">Number of branches *</label>
                          <div className="ob-num">
                            <button
                              type="button"
                              aria-label="Fewer branches"
                              onClick={() => {
                                const current = parseInt(formData.branches, 10) || 1;
                                const nextVal = Math.max(1, current - 1);
                                const updated = { ...formData, branches: String(nextVal) };
                                setFormData(updated);
                                if (errors.branches) setErrors({ ...errors, branches: "" });
                                saveDraft(updated, 2);
                              }}
                            >
                              &minus;
                            </button>
                            <input
                              id="f-branches"
                              type="number"
                              required
                              inputMode="numeric"
                              min="1"
                              max="50"
                              value={formData.branches}
                              onChange={(e) => {
                                const updated = { ...formData, branches: e.target.value };
                                setFormData(updated);
                                if (errors.branches) setErrors({ ...errors, branches: "" });
                                saveDraft(updated, 2);
                              }}
                            />
                            <button
                              type="button"
                              aria-label="More branches"
                              onClick={() => {
                                const current = parseInt(formData.branches, 10) || 1;
                                const nextVal = Math.min(50, current + 1);
                                const updated = { ...formData, branches: String(nextVal) };
                                setFormData(updated);
                                if (errors.branches) setErrors({ ...errors, branches: "" });
                                saveDraft(updated, 2);
                              }}
                            >
                              +
                            </button>
                          </div>
                          <div className="ob-er">{errors.branches}</div>
                        </div>
                      </div>

                      <div className="ob-g2">
                        <div className={`ob-fi ${errors.serviceTime ? "bad" : ""}`}>
                          <label htmlFor="f-service-time">Main Sunday service time *</label>
                          <select
                            id="f-service-time"
                            required
                            value={formData.serviceTime}
                            onChange={(e) => {
                              const updated = { ...formData, serviceTime: e.target.value };
                              setFormData(updated);
                              if (errors.serviceTime) setErrors({ ...errors, serviceTime: "" });
                              saveDraft(updated, 2);
                            }}
                          >
                            {SERVICE_TIMES.map((time) => (
                              <option key={time} value={time}>
                                {time}
                              </option>
                            ))}
                          </select>
                          <div className="ob-er">{errors.serviceTime}</div>
                        </div>

                        <div className={`ob-fi ${errors.currency ? "bad" : ""}`}>
                          <label htmlFor="f-currency">Ledger currency *</label>
                          <select
                            id="f-currency"
                            required
                            value={formData.currency}
                            onChange={(e) => {
                              const updated = { ...formData, currency: e.target.value };
                              setFormData(updated);
                              if (errors.currency) setErrors({ ...errors, currency: "" });
                              saveDraft(updated, 2);
                            }}
                          >
                            {CURRENCIES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          <div className="ob-er">{errors.currency}</div>
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Member Spreadsheet Import */}
                    <div className="ob-sec">
                      <div className="ob-sec-hd">
                        <span className="ob-sec-title">2. Import Existing Members</span>
                        <button
                          type="button"
                          className="ob-template-btn"
                          onClick={downloadSampleCsv}
                        >
                          Download CSV Template
                        </button>
                      </div>

                      <div className="ob-fi">
                        <div className="ob-lab" id="imp-l">
                          Do you have a member list or spreadsheet to upload now?
                        </div>
                        <div className="ob-rad" role="radiogroup" aria-labelledby="imp-l">
                          <label
                            className={formData.imp === "yes" ? "on" : ""}
                            onClick={() => {
                              const updated = { ...formData, imp: "yes" as const };
                              setFormData(updated);
                              saveDraft(updated, 2);
                            }}
                          >
                            <input
                              type="radio"
                              name="imp"
                              value="yes"
                              checked={formData.imp === "yes"}
                              readOnly
                            />
                            <span className="ob-dot" />
                            <span>
                              <b>Yes, upload spreadsheet</b>
                              <small>Import Excel (.xlsx) or CSV</small>
                            </span>
                          </label>
                          <label
                            className={formData.imp === "no" ? "on" : ""}
                            onClick={() => {
                              const updated = { ...formData, imp: "no" as const };
                              setFormData(updated);
                              setSpreadsheetError("");
                              if (errors.spreadsheet) setErrors({ ...errors, spreadsheet: "" });
                              saveDraft(updated, 2);
                            }}
                          >
                            <input
                              type="radio"
                              name="imp"
                              value="no"
                              checked={formData.imp === "no"}
                              readOnly
                            />
                            <span className="ob-dot" />
                            <span>
                              <b>No, start at zero</b>
                              <small>Add members later in dashboard</small>
                            </span>
                          </label>
                        </div>

                        {formData.imp === "yes" && (
                          <div className={`ob-fi ${spreadsheetError ? "bad" : ""}`} style={{ marginTop: 14 }}>
                            <div className="ob-lab">
                              <span>Upload your member spreadsheet</span>
                              <span className="ob-opt">XLSX, CSV, TSV, or TXT</span>
                            </div>
                            <label
                              className="ob-drop"
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.currentTarget.classList.add("ov");
                              }}
                              onDragLeave={(e) => {
                                e.preventDefault();
                                e.currentTarget.classList.remove("ov");
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.currentTarget.classList.remove("ov");
                                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                  void handleSpreadsheetFile(e.dataTransfer.files[0]);
                                }
                              }}
                            >
                              <input
                                id="f-spreadsheet"
                                type="file"
                                accept=".xlsx,.xls,.csv,.tsv,.txt"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    void handleSpreadsheetFile(e.target.files[0]);
                                  }
                                }}
                              />
                              <span className="ob-thumb">
                                <svg viewBox="0 0 24 24">
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                  <polyline points="14 2 14 8 20 8" />
                                  <line x1="8" y1="13" x2="16" y2="13" />
                                  <line x1="8" y1="17" x2="16" y2="17" />
                                </svg>
                              </span>
                              <p>
                                <b>
                                  {parsingSpreadsheet
                                    ? "Reading spreadsheet..."
                                    : formData.spreadsheetName || "Choose or drop your spreadsheet"}
                                </b>
                                <small>
                                  {formData.importedMembers?.length
                                    ? `${formData.importedMembers.length} members parsed and ready for your directory`
                                    : "Columns like Name, Email, Phone, and Department are detected automatically."}
                                </small>
                              </p>
                              {formData.spreadsheetName && (
                                <button
                                  type="button"
                                  className="ob-lk"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    const updated: OnboardingData = {
                                      ...formData,
                                      spreadsheetName: "",
                                      importedMembers: [],
                                    };
                                    setFormData(updated);
                                    setSpreadsheetError("");
                                    saveDraft(updated, step);
                                  }}
                                >
                                  Remove
                                </button>
                              )}
                            </label>

                            {formData.importedMembers && formData.importedMembers.length > 0 && (
                              <div className="ob-preview-box">
                                <div className="ob-preview-head">
                                  <span>Preview ({formData.importedMembers.length} total)</span>
                                  <span>Will import on finish</span>
                                </div>
                                <div className="ob-preview-chips">
                                  {formData.importedMembers.slice(0, 6).map((m, idx) => (
                                    <span key={idx} className="ob-preview-chip">
                                      {m.n} · {m.d}
                                    </span>
                                  ))}
                                  {formData.importedMembers.length > 6 && (
                                    <span className="ob-preview-chip">
                                      +{formData.importedMembers.length - 6} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="ob-er">{spreadsheetError}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Step 2 Action Bar */}
                    <div className="ob-bar">
                      <button
                        type="button"
                        className="ob-btn"
                        onClick={() => handleBack(1)}
                      >
                        Back
                      </button>
                      <div className="ob-r">
                        <button type="submit" className="ob-btn p" id="nx">
                          <span>Continue</span>
                          <svg viewBox="0 0 24 24">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  /* ================= STEP 3: REVIEW & FINISH ================= */
                  <div>
                    <div className="ob-eyebrow">Step 3 of 3</div>
                    <h1>Review and launch workspace</h1>
                    <p className="ob-sub">
                      Confirm your church details below. Your dashboard starts with a single General Admin workspace until you invite staff.
                    </p>

                    {offlineError && (
                      <div className="ob-banner" role="alert">
                        <span>{offlineError}</span>
                        <button
                          type="button"
                          className="ob-lk"
                          onClick={handleFinish}
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {/* Review Card: Account & Leadership */}
                    <div className="ob-rv">
                      <h4>
                        Church &amp; Leadership
                        <button
                          type="button"
                          className="ob-lk"
                          onClick={() => handleBack(1)}
                        >
                          Edit
                        </button>
                      </h4>
                      <dl>
                        <div className="ob-r">
                          <dt>Church name</dt>
                          <dd>{resolvedChurchDisplay}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>Workspace owner</dt>
                          <dd>{ownerDisplayName}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>Account email</dt>
                          <dd>{account.email || <span className="ob-na">Signed in</span>}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>Church phone</dt>
                          <dd>{formData.phone || <span className="ob-na">Not provided</span>}</dd>
                        </div>
                      </dl>
                    </div>

                    {/* Review Card: Location & Identity */}
                    <div className="ob-rv">
                      <h4>
                        Location &amp; Identity
                        <button
                          type="button"
                          className="ob-lk"
                          onClick={() => handleBack(1)}
                        >
                          Edit
                        </button>
                      </h4>
                      <dl>
                        <div className="ob-r">
                          <dt>Address</dt>
                          <dd>{formData.addr || <span className="ob-na">Not provided</span>}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>City / Region</dt>
                          <dd>
                            {formData.city
                              ? `${formData.city}${formData.stateRegion ? `, ${formData.stateRegion}` : ""}`
                              : <span className="ob-na">Not provided</span>}
                          </dd>
                        </div>
                        <div className="ob-r">
                          <dt>Denomination</dt>
                          <dd>
                            {denominationDisplay || <span className="ob-na">Not specified</span>}
                          </dd>
                        </div>
                        <div className="ob-r">
                          <dt>Logo</dt>
                          <dd>
                            {formData.logoUrl ? (
                              <>
                                <img alt="" src={formData.logoUrl} />
                                <span>{formData.logoName || "Uploaded"}</span>
                              </>
                            ) : (
                              <span className="ob-na">Default REDDOX crest</span>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Review Card: Setup & Import */}
                    <div className="ob-rv">
                      <h4>
                        Schedule &amp; Import
                        <button
                          type="button"
                          className="ob-lk"
                          onClick={() => handleBack(2)}
                        >
                          Edit
                        </button>
                      </h4>
                      <dl>
                        <div className="ob-r">
                          <dt>Sunday service time</dt>
                          <dd>{formData.serviceTime}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>Currency</dt>
                          <dd>{formData.currency}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>Congregation size</dt>
                          <dd>
                            {formData.members ? (
                              `${formData.members} (approx.)`
                            ) : (
                              <span className="ob-na">Not specified</span>
                            )}
                          </dd>
                        </div>
                        <div className="ob-r">
                          <dt>Branches</dt>
                          <dd>{formData.branches || "1"}</dd>
                        </div>
                        <div className="ob-r">
                          <dt>Member import</dt>
                          <dd>
                            {formData.imp === "yes"
                              ? formData.importedMembers?.length
                                ? `${formData.importedMembers.length} members (${formData.spreadsheetName})`
                                : "Yes (upload in Members tab)"
                              : "Starting fresh (0 members)"}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Step 3 Action Bar */}
                    <div className="ob-bar">
                      <button
                        type="button"
                        className="ob-btn"
                        onClick={() => handleBack(2)}
                      >
                        Back
                      </button>
                      <div className="ob-r">
                        <button
                          type="button"
                          className={`ob-btn p ${busy ? "ob-busy" : ""}`}
                          disabled={busy}
                          onClick={handleFinish}
                        >
                          <span className="ob-spin" />
                          <span className="ob-lbl">Launch Church Workspace</span>
                          <svg viewBox="0 0 24 24">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </>
          )}
        </section>

        <p className="ob-foot">You can update every setting later inside Settings.</p>
      </main>
    </div>
  );
}
