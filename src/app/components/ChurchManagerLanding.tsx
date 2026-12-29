"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import "../church-manager.css";
import AnimatedFAQ from "./AnimatedFAQ";

export default function ChurchManagerLanding() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");

  useEffect(() => {
    // Add js class to html root
    document.documentElement.classList.add("js");
    const prevBg = document.body.style.backgroundColor;
    const prevColor = document.body.style.color;
    document.body.style.backgroundColor = "var(--bg)";
    document.body.style.color = "var(--tx)";

    // Scroll reveal observer
    const els = document.querySelectorAll(".rv");
    let io: IntersectionObserver | null = null;
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
    } else {
      io = new IntersectionObserver(
        (es, obs) => {
          es.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              obs.unobserve(e.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      els.forEach((e) => io?.observe(e));
    }

    // Dashboard simulation logic
    let ft = 6;
    let present = 112;
    let giving = 1250000;
    let members = 248;
    const wk = [62, 71, 78, 85];
    const names = [
      "Adaeze O.",
      "Tunde B.",
      "Grace E.",
      "Samuel A.",
      "Ruth L.",
      "Daniel K.",
      "Mercy A.",
      "Emeka N.",
    ];
    let feed: { k: string; t: string; w: string }[] = [];

    const ch = document.getElementById("ch");
    const fd = document.getElementById("fd");

    function flash(el: HTMLElement | null) {
      if (!el) return;
      el.classList.remove("stat-pulse");
      void el.offsetWidth;
      el.classList.add("stat-pulse");
    }

    function bars() {
      if (!ch) return;
      const todayVal = Math.min(100, Math.max(25, Math.round((present / members) * 100 * 1.55)));
      ch.innerHTML = wk
        .map(
          (v) =>
            `<div class="ch-bar" style="height:${v}%"><span class="ch-tip">${v}%</span></div>`
        )
        .concat([
          `<div class="ch-bar today" style="height:${todayVal}%">
            <span class="ch-glow"></span>
            <span class="ch-tip today-tip">${todayVal}%</span>
          </div>`,
        ])
        .join("");
    }

    function paint(updatedKey?: string) {
      const m1 = document.getElementById("m1");
      const m2 = document.getElementById("m2");
      const m3 = document.getElementById("m3");
      const m4 = document.getElementById("m4");
      if (m1) {
        m1.textContent = members.toString();
        if (updatedKey === "m1") flash(m1);
      }
      if (m2) {
        m2.textContent = present.toString();
        if (updatedKey === "m2") flash(m2);
      }
      if (m3) {
        m3.textContent = "₦" + giving.toLocaleString("en-NG");
        if (updatedKey === "m3") flash(m3);
      }
      if (m4) {
        m4.textContent = ft.toString();
        if (updatedKey === "m4") flash(m4);
      }
      bars();
      if (fd) {
        fd.innerHTML = feed
          .slice(0, 4)
          .map(function (f, idx) {
            return (
              '<div class="feed-item' +
              (idx === 0 ? " feed-item-new" : "") +
              '">' +
              '<i class="' +
              f.k +
              '"></i>' +
              '<span class="feed-text">' +
              f.t +
              "</span>" +
              '<span class="feed-time">' +
              f.w +
              "</span>" +
              "</div>"
            );
          })
          .join("");
      }
    }

    function pick() {
      return names[Math.floor(Math.random() * names.length)];
    }

    function tick() {
      const r = Math.random();
      const n = pick();
      let updatedKey = "m2";
      if (r < 0.5) {
        present++;
        feed.unshift({ k: "", t: n + " checked in", w: "just now" });
        updatedKey = "m2";
      } else if (r < 0.85) {
        const a = (Math.floor(Math.random() * 9) + 1) * 1000;
        giving += a;
        feed.unshift({
          k: "g",
          t: n + " gave ₦" + a.toLocaleString("en-NG") + " tithe",
          w: "just now",
        });
        updatedKey = "m3";
      } else {
        members++;
        ft++;
        feed.unshift({ k: "", t: "First-timer: " + n, w: "just now" });
        updatedKey = "m4";
      }
      feed = feed.slice(0, 6);
      feed.forEach(function (f, i) {
        if (i) f.w = i * 3 + "s ago";
      });
      paint(updatedKey);
    }

    for (let i = 0; i < 4; i++) {
      tick();
    }
    const tickTimer = setInterval(tick, 1900);

    let s = 0;
    const recTimer = setInterval(function () {
      s++;
      const rt = document.getElementById("rt");
      if (rt) {
        rt.textContent =
          "REC " + Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
      }
    }, 1000);

    const dash = document.querySelector(".dash");
    const cur = document.getElementById("cur");
    const rip = document.getElementById("rip");
    const nv = document.querySelectorAll(".sb div");
    const ov = document.querySelectorAll(".ov");

    function sl(t: number) {
      return new Promise<void>(function (r) {
        setTimeout(r, t);
      });
    }

    function go(el: Element | null) {
      if (!el || !dash || !cur) return Promise.resolve();
      const a = el.getBoundingClientRect();
      const b = dash.getBoundingClientRect();
      cur.style.transform =
        "translate(" +
        (a.left - b.left + a.width * 0.45) +
        "px," +
        (a.top - b.top + a.height * 0.5) +
        "px)";
      return sl(1000);
    }

    function clk() {
      if (!cur || !rip) return;
      const m = cur.style.transform.match(
        /translate\(([\d.-]+)px,\s*([\d.-]+)px\)/
      );
      if (!m) return;
      rip.style.left = parseFloat(m[1]) - 14 + "px";
      rip.style.top = parseFloat(m[2]) - 14 + "px";
      rip.classList.remove("go");
      void rip.offsetWidth;
      rip.classList.add("go");
    }

    function show(idx: number) {
      for (let k = 0; k < 5; k++) {
        if (nv[k]) nv[k].className = k === idx ? "on" : "";
      }
      ov.forEach(function (e) {
        e.classList.toggle("off", idx > 0);
      });
      for (let k = 1; k < 5; k++) {
        const vk = document.getElementById("v" + k);
        if (vk) vk.classList.toggle("on", k === idx);
      }
    }

    // Attach click listeners to tabs so manual clicking works too
    nv.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        show(index);
      });
    });

    let active = true;
    async function loop() {
      // Start in Overview
      show(0);
      const m2 = document.getElementById("m2");
      if (m2) await go(m2);
      await sl(1200);

      while (active) {
        // 1. Highlight stats on Overview
        show(0);
        const m3 = document.getElementById("m3");
        if (m3) await go(m3);
        await sl(2500);
        if (!active) break;

        const chEl = document.getElementById("ch");
        if (chEl) await go(chEl);
        await sl(2500);
        if (!active) break;

        // 2. Brief tour click to Members
        if (nv[1]) {
          await go(nv[1]);
          if (!active) break;
          clk();
          show(1);
          await sl(2000);
        }
        if (!active) break;

        // 3. Brief tour click to Attendance & toggle
        if (nv[2]) {
          await go(nv[2]);
          if (!active) break;
          clk();
          show(2);
          const t = document.querySelectorAll(".tg")[1];
          if (t) {
            await go(t);
            if (!active) break;
            clk();
            t.classList.toggle("on");
            t.classList.toggle("off");
            t.textContent = t.classList.contains("on") ? "Present" : "Absent";
          }
          await sl(1800);
        }
        if (!active) break;

        // 4. Return immediately to the main Overview dashboard
        if (nv[0]) {
          await go(nv[0]);
          if (!active) break;
          clk();
          show(0);
          await sl(4000);
        }
      }
    }

    loop();

    return () => {
      active = false;
      clearInterval(tickTimer);
      clearInterval(recTimer);
      io?.disconnect();
      document.documentElement.classList.remove("js");
      document.body.style.backgroundColor = prevBg;
      document.body.style.color = prevColor;
    };
  }, []);

  return (
    <div className="church-manager-page">
      {/* Navigation */}
      <nav>
        <div className="w nb">
          <a href="#home" className="brand">
            <span className="logo">
              <Image
                src="/logo.png"
                alt="REDDOX"
                width={28}
                height={28}
                className="logo-img"
                priority
              />
            </span>
            <span className="brand-name">
              RED<span className="brand-dox">DOX</span>
            </span>
          </a>
          <div className="links">
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#how">How It Works</a>
            <Link href="/blog">Blog</Link>
            <a href="#faq">FAQ</a>
            <a href="#contact">Contact</a>
          </div>
          <div className="cta">
            <Link href="/auth#signin" className="btn">
              Sign In
            </Link>
            <Link href="/auth#signup" className="btn r">
              Create Account
              <svg viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <button
              className="burger"
              aria-label="Menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <svg viewBox="0 0 24 24">
                {mobileOpen ? (
                  <path d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
        <div
          className={`mob ${mobileOpen ? "open" : ""}`}
          id="m"
          onClick={() => setMobileOpen(false)}
        >
          <div className="mob-links">
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#how">How It Works</a>
            <Link href="/blog">Blog</Link>
            <a href="#faq">FAQ</a>
            <a href="#contact">Contact</a>
          </div>
          <div className="mob-actions">
            <Link href="/auth#signin" className="btn">
              Sign In
            </Link>
            <Link href="/auth#signup" className="btn r">
              Create Account
              <svg viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero" id="home">
        <div className="bgfx">
          <b className="ray"></b>
          <b className="ray r2"></b>
          <i style={{ left: "6%", animationDelay: "-1s", animationDuration: "10s" }}></i>
          <i style={{ left: "14%", animationDelay: "-6s", animationDuration: "13s" }}></i>
          <i style={{ left: "23%", animationDelay: "-3s", animationDuration: "11s" }}></i>
          <i style={{ left: "33%", animationDelay: "-9s", animationDuration: "14s" }}></i>
          <i style={{ left: "44%", animationDelay: "-2s", animationDuration: "12s" }}></i>
          <i style={{ left: "54%", animationDelay: "-7s", animationDuration: "10s" }}></i>
          <i style={{ left: "63%", animationDelay: "-4s", animationDuration: "13s" }}></i>
          <i style={{ left: "72%", animationDelay: "-10s", animationDuration: "11s" }}></i>
          <i style={{ left: "81%", animationDelay: "-5s", animationDuration: "14s" }}></i>
          <i style={{ left: "90%", animationDelay: "-8s", animationDuration: "12s" }}></i>
          <i style={{ left: "97%", animationDelay: "-0s", animationDuration: "10s" }}></i>
        </div>
        <div className="w">
          <h1>
            <span className="hero-line">Less paperwork.</span>
            <span className="hero-line">
              More <em>shepherding</em>.
            </span>
          </h1>
          <p className="l">
            Bring member care, Sunday attendance, live usher headcounts, tithe and
            offering records, and ministry teams together in one calm workspace
            built for pastors and church workers.
          </p>
          <div className="hb">
            <Link href="/auth#signup" className="btn r big">
              Get Started
              <svg viewBox="0 0 24 24">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <Link href="/auth#signin" className="btn big">
              Sign In
            </Link>
          </div>
          <div className="hero-trust">
            <span className="hero-trust-item">
              <span className="trust-check-badge">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3.5 8.2 6.5 11.2 12.5 4.8" />
                </svg>
              </span>
              Zero training needed
            </span>
            <span className="hero-trust-item">
              <span className="trust-check-badge">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3.5 8.2 6.5 11.2 12.5 4.8" />
                </svg>
              </span>
              No credit card required
            </span>
            <span className="hero-trust-item">
              <span className="trust-check-badge">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3.5 8.2 6.5 11.2 12.5 4.8" />
                </svg>
              </span>
              Instant 3-minute setup
            </span>
          </div>

          <div className="dash" aria-label="REDDOX Live Portal Demo">
            <svg className="cur" id="cur" viewBox="0 0 24 24">
              <path
                d="M3 2l14 8-6 2-2 7z"
                fill="#fff"
                stroke="#222"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <span className="rip" id="rip"></span>

            {/* Topbar matching original REDDOX portal */}
            <div className="dt dash-header">
              <div className="dt-left">
                <div className="dt-dots">
                  <i className="dt-dot red"></i>
                  <i className="dt-dot yellow"></i>
                  <i className="dt-dot green"></i>
                </div>
                <div className="dash-ws-badge">
                  <span className="dash-ws-icon">GC</span>
                  <div className="dash-ws-info">
                    <span className="dash-ws-name">Grace Chapel</span>
                    <span className="dash-ws-role">ADMIN · MAIN BRANCH</span>
                  </div>
                  <svg className="dash-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 6l4 4 4-4" />
                  </svg>
                </div>
              </div>

              <div className="dash-srch-box">
                <svg className="dash-srch-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <span className="dash-srch-placeholder">Search members, attendance, events…</span>
                <kbd className="dash-kbd">⌘K</kbd>
              </div>

              <div className="dt-right">
                <div className="dash-icon-btn" title="Notifications">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  <span className="dash-notif-dot"></span>
                </div>
                <div className="dash-user-pill">
                  <span className="dash-user-avatar">BA</span>
                  <div className="dash-user-text">
                    <span className="dash-user-name">Sister Blessing</span>
                    <span className="dash-user-sub">Administrator</span>
                  </div>
                </div>
                <span id="rt" className="dash-rec-badge">REC 0:00</span>
              </div>
            </div>

            <div className="db">
              {/* Sidebar with REDDOX logo & portal nav icons */}
              <div className="sb">
                <header className="dash-sb-brand">
                  <span className="dash-sb-logo">
                    <Image
                      src="/logo.png"
                      alt="REDDOX"
                      width={22}
                      height={22}
                      className="logo-img"
                    />
                  </span>
                  <span className="dash-sb-brandname">RED<b>DOX</b></span>
                </header>

                <div className="on">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                  <span>Overview</span>
                </div>
                <div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <span>Members</span>
                  <b className="dash-sb-badge">248</b>
                </div>
                <div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                  <span>Attendance</span>
                </div>
                <div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1" />
                    <path d="M12 6v2m0 8v2" />
                  </svg>
                  <span>Giving</span>
                </div>
                <div>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>Services</span>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="mn">
                <div className="tb">
                  <div>
                    <b>Welcome back, Pastor</b>
                    <small>Here’s how Grace Chapel is doing today · Sunday Service</small>
                  </div>
                  <div className="dash-actions">
                    <span className="dash-pill-btn primary">+ Add Member</span>
                    <span className="dash-pill-btn secondary">Take Attendance</span>
                  </div>
                </div>

                {/* Subviews toggled by sidebar */}
                <div className="v" id="v1">
                  <div className="bx">
                    <div className="dash-bx-header">
                      <h4>Members Directory · Grace Chapel</h4>
                      <span className="dash-tag-count">248 Active</span>
                    </div>
                    <div className="rw mr">
                      <i>AO</i>
                      <div className="rw-meta">
                        <strong>Adaeze Okoye</strong>
                        <small>adaeze.okoye@email.com · 0803 234 5678</small>
                      </div>
                      <span className="dash-dept-pill">Choir</span>
                    </div>
                    <div className="rw mr">
                      <i>TB</i>
                      <div className="rw-meta">
                        <strong>Tunde Bakare</strong>
                        <small>tunde.bakare@email.com · 0805 876 5432</small>
                      </div>
                      <span className="dash-dept-pill">Ushering</span>
                    </div>
                    <div className="rw mr">
                      <i>GE</i>
                      <div className="rw-meta">
                        <strong>Grace Eze</strong>
                        <small>grace.eze@email.com · 0812 345 6789</small>
                      </div>
                      <span className="dash-dept-pill">Children</span>
                    </div>
                    <div className="rw mr">
                      <i>SA</i>
                      <div className="rw-meta">
                        <strong>Samuel Adeyemi</strong>
                        <small>samuel.adeyemi@email.com · 0708 901 2345</small>
                      </div>
                      <span className="dash-dept-pill">Media</span>
                    </div>
                  </div>
                </div>

                <div className="v" id="v2">
                  <div className="bx">
                    <div className="dash-bx-header">
                      <h4>Sunday Service Check-in · Roll Call</h4>
                      <span className="dash-tag-count">Live Session</span>
                    </div>
                    <div className="rw">
                      <i>AO</i>
                      <div className="rw-meta">
                        <strong>Adaeze Okoye</strong>
                        <small>Choir Unit · Checked in via QR</small>
                      </div>
                      <span className="tg on">Present</span>
                    </div>
                    <div className="rw">
                      <i>TB</i>
                      <div className="rw-meta">
                        <strong>Tunde Bakare</strong>
                        <small>Ushering Unit · Manual Roster</small>
                      </div>
                      <span className="tg on">Present</span>
                    </div>
                    <div className="rw">
                      <i>GE</i>
                      <div className="rw-meta">
                        <strong>Grace Eze</strong>
                        <small>Children Ministry · Excused</small>
                      </div>
                      <span className="tg off">Absent</span>
                    </div>
                    <div className="rw">
                      <i>SA</i>
                      <div className="rw-meta">
                        <strong>Samuel Adeyemi</strong>
                        <small>Media Unit · Self Check-in</small>
                      </div>
                      <span className="tg on">Present</span>
                    </div>
                  </div>
                </div>

                <div className="v" id="v3">
                  <div className="bx">
                    <div className="dash-bx-header">
                      <h4>Giving &amp; Treasury Ledger · This Month</h4>
                      <span className="dash-tag-count">Verified</span>
                    </div>
                    <div className="rw" id="gt">
                      <i>₦</i>
                      <div className="rw-meta">
                        <strong>Tithes &amp; Seed Offering</strong>
                        <small>28 member contributions received</small>
                      </div>
                      <span className="dash-amount">₦640,000</span>
                    </div>
                    <div className="rw">
                      <i>₦</i>
                      <div className="rw-meta">
                        <strong>Sunday General Offering</strong>
                        <small>4 service collections combined</small>
                      </div>
                      <span className="dash-amount">₦380,000</span>
                    </div>
                    <div className="rw">
                      <i>₦</i>
                      <div className="rw-meta">
                        <strong>Sanctuary Building Fund</strong>
                        <small>Pledges &amp; Bank Transfers</small>
                      </div>
                      <span className="dash-amount">₦230,000</span>
                    </div>
                  </div>
                </div>

                <div className="v" id="v4">
                  <div className="bx">
                    <div className="dash-bx-header">
                      <h4>Upcoming Services &amp; Events</h4>
                      <span className="dash-tag-count">Scheduled</span>
                    </div>
                    <div className="rw">
                      <i>25</i>
                      <div className="rw-meta">
                        <strong>Sunday Celebration Service</strong>
                        <small>Theme: Wonders of Grace · 9:00 AM</small>
                      </div>
                      <span className="dash-time">Main Hall</span>
                    </div>
                    <div className="rw ev">
                      <i>28</i>
                      <div className="rw-meta">
                        <strong>Midweek Communion &amp; Prayer</strong>
                        <small>Faith Clinic &amp; Study · 5:30 PM</small>
                      </div>
                      <span className="dash-time">Chapel</span>
                    </div>
                    <div className="rw">
                      <i>31</i>
                      <div className="rw-meta">
                        <strong>Youth Mega Fellowship Night</strong>
                        <small>Praise, Word &amp; Worship · 4:00 PM</small>
                      </div>
                      <span className="dash-time">Youth Hall</span>
                    </div>
                  </div>
                </div>

                {/* KPI Stat Cards */}
                <div className="st ov">
                  <div className="s u">
                    <div className="s-head">
                      <span className="s-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="16" height="16">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </span>
                      <span className="s-trend pos">↑ +12%</span>
                    </div>
                    <small>Total Members</small>
                    <b id="m1">248</b>
                    <span className="s-sub">Active congregation</span>
                  </div>
                  <div className="s">
                    <div className="s-head">
                      <span className="s-icon" style={{ background: "#e6f4ea", color: "#137333" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" width="16" height="16">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      <span className="s-trend pos">85% present</span>
                    </div>
                    <small>Sunday Attendance</small>
                    <b id="m2">0</b>
                    <span className="s-sub">Target: 180 worshippers</span>
                  </div>
                  <div className="s r">
                    <div className="s-head">
                      <span className="s-icon" style={{ background: "#fef7e0", color: "#b06000" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="16" height="16">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1" />
                          <path d="M12 6v2m0 8v2" />
                        </svg>
                      </span>
                      <span className="s-trend gold">This Month</span>
                    </div>
                    <small>Giving Recorded</small>
                    <b id="m3">₦0</b>
                    <span className="s-sub">Tithes &amp; offerings</span>
                  </div>
                  <div className="s">
                    <div className="s-head">
                      <span className="s-icon" style={{ background: "#f3e4e6", color: "#6d2a3c" }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="16" height="16">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="8.5" cy="7" r="4" />
                          <line x1="20" y1="8" x2="20" y2="14" />
                          <line x1="23" y1="11" x2="17" y2="11" />
                        </svg>
                      </span>
                      <span className="s-trend warn">2 Pending</span>
                    </div>
                    <small>First-Timers</small>
                    <b id="m4">0</b>
                    <span className="s-sub">Follow-up scheduled</span>
                  </div>
                </div>

                {/* 2-Column Section: Attendance Chart & Live Stream */}
                <div className="pn ov">
                  <div className="bx">
                    <div className="dash-bx-header">
                      <h4>Attendance summary</h4>
                      <span className="dash-tag-count">Target: 200</span>
                    </div>
                    <div className="ch" id="ch"></div>
                    <div className="cl">
                      <span>Oct 10</span>
                      <span>Oct 17</span>
                      <span>Oct 24</span>
                      <span>Nov 01</span>
                      <span>Today</span>
                    </div>
                  </div>
                  <div className="bx">
                    <div className="dash-bx-header">
                      <h4>This Sunday · Live Stream</h4>
                      <span className="dash-tag-count" style={{ color: "#137333", background: "#e6f4ea" }}>● Live Feed</span>
                    </div>
                    <div className="fd" id="fd"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Moving Details Banner under Hero */}
      <div className="rolling-marquee-container" aria-label="Moving feature highlights">
        <div className="rolling-marquee-track">
          {[1, 2].map((group) => (
            <React.Fragment key={group}>
              <div className="rolling-marquee-item">
                <span className="rolling-marquee-star">✦</span>
                <span>Instant Sunday Check-In Under 3 Seconds</span>
              </div>
              <div className="rolling-marquee-item">
                <span className="rolling-marquee-star">✦</span>
                <span>Automated Tithes, Envelopes &amp; Online Giving</span>
              </div>
              <div className="rolling-marquee-item">
                <span className="rolling-marquee-star">✦</span>
                <span>Role-Based Security for Pastors &amp; Ushers</span>
              </div>
              <div className="rolling-marquee-item">
                <span className="rolling-marquee-star">✦</span>
                <span>100% Cloud-Backed &amp; Mobile-Ready</span>
              </div>
              <div className="rolling-marquee-item">
                <span className="rolling-marquee-star">✦</span>
                <span>First-Timer Automated Welcome &amp; Follow-Up</span>
              </div>
              <div className="rolling-marquee-item">
                <span className="rolling-marquee-star">✦</span>
                <span>Zero Installation — Runs in Any Browser</span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Problem Section */}
      <section id="problem">
        <div className="w">
          <h2 className="rv">Administration made simple</h2>
          <p className="sub rv">
            Most churches lose valuable hours to notebooks, group chats and spreadsheets. Here is
            what that costs your ministry.
          </p>
          <div className="g">
            <div className="c rv" style={{ "--d": "0ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6M8 13h8M8 17h5" />
                </svg>
              </div>
              <h3>Scattered records</h3>
              <p>
                Member details live in notebooks, phones and spreadsheets, and
                nobody has the full picture.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "90ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="m17 8 5 5M22 8l-5 5" />
                </svg>
              </div>
              <h3>First-timers slip away</h3>
              <p>
                Without a simple follow-up, new visitors come once and are never
                contactated again.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "180ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v10M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.7 2.5 1.8c0 2.4-5 1.4-5 3.9 0 1.1 1 1.8 2.5 1.8s2.5-.5 2.5-1.5" />
                </svg>
              </div>
              <h3>Giving is hard to track</h3>
              <p>
                Tithes and offerings get written down in different places and
                rarely add up at month end.
              </p>
            </div>
          </div>
          <p
            className="rv"
            style={{
              textAlign: "center",
              margin: "32px auto 0",
              fontWeight: 600,
              maxWidth: "560px",
            }}
          >
            REDDOX puts every member, QR check-in, offering, and leadership record in one place.
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section className="alt" id="features">
        <div className="w">
          <h2 className="rv">Everything your church needs</h2>
          <p className="sub rv">
            Built for pastors, ushers, treasurers, and ministry leads — from Sunday QR check-in to Church Memory.
          </p>
          <div className="g">
            <div className="c rv" style={{ "--d": "0ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3>Member Directory &amp; Import</h3>
              <p>
                Organize profiles, departments, and contacts, or upload your existing Excel, CSV, or PDF roster during setup.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "90ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M22 4 12 14.01l-3-3" />
                </svg>
              </div>
              <h3>Live QR Entrance Check-In</h3>
              <p>
                Generate a service QR code so worshippers and visitors check in from any phone and sync live to your dashboard.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "180ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
                </svg>
              </div>
              <h3>Tithes, Giving &amp; Slip Ledger</h3>
              <p>
                Record tithes, offerings, and expenses with bank transfer slip attachments and clear monthly summaries.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "270ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </div>
              <h3>First-Timers &amp; 5-Day Follow-Up</h3>
              <p>
                Capture visitor details, birthdays, and prayer notes, send WhatsApp welcomes, and convert guests into members.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "360ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h3>Scoped Staff Workspaces</h3>
              <p>
                Invite ushers, treasurers, media leads, and pastors via WhatsApp links with access limited to their assigned tools.
              </p>
            </div>
            <div className="c rv" style={{ "--d": "450ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13zM8 7h8M8 11h8" />
                </svg>
              </div>
              <h3>Church Memory &amp; Handovers</h3>
              <p>
                Preserve meeting minutes, tracked decisions, church timeline milestones, SOP documents, and Saturday weekly reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how">
        <div className="w">
          <h2 className="rv">Up and running in minutes</h2>
          <p className="sub rv">
            No training needed. If you can send a message, you can use it.
          </p>
          <div className="tl rv">
            <i className="fill"></i>
            <div className="step" style={{ "--k": 0 } as React.CSSProperties}>
              <div className="num">1</div>
              <h3>Create your account</h3>
              <p>Sign up and set up your church profile and departments.</p>
            </div>
            <div className="step" style={{ "--k": 1 } as React.CSSProperties}>
              <div className="num">2</div>
              <h3>Add your members</h3>
              <p>Add people one by one or invite them to join themselves.</p>
            </div>
            <div className="step" style={{ "--k": 2 } as React.CSSProperties}>
              <div className="num">3</div>
              <h3>Manage with ease</h3>
              <p>
                Track attendance, record giving and plan events from one
                dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section id="security">
        <div className="w">
          <h2 className="rv">Security you can trust</h2>
          <p className="sub rv">
            Your congregation trusts you with their details. We treat that seriously.
          </p>
          <div className="g">
            <div className="c rv" style={{ "--d": "0ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>
              <h3>Role-based access</h3>
              <p>Admins, leaders and members each see only what they should.</p>
            </div>
            <div className="c rv" style={{ "--d": "90ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h3>Encrypted data</h3>
              <p>Information is encrypted in transit and at rest.</p>
            </div>
            <div className="c rv" style={{ "--d": "180ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <path d="M18 10a6 6 0 0 0-11.7-1.5A4.5 4.5 0 0 0 6.5 18H18a4 4 0 0 0 0-8z" />
                </svg>
              </div>
              <h3>Regular backups</h3>
              <p>Your records are backed up so nothing is lost.</p>
            </div>
            <div className="c rv" style={{ "--d": "270ms" } as React.CSSProperties}>
              <div className="ic">
                <svg viewBox="0 0 24 24">
                  <ellipse cx="12" cy="5" rx="8" ry="3" />
                  <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
                </svg>
              </div>
              <h3>You own your data</h3>
              <p>Export your member and giving records whenever you want.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Animated FAQ Section */}
      <section className="alt" id="faq">
        <div className="w">
          <h2 className="rv">Questions, answered</h2>
          <p className="sub rv">Can&rsquo;t find what you need? Search below or reach out directly.</p>
          <AnimatedFAQ />
        </div>
      </section>

      {/* Final Call To Action */}
      <section>
        <div className="w">
          <div className="cta2 rv">
            <h2>Ready to shepherd with clarity?</h2>
            <p>
              Create your free account in minutes and bring your whole church into
              one place.
            </p>
            <div className="hb">
              <Link href="/auth#signup" className="btn r big">
                Create Account
                <svg viewBox="0 0 24 24">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <Link href="/auth#signin" className="btn big">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact">
        <div className="w">
          <div className="fg">
            <div>
              <div
                className="brand"
                style={{ marginBottom: "10px", color: "var(--tx)" }}
              >
                <span className="logo">
                  <Image
                    src="/logo.png"
                    alt="REDDOX"
                    width={28}
                    height={28}
                    className="logo-img"
                  />
                </span>
                <span className="brand-name">
                  RED<span className="brand-dox">DOX</span>
                </span>
              </div>
              <p style={{ margin: 0, maxWidth: "320px" }}>
                Church operations, reimagined. Simple tools for churches to care for people, track attendance and
                manage giving.
              </p>
            </div>
            <div>
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#how">How It Works</a>
              <a href="#security">Security</a>
              <Link href="/blog">Blog</Link>
            </div>
            <div>
              <h4>Support</h4>
              <a href="#faq">FAQ</a>
              <a href="#contact">Contact us</a>
            </div>
            <div>
              <h4>Account</h4>
              <Link href="/auth#signin">Sign In</Link>
              <Link href="/auth#signup">Create Account</Link>
            </div>
          </div>
          <div className="fb">
            <span>&copy; 2026 REDDOX. All rights reserved.</span>
            <span>Church operations, reimagined</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
