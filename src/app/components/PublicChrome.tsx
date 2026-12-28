"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

/**
 * Shared public navigation bar matching the REDDOX marketing homepage.
 */
export function PublicSiteNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav>
      <div className="w nb">
        <Link href="/" className="brand">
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
        </Link>
        <div className="links">
          <Link href="/">Home</Link>
          <Link href="/#features">Features</Link>
          <Link href="/#how">How It Works</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/#faq">FAQ</Link>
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
            type="button"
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
        onClick={() => setMobileOpen(false)}
      >
        <div className="mob-links">
          <Link href="/">Home</Link>
          <Link href="/#features">Features</Link>
          <Link href="/#how">How It Works</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/#faq">FAQ</Link>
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
  );
}

/**
 * Shared public footer matching the REDDOX marketing homepage (with Blog link).
 */
export function PublicSiteFooter() {
  return (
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
              Church operations, reimagined. Simple tools for churches to care
              for people, track attendance and manage giving.
            </p>
          </div>
          <div>
            <h4>Product</h4>
            <Link href="/#features">Features</Link>
            <Link href="/#how">How It Works</Link>
            <Link href="/#security">Security</Link>
            <Link href="/blog">Blog</Link>
          </div>
          <div>
            <h4>Support</h4>
            <Link href="/#faq">FAQ</Link>
            <Link href="/#contact">Contact us</Link>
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
  );
}
