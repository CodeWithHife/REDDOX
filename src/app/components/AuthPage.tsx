"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, clearReddoxLocalStorage } from "@/context/AuthContext";
import { createClient } from "@/utils/supabase/client";
import "../auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_EXPIRY_SECONDS = 5 * 60;
const RESEND_COOLDOWN_SECONDS = 60;
const STRENGTH_LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];
const STRENGTH_COLORS = ["#b3261e", "#b3261e", "#d9902f", "#b8862d", "#6d2a3c"];

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function OtpSixDigitInput({
  value,
  onChange,
  hasError,
  disabled,
  idPrefix,
}: {
  value: string;
  onChange: (next: string) => void;
  hasError?: boolean;
  disabled?: boolean;
  idPrefix: string;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const updateDigit = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = digits.map((d, i) => (i === index ? "" : d)).join("");
      onChange(next);
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length - 1, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    onChange(nextDigits.join(""));
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  return (
    <div className="fs-otp-grid" role="group" aria-label="6-digit verification code">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          id={`${idPrefix}-${idx}`}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          value={digit}
          className={`fs-otp-cell ${hasError ? "has-error" : ""}`}
          aria-label={`Digit ${idx + 1} of 6`}
          onChange={(e) => updateDigit(idx, e.target.value)}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            if (!text) return;
            e.preventDefault();
            onChange(text);
            const focusIdx = Math.min(text.length - 1, 5);
            inputRefs.current[focusIdx]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[idx] && idx > 0) {
              inputRefs.current[idx - 1]?.focus();
            } else if (e.key === "ArrowLeft" && idx > 0) {
              e.preventDefault();
              inputRefs.current[idx - 1]?.focus();
            } else if (e.key === "ArrowRight" && idx < 5) {
              e.preventDefault();
              inputRefs.current[idx + 1]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}

function getMailClientUrl(email: string): { url: string; label: string } {
  const domain = (email.split("@")[1] || "").trim().toLowerCase();
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return { url: "https://mail.google.com/", label: "Open Gmail" };
  }
  if (domain.startsWith("yahoo.")) {
    return { url: "https://mail.yahoo.com/", label: "Open Yahoo Mail" };
  }
  if (domain === "outlook.com" || domain === "hotmail.com" || domain === "live.com" || domain === "msn.com") {
    return { url: "https://outlook.live.com/mail/", label: "Open Outlook" };
  }
  if (domain === "icloud.com" || domain === "me.com" || domain === "mac.com") {
    return { url: "https://www.icloud.com/mail", label: "Open iCloud Mail" };
  }
  return { url: "mailto:", label: "Open Mail" };
}

function getPasswordChecks(p: string) {
  return [
    { key: "len", label: "8+ chars", met: p.length >= 8 },
    { key: "lower", label: "Small letter (a-z)", met: /[a-z]/.test(p) },
    { key: "upper", label: "Capital letter (A-Z)", met: /[A-Z]/.test(p) },
    { key: "num", label: "Number (0-9)", met: /\d/.test(p) },
    { key: "sym", label: "Symbol (!@#$)", met: /[^A-Za-z0-9]/.test(p) },
  ];
}

function getPasswordValidationError(p: string): string | null {
  const missing = getPasswordChecks(p)
    .filter((c) => !c.met)
    .map((c) => c.label);
  if (missing.length === 0) return null;
  return `Password must include: ${missing.join(", ")}.`;
}

function PasswordRequirements({ password }: { password: string }) {
  const checks = getPasswordChecks(password);
  const missing = checks.filter((c) => !c.met).map((c) => c.label);

  return (
    <div>
      <div className="fs-pw-rules" aria-label="Password requirements">
        {checks.map((item) => (
          <span
            key={item.key}
            className={`fs-pw-rule ${item.met ? "is-met" : ""}`}
          >
            <span aria-hidden="true">{item.met ? "✓" : "○"}</span>
            <span>{item.label}</span>
          </span>
        ))}
      </div>
      {password.length > 0 && (
        <div
          role="alert"
          className={`fs-pw-alert ${missing.length === 0 ? "is-ok" : ""}`}
        >
          {missing.length === 0
            ? "✓ Password meets all requirements."
            : `Missing: ${missing.join(", ")}`}
        </div>
      )}
    </div>
  );
}

function scorePassword(p: string) {
  const metCount = getPasswordChecks(p).filter((c) => c.met).length;
  if (p.length < 8) return Math.min(metCount, 1);
  return Math.min(4, Math.max(1, metCount - 1));
}

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "update-password">("signin");
  const [toastMsg, setToastMsg] = useState("");

  // Sign In State
  const [signinEmail, setSigninEmail] = useState("");
  const [signinPassword, setSigninPassword] = useState("");
  const [showSigninPassword, setShowSigninPassword] = useState(false);
  const [signinErrors, setSigninErrors] = useState<{ email?: string; password?: string }>({});

  // Sign Up State
  const [churchName, setChurchName] = useState("");
  const [pastorFullName, setPastorFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupErrors, setSignupErrors] = useState<{
    church?: string;
    fullName?: string;
    email?: string;
    password?: string;
    confirm?: string;
    terms?: string;
  }>({});

  // Forgot Password / 6-Digit Recovery Code State
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState("");
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryExpiresIn, setRecoveryExpiresIn] = useState(0);
  const [recoveryCooldown, setRecoveryCooldown] = useState(0);

  // Update Password (Recovery Completion) State
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [updatePasswordError, setUpdatePasswordError] = useState("");
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  // Sign-Up 6-Digit Email Verification State
  const [isLoading, setIsLoading] = useState(false);
  const [signupVerifyState, setSignupVerifyState] = useState<{
    email: string;
    churchName: string;
  } | null>(null);
  const [signupOtpCode, setSignupOtpCode] = useState("");
  const [signupOtpError, setSignupOtpError] = useState("");
  const [signupOtpExpiresIn, setSignupOtpExpiresIn] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [unconfirmedSigninEmail, setUnconfirmedSigninEmail] = useState<string | null>(null);

  // Live 1-second countdown for 5-minute OTP expiration and resend cooldowns
  useEffect(() => {
    if (
      signupOtpExpiresIn <= 0 &&
      resendCooldown <= 0 &&
      recoveryExpiresIn <= 0 &&
      recoveryCooldown <= 0
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setSignupOtpExpiresIn((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
      setRecoveryExpiresIn((s) => (s > 0 ? s - 1 : 0));
      setRecoveryCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [signupOtpExpiresIn, resendCooldown, recoveryExpiresIn, recoveryCooldown]);

  // Sync mode with URL hash or query params
  useEffect(() => {
    const qMode = searchParams.get("mode");
    const qError = searchParams.get("error");
    const hash = window.location.hash;

    if (qError === "verification-failed") {
      setToastMsg("Verification or reset link expired/invalid. Please request a fresh link.");
    }

    if (qMode === "update-password" || hash.includes("type=recovery")) {
      setMode("update-password");
      document.title = "REDDOX – Set New Password";
    } else if (qMode === "signup" || hash === "#signup") {
      setMode("signup");
      document.title = "REDDOX – Create Account";
    } else if (qMode === "forgot" || hash === "#forgot") {
      setMode("forgot");
      document.title = "REDDOX – Reset Password";
    } else {
      setMode("signin");
      document.title = "REDDOX – Sign In";
    }

    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update-password");
        document.title = "REDDOX – Set New Password";
      }
    });

    const handleHash = () => {
      if (window.location.hash === "#signup") {
        setMode("signup");
        document.title = "REDDOX – Create Account";
      } else if (window.location.hash === "#forgot") {
        setMode("forgot");
        document.title = "REDDOX – Reset Password";
      } else if (window.location.hash === "#signin") {
        setMode("signin");
        document.title = "REDDOX – Sign In";
      }
    };

    window.addEventListener("hashchange", handleHash);
    return () => {
      window.removeEventListener("hashchange", handleHash);
      subscription.unsubscribe();
    };
  }, [searchParams]);

  const switchMode = (newMode: "signin" | "signup" | "forgot" | "update-password") => {
    setMode(newMode);
    setToastMsg("");
    setSigninErrors({});
    setSignupErrors({});
    setForgotError("");
    setForgotSent(false);
    setRecoveryCode("");
    setRecoveryNewPassword("");
    setRecoveryConfirmPassword("");
    setRecoveryError("");
    setRecoveryExpiresIn(0);
    setRecoveryCooldown(0);
    setUpdatePasswordError("");
    setPasswordUpdated(false);
    setSignupVerifyState(null);
    setSignupOtpCode("");
    setSignupOtpError("");
    setSignupOtpExpiresIn(0);
    setResendCooldown(0);
    setResendMessage("");
    setUnconfirmedSigninEmail(null);

    const titleMap = {
      signin: "REDDOX – Sign In",
      signup: "REDDOX – Create Account",
      forgot: "REDDOX – Reset Password",
      "update-password": "REDDOX – Set New Password",
    };
    document.title = titleMap[newMode];
    window.history.replaceState(null, "", `#${newMode}`);
  };

  // Sign In Submit (Supabase Email/Password Auth)
  const handleSigninSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { email?: string; password?: string } = {};

    if (!EMAIL_REGEX.test(signinEmail.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!signinPassword) {
      errors.password = "Please enter your password.";
    }

    if (Object.keys(errors).length > 0) {
      setSigninErrors(errors);
      return;
    }

    setSigninErrors({});
    setToastMsg("");
    setUnconfirmedSigninEmail(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const normalizedEmail = signinEmail.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: signinPassword,
      });

      if (error) {
        setIsLoading(false);
        const msg = error.message || "Unable to sign in.";
        if (/not confirmed|confirm your email|email not verified/i.test(msg)) {
          setUnconfirmedSigninEmail(normalizedEmail);
          setSigninErrors({
            email: "Your email is not verified yet. Enter the 6-digit verification code or request a new code below.",
          });
        } else if (/invalid login credentials|invalid/i.test(msg)) {
          setSigninErrors({
            password: "Invalid email or password. Please check your credentials and try again.",
          });
        } else {
          setToastMsg(msg);
        }
        return;
      }

      if (typeof window !== "undefined") {
        clearReddoxLocalStorage();
        localStorage.setItem("reddox_portal_boot", "1");
      }

      await refreshUser();
      setIsLoading(false);

      const { data: profile } = await supabase
        .from("profiles")
        .select("church_id,onboarding_completed")
        .eq("id", data.user.id)
        .maybeSingle();

      const onboardingComplete =
        profile?.onboarding_completed === true && Boolean(profile?.church_id);

      window.location.assign(onboardingComplete ? "/dashboard" : "/onboarding");
    } catch {
      setIsLoading(false);
      setToastMsg("Network error while signing in. Please try again.");
    }
  };

  // Sign Up Submit (Supabase Email Verification Flow)
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: {
      church?: string;
      fullName?: string;
      email?: string;
      password?: string;
      confirm?: string;
      terms?: string;
    } = {};

    if (churchName.trim().length < 2) {
      errors.church = "Please enter your church name (min 2 characters).";
    }
    if (pastorFullName.trim().length < 2) {
      errors.fullName = "Please enter your full name (e.g. Pastor Tosin Adewale).";
    }
    if (!EMAIL_REGEX.test(signupEmail.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    const signupPwdErr = getPasswordValidationError(signupPassword);
    if (signupPwdErr) {
      errors.password = signupPwdErr;
    }
    if (!confirmPassword) {
      errors.confirm = "Please confirm your password.";
    } else if (confirmPassword !== signupPassword) {
      errors.confirm = "Passwords do not match.";
    }
    if (!termsAccepted) {
      errors.terms = "Please accept the Terms of Service & Privacy Policy to continue.";
    }

    if (Object.keys(errors).length > 0) {
      setSignupErrors(errors);
      setToastMsg(
        errors.password ||
          errors.confirm ||
          errors.email ||
          errors.church ||
          errors.fullName ||
          errors.terms ||
          "Please fix the highlighted fields."
      );
      return;
    }

    setSignupErrors({});
    setToastMsg("");
    setIsLoading(true);

    try {
      const supabase = createClient();
      const trimmedChurch = churchName.trim();
      const trimmedEmail = signupEmail.trim().toLowerCase();
      const pastorName = pastorFullName.trim() || "Pastor " + (trimmedChurch.split(" ")[0] || "Admin");

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: signupPassword,
        options: {
          data: {
            church_name: trimmedChurch,
            full_name: pastorName,
          },
        },
      });

      if (error) {
        setIsLoading(false);
        const msg = error.message || "Unable to create account.";
        if (/already registered|already exists/i.test(msg)) {
          setSignupErrors({ email: "An account with this email already exists. Please sign in instead." });
        } else {
          setToastMsg(msg);
        }
        return;
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setIsLoading(false);
        setSignupErrors({
          email: "An account with this email already exists. Please sign in instead.",
        });
        return;
      }

      if (typeof window !== "undefined") {
        clearReddoxLocalStorage();
        localStorage.setItem(
          "reddox_pending_signup",
          JSON.stringify({
            churchName: trimmedChurch,
            email: trimmedEmail,
            pastorName,
          })
        );
      }

      setIsLoading(false);

      if (data.session) {
        await refreshUser();
        window.location.assign("/onboarding");
      } else {
        setSignupOtpCode("");
        setSignupOtpError("");
        setResendMessage("");
        setSignupOtpExpiresIn(OTP_EXPIRY_SECONDS);
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setSignupVerifyState({
          email: trimmedEmail,
          churchName: trimmedChurch,
        });
      }
    } catch {
      setIsLoading(false);
      setToastMsg("Network error while creating your account. Please try again.");
    }
  };

  const handleOpenSignupOtpFromSignin = async (targetEmail: string) => {
    setIsLoading(true);
    setResendMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: targetEmail,
      });
      setIsLoading(false);
      if (error) {
        setToastMsg(error.message || "Could not send verification code.");
        return;
      }
      setUnconfirmedSigninEmail(null);
      setSignupOtpCode("");
      setSignupOtpError("");
      setSignupOtpExpiresIn(OTP_EXPIRY_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setSignupVerifyState({
        email: targetEmail,
        churchName: "Your church workspace",
      });
    } catch {
      setIsLoading(false);
      setToastMsg("Network error sending verification code.");
    }
  };

  const verifySignupCode = async (rawCode: string) => {
    if (!signupVerifyState || isLoading) return;

    const cleanCode = rawCode.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setSignupOtpError("Please enter the full 6-digit verification code.");
      return;
    }

    if (signupOtpExpiresIn <= 0) {
      setSignupOtpError("This verification code has expired after 5 minutes. Please click \"Resend code\" to get a new one.");
      return;
    }

    setSignupOtpError("");
    setResendMessage("");
    setIsLoading(true);

    try {
      const supabase = createClient();
      const normalizedEmail = signupVerifyState.email.trim().toLowerCase();

      let verifyRes = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: cleanCode,
        type: "signup",
      });

      if (verifyRes.error || !verifyRes.data.session) {
        const emailOtpFallback = await supabase.auth.verifyOtp({
          email: normalizedEmail,
          token: cleanCode,
          type: "email",
        });
        if (!emailOtpFallback.error && emailOtpFallback.data.session) {
          verifyRes = emailOtpFallback;
        }
      }

      if (verifyRes.error) {
        setIsLoading(false);
        const msg = verifyRes.error.message || "Invalid or expired verification code.";
        if (/expired|invalid|token/i.test(msg)) {
          setSignupOtpError(
            "Invalid or expired 6-digit code. Codes expire after 5 minutes — please check the code or click Resend code."
          );
        } else {
          setSignupOtpError(msg);
        }
        return;
      }

      const activeSession =
        verifyRes.data.session ||
        (await supabase.auth.getSession()).data.session;

      if (!activeSession) {
        setIsLoading(false);
        setSignupOtpError(
          "Code verified, but session could not be established. Please request a fresh code or try signing in."
        );
        return;
      }

      await supabase.auth.setSession({
        access_token: activeSession.access_token,
        refresh_token: activeSession.refresh_token,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem("reddox_portal_boot", "1");
      }

      await refreshUser();

      const { data: profile } = await supabase
        .from("profiles")
        .select("church_id,onboarding_completed")
        .eq("id", activeSession.user.id)
        .maybeSingle();

      const onboardingComplete =
        profile?.onboarding_completed === true && Boolean(profile?.church_id);

      window.location.assign(onboardingComplete ? "/dashboard" : "/onboarding");
    } catch {
      setIsLoading(false);
      setSignupOtpError("Network error while verifying your code. Please try again.");
    }
  };

  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifySignupCode(signupOtpCode);
  };

  const handlePasteSignupCode = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      const clean = clip.replace(/\D/g, "").slice(0, 6);
      if (!clean) {
        setSignupOtpError("No 6-digit code found in your clipboard. Copy the code from your email and try again.");
        return;
      }
      setSignupOtpCode(clean);
      setSignupOtpError("");
      if (clean.length === 6) {
        void verifySignupCode(clean);
      }
    } catch {
      setSignupOtpError("Tap the first box and paste your 6-digit code directly.");
    }
  };

  const handleResendConfirmation = async () => {
    const emailTarget = signupVerifyState?.email;
    if (!emailTarget || resendBusy || resendCooldown > 0) return;

    setResendBusy(true);
    setResendMessage("");
    setSignupOtpError("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: emailTarget,
      });

      if (error) {
        setSignupOtpError(error.message || "Could not resend verification code.");
      } else {
        setSignupOtpCode("");
        setSignupOtpExpiresIn(OTP_EXPIRY_SECONDS);
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setResendMessage("A fresh 6-digit code has been sent. It expires in 5 minutes.");
      }
    } catch {
      setSignupOtpError("Could not resend the verification code. Please try again.");
    } finally {
      setResendBusy(false);
    }
  };

  // Forgot Password Submit -> Send 6-Digit Recovery Code
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setForgotError("Please enter a valid registered email address.");
      return;
    }

    setForgotError("");
    setRecoveryError("");
    setResendMessage("");
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
      setIsLoading(false);
      if (error) {
        setForgotError(error.message || "Could not send recovery code.");
        return;
      }
      setRecoveryCode("");
      setRecoveryNewPassword("");
      setRecoveryConfirmPassword("");
      setRecoveryExpiresIn(OTP_EXPIRY_SECONDS);
      setRecoveryCooldown(RESEND_COOLDOWN_SECONDS);
      setForgotSent(true);
    } catch {
      setIsLoading(false);
      setForgotError("Network error while sending recovery code.");
    }
  };

  const handleResendRecoveryCode = async () => {
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (!normalizedEmail || resendBusy || recoveryCooldown > 0) return;

    setResendBusy(true);
    setRecoveryError("");
    setResendMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
      if (error) {
        setRecoveryError(error.message || "Could not resend recovery code.");
      } else {
        setRecoveryCode("");
        setRecoveryExpiresIn(OTP_EXPIRY_SECONDS);
        setRecoveryCooldown(RESEND_COOLDOWN_SECONDS);
        setResendMessage("A new 6-digit recovery code has been sent. It expires in 5 minutes.");
      }
    } catch {
      setRecoveryError("Network error while resending recovery code.");
    } finally {
      setResendBusy(false);
    }
  };

  // Verify 6-Digit Recovery Code + Immediately Update Password
  const handleVerifyRecoveryAndUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = recoveryCode.replace(/\D/g, "");
    const normalizedEmail = forgotEmail.trim().toLowerCase();

    if (cleanCode.length !== 6) {
      setRecoveryError("Please enter the full 6-digit recovery code.");
      return;
    }
    if (recoveryExpiresIn <= 0) {
      setRecoveryError("This recovery code has expired after 5 minutes. Please request a new code.");
      return;
    }
    const recPwdErr = getPasswordValidationError(recoveryNewPassword);
    if (recPwdErr) {
      setRecoveryError(recPwdErr);
      return;
    }
    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setRecoveryError("Passwords do not match.");
      return;
    }

    setRecoveryError("");
    setResendMessage("");
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: cleanCode,
        type: "recovery",
      });

      if (verifyError) {
        setIsLoading(false);
        const msg = verifyError.message || "Invalid or expired recovery code.";
        if (/expired|invalid|token/i.test(msg)) {
          setRecoveryError(
            "Invalid or expired 6-digit recovery code. Codes expire after 5 minutes — please check the code or resend a new one."
          );
        } else {
          setRecoveryError(msg);
        }
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: recoveryNewPassword,
      });

      if (updateError) {
        setIsLoading(false);
        setRecoveryError(updateError.message || "Could not update your password. Please try again.");
        return;
      }

      await refreshUser();
      setIsLoading(false);
      setPasswordUpdated(true);
    } catch {
      setIsLoading(false);
      setRecoveryError("Network error while updating your password. Please try again.");
    }
  };

  const handleUpdatePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const updPwdErr = getPasswordValidationError(newPassword);
    if (updPwdErr) {
      setUpdatePasswordError(updPwdErr);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setUpdatePasswordError("Passwords do not match.");
      return;
    }
    setUpdatePasswordError("");
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      setIsLoading(false);
      if (error) {
        setUpdatePasswordError(error.message || "Could not update password. Your reset link may have expired.");
        return;
      }
      setPasswordUpdated(true);
    } catch {
      setIsLoading(false);
      setUpdatePasswordError("Network error while saving your new password.");
    }
  };

  // Password calculations
  const pwdScore = scorePassword(signupPassword);
  const passwordsMatch = confirmPassword.length > 0 && confirmPassword === signupPassword;

  return (
    <div className="fs-auth">
      {/* =========================================================
          LEFT COLUMN: BRANDED HERO PANEL (Desktop only)
          Removed on mobile via CSS (display: none !important)
          ========================================================= */}
      <aside className="fs-hero" aria-hidden="true">
        {/* Animated aura rings */}
        <div className="fs-hero-rings">
          <div className="fs-hero-ring" />
          <div className="fs-hero-ring" />
          <div className="fs-hero-ring" />
        </div>

        {/* Ambient floating glowing light orbs */}
        <div className="fs-hero-glow1" />
        <div className="fs-hero-glow2" />

        {/* Hero Top Logo & REDDOX Brand */}
        <div className="fs-hero-content">
          <Link href="/" className="fs-hero-brand">
            <span className="fs-brand-logo-box">
              <Image
                src="/logo.png"
                alt="REDDOX Logo"
                width={36}
                height={36}
                className="logo-img"
                priority
              />
            </span>
            <div>
              <div className="fs-hero-name">
                RED<span className="fs-hero-dox">DOX</span>
              </div>
              <div className="fs-hero-tag">Church Operations, Reimagined</div>
            </div>
          </Link>
        </div>

        {/* Hero Middle Content (Adaptive to Mode) */}
        <div className="fs-hero-body">
          <div className="fs-hero-badge">
            <span>✦</span>
            <span>All-in-one ministry platform</span>
          </div>

          {mode === "signin" ? (
            <div className="fs-fade-in" key="hero-signin">
              <h1 className="fs-hero-title">
                Welcome back to your church workspace.
              </h1>
              <p className="fs-hero-desc">
                Everything your pastoral team, ushers, and church members need to
                track services, care for souls, and steward giving with complete clarity.
              </p>
              <ul className="fs-hero-list">
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Live QR entrance check-in &amp; first-timer harvest tracking</span>
                </li>
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Tithes, offerings &amp; bank transfer slip verification</span>
                </li>
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Church Memory archive for minutes, decisions &amp; handovers</span>
                </li>
              </ul>
            </div>
          ) : mode === "signup" ? (
            <div className="fs-fade-in" key="hero-signup">
              <h1 className="fs-hero-title">
                Bring your whole church together.
              </h1>
              <p className="fs-hero-desc">
                Set up in under two minutes. Start free with zero card required.
                Built specifically for pastors, administrators, and growing congregations.
              </p>
              <ul className="fs-hero-list">
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Track members, converts, and weekly service growth</span>
                </li>
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Record tithes, special pledges & accounting exports</span>
                </li>
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Role-based access for pastors, treasurers & ministry leaders</span>
                </li>
              </ul>
            </div>
          ) : (
            <div className="fs-fade-in" key="hero-forgot">
              <h1 className="fs-hero-title">
                Secure account recovery.
              </h1>
              <p className="fs-hero-desc">
                We'll help you regain access to your REDDOX ministry dashboard safely
                and quickly.
              </p>
              <ul className="fs-hero-list">
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>6-digit verification code sent instantly (5-min expiry)</span>
                </li>
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>Protected by industry-standard encryption</span>
                </li>
                <li className="fs-hero-item">
                  <span className="fs-hero-icon">
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 4 4 10-10" />
                    </svg>
                  </span>
                  <span>No data loss, everything preserved safely</span>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Hero Footer */}
        <div className="fs-hero-foot">
          <span>&copy; 2026 REDDOX. All rights reserved.</span>
          <span>Encrypted Ministry Workspace</span>
        </div>
      </aside>

      {/* =========================================================
          RIGHT COLUMN: FULL-SCREEN FORM PANEL (Gum to screen)
          ========================================================= */}
      <main className="fs-form-panel">
        {/* Soft background radial lighting */}
        <div className="fs-form-orb1" />
        <div className="fs-form-orb2" />

        {/* Form Top Navigation Bar */}
        <nav className="fs-form-top">
          <div className="fs-top-row">
            {/* Mobile brand (shown only on mobile when side panel is hidden) */}
            <Link href="/" className="fs-mobile-brand">
              <span className="fs-mobile-brand-box">
                <Image
                  src="/logo.png"
                  alt="REDDOX"
                  width={28}
                  height={28}
                  className="logo-img"
                  priority
                />
              </span>
              <span className="fs-mobile-title">
                RED<span className="fs-mobile-dox">DOX</span>
              </span>
            </Link>

            {/* Back to Home Link */}
            <Link href="/" className="fs-back-btn">
              <span>&larr;</span> Back to Home
            </Link>
          </div>

          {/* Pill Switcher between Sign In & Create Account */}
          {mode !== "forgot" && (
            <div className="fs-switch-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                className={`fs-tab-btn ${mode === "signin" ? "active" : ""}`}
                onClick={() => switchMode("signin")}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={`fs-tab-btn ${mode === "signup" ? "active" : ""}`}
                onClick={() => switchMode("signup")}
              >
                Create Account
              </button>
            </div>
          )}
        </nav>

        {/* Centered Card Form Container */}
        <div className="fs-form-container">
          <div className="fs-form-card">
          {signupVerifyState ? (() => {
            const mailAction = getMailClientUrl(signupVerifyState.email);
            return (
            /* ================= 6-DIGIT SIGN-UP VERIFICATION SCREEN ================= */
            <div className="fs-fade-in" key="view-signup-otp">
              <div className="fs-eyebrow">Email Verification</div>
              <h2 className="fs-form-title">Enter 6-digit code</h2>
              <p className="fs-form-subtitle">
                Copy the 6-digit verification code sent to{" "}
                <strong>{signupVerifyState.email}</strong> and paste or enter it below to go straight into onboarding for{" "}
                <strong>{signupVerifyState.churchName}</strong>.
              </p>

              <div className={`fs-otp-banner ${signupOtpExpiresIn <= 0 ? "is-expired" : ""}`}>
                <span>
                  {signupOtpExpiresIn > 0
                    ? "Code expires in 5 minutes"
                    : "Code expired after 5 minutes — request a new code"}
                </span>
                <span>{formatCountdown(signupOtpExpiresIn)}</span>
              </div>

              <form onSubmit={handleVerifySignupOtp} noValidate>
                <div className={`fs-field ${signupOtpError ? "has-error" : ""}`}>
                  <div className="fs-otp-label-row">
                    <label htmlFor="fs-signup-otp-0">6-Digit Verification Code</label>
                    <button
                      type="button"
                      className="fs-paste-btn"
                      onClick={() => void handlePasteSignupCode()}
                    >
                      Paste code
                    </button>
                  </div>
                  <OtpSixDigitInput
                    idPrefix="fs-signup-otp"
                    value={signupOtpCode}
                    onChange={(next) => {
                      const prevLen = signupOtpCode.replace(/\D/g, "").length;
                      setSignupOtpCode(next);
                      if (signupOtpError) setSignupOtpError("");
                      if (next.length === 6 && prevLen < 6) {
                        void verifySignupCode(next);
                      }
                    }}
                    hasError={Boolean(signupOtpError)}
                    disabled={isLoading}
                  />
                  <div className="fs-error-msg">{signupOtpError}</div>
                </div>

                {resendMessage && (
                  <p style={{ margin: "0 0 14px", fontSize: 13.5, color: "#1e7e48", fontWeight: 600 }}>
                    {resendMessage}
                  </p>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`fs-btn ${isLoading ? "is-loading" : ""}`}
                  >
                    <span className="fs-spin" />
                    <span className="fs-lbl">Verify &amp; Go to Onboarding</span>
                    <svg className="fs-arr" viewBox="0 0 24 24">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>

                  <a
                    href={mailAction.url}
                    target={mailAction.url.startsWith("http") ? "_blank" : undefined}
                    rel={mailAction.url.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="fs-done-btn-outline"
                  >
                    {mailAction.label} &rarr;
                  </a>
                </div>

                <div className="fs-otp-actions">
                  <button
                    type="button"
                    className="fs-link-btn"
                    onClick={handleResendConfirmation}
                    disabled={resendBusy || resendCooldown > 0}
                  >
                    {resendBusy
                      ? "Sending code..."
                      : resendCooldown > 0
                        ? `Resend code (${resendCooldown}s)`
                        : "Resend code"}
                  </button>
                  <button
                    type="button"
                    className="fs-link-btn"
                    onClick={() => {
                      setSignupVerifyState(null);
                      setSignupOtpCode("");
                      setSignupOtpError("");
                      setResendMessage("");
                    }}
                  >
                    Change email
                  </button>
                </div>
              </form>
            </div>
            );
          })() : mode === "signin" ? (
            /* ================= SIGN IN VIEW ================= */
            <div className="fs-fade-in" key="view-signin">
              <div className="fs-eyebrow">Church Workspace Access</div>
              <h2 className="fs-form-title">Welcome back</h2>
              <p className="fs-form-subtitle">
                Sign in to manage your church operations on REDDOX.
              </p>

              {toastMsg && <div className="fs-toast">{toastMsg}</div>}

              <form onSubmit={handleSigninSubmit} noValidate>
                {/* Email Field */}
                <div className={`fs-field ${signinErrors.email ? "has-error" : ""}`}>
                  <label htmlFor="fs-e1">Email Address</label>
                  <div className="fs-input-box">
                    <input
                      id="fs-e1"
                      type="email"
                      autoComplete="email"
                      placeholder="you@yourchurch.org"
                      value={signinEmail}
                      onChange={(e) => {
                        setSigninEmail(e.target.value);
                        if (signinErrors.email)
                          setSigninErrors({ ...signinErrors, email: undefined });
                      }}
                    />
                    <svg className="fs-input-icon" viewBox="0 0 24 24">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </div>
                  <div className="fs-error-msg">{signinErrors.email}</div>
                  {unconfirmedSigninEmail && (
                    <button
                      type="button"
                      className="fs-link-btn"
                      style={{ marginTop: 4 }}
                      onClick={() => void handleOpenSignupOtpFromSignin(unconfirmedSigninEmail)}
                    >
                      Send &amp; enter 6-digit verification code &rarr;
                    </button>
                  )}
                </div>

                {/* Password Field */}
                <div className={`fs-field ${signinErrors.password ? "has-error" : ""}`}>
                  <label htmlFor="fs-p1">Password</label>
                  <div className="fs-input-box">
                    <input
                      id="fs-p1"
                      type={showSigninPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Your password"
                      value={signinPassword}
                      onChange={(e) => {
                        setSigninPassword(e.target.value);
                        if (signinErrors.password)
                          setSigninErrors({ ...signinErrors, password: undefined });
                      }}
                    />
                    <svg className="fs-input-icon" viewBox="0 0 24 24">
                      <rect x="4" y="11" width="16" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    <button
                      type="button"
                      className="fs-eye-btn"
                      aria-label={showSigninPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowSigninPassword(!showSigninPassword)}
                    >
                      {showSigninPassword ? (
                        <svg viewBox="0 0 24 24">
                          <path d="M3 3l18 18" />
                          <path d="M10.6 6.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24">
                          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <div className="fs-error-msg">{signinErrors.password}</div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="fs-row">
                  <label className="fs-chk">
                    <input type="checkbox" defaultChecked />
                    <span>Remember me</span>
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      switchMode("forgot");
                    }}
                  >
                    Forgot password?
                  </a>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`fs-btn ${isLoading ? "is-loading" : ""}`}
                >
                  <span className="fs-spin" />
                  <span className="fs-lbl">Sign In to Account</span>
                  <svg className="fs-arr" viewBox="0 0 24 24">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </form>

              <div className="fs-bottom-switch">
                New to REDDOX?{" "}
                <a
                  href="#signup"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode("signup");
                  }}
                >
                  Create your church account
                </a>
              </div>
            </div>
          ) : mode === "signup" ? (
            /* ================= SIGN UP VIEW ================= */
            <div className="fs-fade-in" key="view-signup">
              <div className="fs-eyebrow">Free Church Setup · No Card Required</div>
              <h2 className="fs-form-title">Create your church account</h2>
              <p className="fs-form-subtitle">
                Set up your single General Admin workspace in under two minutes.
              </p>

              {toastMsg && <div className="fs-toast">{toastMsg}</div>}

              <form onSubmit={handleSignupSubmit} noValidate>
                <div className="fs-field-row">
                  {/* Church Name */}
                  <div className={`fs-field ${signupErrors.church ? "has-error" : ""}`}>
                    <label htmlFor="fs-c2">Church Name</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-c2"
                        type="text"
                        autoComplete="organization"
                        placeholder="e.g. Your Church Name"
                        value={churchName}
                        onChange={(e) => {
                          setChurchName(e.target.value);
                          if (signupErrors.church)
                            setSignupErrors({ ...signupErrors, church: undefined });
                        }}
                      />
                      <svg className="fs-input-icon" viewBox="0 0 24 24">
                        <path d="M12 2v5M9.5 4.5h5" />
                        <path d="M5 22V12l7-5 7 5v10z" />
                        <path d="M10 22v-5a2 2 0 0 1 4 0v5" />
                      </svg>
                    </div>
                    <div className="fs-error-msg">{signupErrors.church}</div>
                  </div>

                  {/* Pastor / Admin Name */}
                  <div className={`fs-field ${signupErrors.fullName ? "has-error" : ""}`}>
                    <label htmlFor="fs-n2">Your Full Name</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-n2"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Lead Pastor / Admin Name"
                        value={pastorFullName}
                        onChange={(e) => {
                          setPastorFullName(e.target.value);
                          if (signupErrors.fullName)
                            setSignupErrors({ ...signupErrors, fullName: undefined });
                        }}
                      />
                      <svg className="fs-input-icon" viewBox="0 0 24 24">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                    <div className="fs-error-msg">{signupErrors.fullName}</div>
                  </div>
                </div>

                {/* Email Address */}
                <div className={`fs-field ${signupErrors.email ? "has-error" : ""}`}>
                  <label htmlFor="fs-e2">Work / Church Email</label>
                  <div className="fs-input-box">
                    <input
                      id="fs-e2"
                      type="email"
                      autoComplete="email"
                      placeholder="you@yourchurch.org"
                      value={signupEmail}
                      onChange={(e) => {
                        setSignupEmail(e.target.value);
                        if (signupErrors.email)
                          setSignupErrors({ ...signupErrors, email: undefined });
                      }}
                    />
                    <svg className="fs-input-icon" viewBox="0 0 24 24">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </div>
                  <div className="fs-error-msg">{signupErrors.email}</div>
                </div>

                {/* Password Field */}
                <div className={`fs-field ${signupErrors.password ? "has-error" : ""}`}>
                  <label htmlFor="fs-p2">Password</label>
                  <div className="fs-input-box">
                    <input
                      id="fs-p2"
                      type={showSignupPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={signupPassword}
                      onChange={(e) => {
                        setSignupPassword(e.target.value);
                        if (signupErrors.password)
                          setSignupErrors({ ...signupErrors, password: undefined });
                      }}
                    />
                    <svg className="fs-input-icon" viewBox="0 0 24 24">
                      <rect x="4" y="11" width="16" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    <button
                      type="button"
                      className="fs-eye-btn"
                      aria-label={showSignupPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                    >
                      {showSignupPassword ? (
                        <svg viewBox="0 0 24 24">
                          <path d="M3 3l18 18" />
                          <path d="M10.6 6.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24">
                          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  <div className="fs-meter-bars">
                    {[0, 1, 2, 3].map((idx) => {
                      const active = signupPassword.length > 0 && idx < Math.max(pwdScore, 1);
                      const color = active ? STRENGTH_COLORS[pwdScore] : "";
                      return (
                        <i
                          key={idx}
                          style={{
                            background: color || "var(--bd)",
                          }}
                        />
                      );
                    })}
                  </div>
                  <div className="fs-meter-hint">
                    {signupPassword ? (
                      <>
                        <span style={{ fontWeight: 700, color: STRENGTH_COLORS[pwdScore] }}>
                          {STRENGTH_LABELS[pwdScore]}
                        </span>
                        {pwdScore < 4 && " – include all requirements below"}
                      </>
                    ) : (
                      "Use 8+ chars with small letter, capital letter, number & symbol"
                    )}
                  </div>
                  <PasswordRequirements password={signupPassword} />
                  <div className="fs-error-msg">{signupErrors.password}</div>
                </div>

                {/* Confirm Password */}
                <div
                  className={`fs-field ${signupErrors.confirm ? "has-error" : ""} ${
                    passwordsMatch ? "is-match" : ""
                  }`}
                >
                  <label htmlFor="fs-q2">Confirm Password</label>
                  <div className="fs-input-box">
                    <input
                      id="fs-q2"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (signupErrors.confirm)
                          setSignupErrors({ ...signupErrors, confirm: undefined });
                      }}
                    />
                    <svg className="fs-input-icon" viewBox="0 0 24 24">
                      <rect x="4" y="11" width="16" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    <button
                      type="button"
                      className="fs-eye-btn"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <svg viewBox="0 0 24 24">
                          <path d="M3 3l18 18" />
                          <path d="M10.6 6.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24">
                          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <div className="fs-error-msg">{signupErrors.confirm}</div>
                  {!signupErrors.confirm &&
                    confirmPassword.length > 0 &&
                    confirmPassword !== signupPassword && (
                      <div role="alert" className="fs-pw-alert">
                        Passwords do not match yet.
                      </div>
                    )}
                  <div className="fs-match-msg">✓ Passwords match</div>
                </div>

                {/* Terms & Privacy */}
                <div className={`fs-field ${signupErrors.terms ? "has-error" : ""}`}>
                  <label className="fs-chk">
                    <input
                      id="fs-t2"
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if (signupErrors.terms)
                          setSignupErrors({ ...signupErrors, terms: undefined });
                      }}
                    />
                    <span>
                      I agree to the{" "}
                      <Link href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: "#6d2a3c", textDecoration: "underline", fontWeight: 600 }}>
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: "#6d2a3c", textDecoration: "underline", fontWeight: 600 }}>
                        Privacy Policy
                      </Link>
                    </span>
                  </label>
                  <div className="fs-error-msg">{signupErrors.terms}</div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`fs-btn ${isLoading ? "is-loading" : ""}`}
                >
                  <span className="fs-spin" />
                  <span className="fs-lbl">Register Church Account</span>
                  <svg className="fs-arr" viewBox="0 0 24 24">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </form>

              <div className="fs-bottom-switch">
                Already have an account?{" "}
                <a
                  href="#signin"
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode("signin");
                  }}
                >
                  Sign in
                </a>
              </div>
            </div>
          ) : (
            /* ================= FORGOT / RESET PASSWORD VIEW ================= */
            mode === "update-password" ? (
            <div className="fs-fade-in" key="view-update-password">
              <h2 className="fs-form-title">Create a new password</h2>
              <p className="fs-form-subtitle">
                Choose a strong password for your REDDOX account.
              </p>

              {passwordUpdated ? (
                <div className="fs-done-box" style={{ padding: "20px 0" }}>
                  <svg className="fs-done-svg" viewBox="0 0 72 72">
                    <circle cx="36" cy="36" r="29" />
                    <path d="M24 37l8 8 16-17" />
                  </svg>
                  <h3 style={{ fontSize: 22, margin: "0 0 8px" }}>Password Updated</h3>
                  <p style={{ fontSize: 14.5 }}>
                    Your password has been changed successfully. You can now open your church dashboard.
                  </p>
                  <div className="fs-done-actions" style={{ marginTop: 24 }}>
                    <button
                      type="button"
                      onClick={() => router.push("/dashboard")}
                      className="fs-btn"
                    >
                      Continue to Dashboard &rarr;
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleUpdatePasswordSubmit} noValidate>
                  <div className={`fs-field ${updatePasswordError ? "has-error" : ""}`}>
                    <label htmlFor="fs-np1">New Password</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-np1"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (updatePasswordError) setUpdatePasswordError("");
                        }}
                      />
                    </div>
                    <PasswordRequirements password={newPassword} />
                  </div>
                  <div className={`fs-field ${updatePasswordError ? "has-error" : ""}`}>
                    <label htmlFor="fs-np2">Confirm New Password</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-np2"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        value={confirmNewPassword}
                        onChange={(e) => {
                          setConfirmNewPassword(e.target.value);
                          if (updatePasswordError) setUpdatePasswordError("");
                        }}
                      />
                    </div>
                    <div className="fs-error-msg">{updatePasswordError}</div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`fs-btn ${isLoading ? "is-loading" : ""}`}
                  >
                    <span className="fs-spin" />
                    <span className="fs-lbl">Save New Password</span>
                    <svg className="fs-arr" viewBox="0 0 24 24">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </form>
              )}
            </div>
            ) : (
            <div className="fs-fade-in" key="view-forgot">
              <h2 className="fs-form-title">Reset your password</h2>
              <p className="fs-form-subtitle">
                {forgotSent
                  ? `Enter the 6-digit recovery code sent to ${forgotEmail.trim().toLowerCase()} and set your new password.`
                  : "Enter your registered church email address and we will send you a 6-digit recovery code."}
              </p>

              {passwordUpdated ? (
                <div className="fs-done-box" style={{ padding: "20px 0" }}>
                  <svg className="fs-done-svg" viewBox="0 0 72 72">
                    <circle cx="36" cy="36" r="29" />
                    <path d="M24 37l8 8 16-17" />
                  </svg>
                  <h3 style={{ fontSize: 22, margin: "0 0 8px" }}>Password Updated</h3>
                  <p style={{ fontSize: 14.5 }}>
                    Your password has been verified and changed successfully. You can now open your church dashboard.
                  </p>
                  <div className="fs-done-actions" style={{ marginTop: 24 }}>
                    <button
                      type="button"
                      onClick={() => router.push("/dashboard")}
                      className="fs-btn"
                    >
                      Continue to Dashboard &rarr;
                    </button>
                  </div>
                </div>
              ) : forgotSent ? (
                <form onSubmit={handleVerifyRecoveryAndUpdatePassword} noValidate>
                  <div className={`fs-otp-banner ${recoveryExpiresIn <= 0 ? "is-expired" : ""}`}>
                    <span>
                      {recoveryExpiresIn > 0
                        ? "Recovery code expires in 5 minutes"
                        : "Code expired after 5 minutes — resend a new code"}
                    </span>
                    <span>{formatCountdown(recoveryExpiresIn)}</span>
                  </div>

                  <div className={`fs-field ${recoveryError ? "has-error" : ""}`}>
                    <div className="fs-otp-label-row">
                      <label htmlFor="fs-rec-otp-0">6-Digit Recovery Code</label>
                      <button
                        type="button"
                        className="fs-paste-btn"
                        onClick={async () => {
                          try {
                            const clip = await navigator.clipboard.readText();
                            const clean = clip.replace(/\D/g, "").slice(0, 6);
                            if (clean) {
                              setRecoveryCode(clean);
                              setRecoveryError("");
                            } else {
                              setRecoveryError("No 6-digit code found in your clipboard.");
                            }
                          } catch {
                            setRecoveryError("Tap the first box and paste your 6-digit code.");
                          }
                        }}
                      >
                        Paste code
                      </button>
                    </div>
                    <OtpSixDigitInput
                      idPrefix="fs-rec-otp"
                      value={recoveryCode}
                      onChange={(next) => {
                        setRecoveryCode(next);
                        if (recoveryError) setRecoveryError("");
                      }}
                      hasError={Boolean(recoveryError)}
                      disabled={isLoading}
                    />
                  </div>

                  <div className={`fs-field ${recoveryError ? "has-error" : ""}`}>
                    <label htmlFor="fs-rec-np1">New Password</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-rec-np1"
                        type={showRecoveryPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        value={recoveryNewPassword}
                        onChange={(e) => {
                          setRecoveryNewPassword(e.target.value);
                          if (recoveryError) setRecoveryError("");
                        }}
                      />
                      <svg className="fs-input-icon" viewBox="0 0 24 24">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                      <button
                        type="button"
                        className="fs-eye-btn"
                        aria-label={showRecoveryPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowRecoveryPassword((v) => !v)}
                      >
                        {showRecoveryPassword ? (
                          <svg viewBox="0 0 24 24">
                            <path d="M3 3l18 18" />
                            <path d="M10.6 6.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24">
                            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                    <PasswordRequirements password={recoveryNewPassword} />
                  </div>

                  <div className={`fs-field ${recoveryError ? "has-error" : ""}`}>
                    <label htmlFor="fs-rec-np2">Confirm New Password</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-rec-np2"
                        type={showRecoveryPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        value={recoveryConfirmPassword}
                        onChange={(e) => {
                          setRecoveryConfirmPassword(e.target.value);
                          if (recoveryError) setRecoveryError("");
                        }}
                      />
                      <svg className="fs-input-icon" viewBox="0 0 24 24">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    </div>
                    <div className="fs-error-msg">{recoveryError}</div>
                  </div>

                  {resendMessage && (
                    <p style={{ margin: "0 0 14px", fontSize: 13.5, color: "#1e7e48", fontWeight: 600 }}>
                      {resendMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`fs-btn ${isLoading ? "is-loading" : ""}`}
                  >
                    <span className="fs-spin" />
                    <span className="fs-lbl">Verify Code &amp; Update Password</span>
                    <svg className="fs-arr" viewBox="0 0 24 24">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>

                  <div className="fs-otp-actions">
                    <button
                      type="button"
                      className="fs-link-btn"
                      onClick={handleResendRecoveryCode}
                      disabled={resendBusy || recoveryCooldown > 0}
                    >
                      {resendBusy
                        ? "Sending code..."
                        : recoveryCooldown > 0
                          ? `Resend code (${recoveryCooldown}s)`
                          : "Resend code"}
                    </button>
                    <button
                      type="button"
                      className="fs-link-btn"
                      onClick={() => {
                        setForgotSent(false);
                        setRecoveryCode("");
                        setRecoveryError("");
                        setResendMessage("");
                      }}
                    >
                      Use a different email
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleForgotSubmit} noValidate>
                  {/* Email Field */}
                  <div className={`fs-field ${forgotError ? "has-error" : ""}`}>
                    <label htmlFor="fs-f1">Your Registered Email</label>
                    <div className="fs-input-box">
                      <input
                        id="fs-f1"
                        type="email"
                        autoComplete="email"
                        placeholder="you@yourchurch.org"
                        value={forgotEmail}
                        onChange={(e) => {
                          setForgotEmail(e.target.value);
                          if (forgotError) setForgotError("");
                        }}
                      />
                      <svg className="fs-input-icon" viewBox="0 0 24 24">
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="m3 7 9 6 9-6" />
                      </svg>
                    </div>
                    <div className="fs-error-msg">{forgotError}</div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`fs-btn ${isLoading ? "is-loading" : ""}`}
                  >
                    <span className="fs-spin" />
                    <span className="fs-lbl">Send 6-Digit Recovery Code</span>
                    <svg className="fs-arr" viewBox="0 0 24 24">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>

                  <div className="fs-bottom-switch">
                    Remembered your password?{" "}
                    <a
                      href="#signin"
                      onClick={(e) => {
                        e.preventDefault();
                        switchMode("signin");
                      }}
                    >
                      &larr; Return to Sign In
                    </a>
                  </div>
                </form>
              )}
            </div>
            )
          )}

          <div className="fs-trust-foot">
            <svg viewBox="0 0 24 24">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span>Protected by Supabase Auth &amp; workspace-level data isolation</span>
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}
