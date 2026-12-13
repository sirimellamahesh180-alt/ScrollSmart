import { zodResolver } from "@hookform/resolvers/zod";
import { httpsCallable } from "firebase/functions";
import { signInWithCustomToken } from "firebase/auth";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import type { AdminIdentity } from "@scrollsmart/shared-types";
import { emailOtpRequestSchema, emailOtpVerificationSchema } from "@scrollsmart/validation";
import { adminFirebase } from "./firebase";

interface OtpVerificationResult {
  customToken: string;
}

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const emailForm = useForm<{ email: string }>({ resolver: zodResolver(emailOtpRequestSchema) });
  const codeForm = useForm<{ email: string; otp: string }>({
    resolver: zodResolver(emailOtpVerificationSchema),
    defaultValues: { email: "", otp: "" },
  });

  async function sendCode(values: { email: string }) {
    if (!adminFirebase?.appCheck) {
      setError("Administrator sign-in requires Firebase and App Check configuration.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const requestOtp = httpsCallable<{ email: string }, { ok: boolean }>(adminFirebase.functions, "requestEmailOtp");
      await requestOtp(values);
      const normalizedEmail = values.email.trim().toLowerCase();
      setEmail(normalizedEmail);
      codeForm.setValue("email", normalizedEmail);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The code could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(values: { email: string; otp: string }) {
    if (!adminFirebase?.appCheck) {
      setError("Administrator sign-in requires Firebase and App Check configuration.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const verifyOtp = httpsCallable<{ email: string; otp: string }, OtpVerificationResult>(adminFirebase.functions, "verifyEmailOtp");
      const result = await verifyOtp(values);
      await signInWithCustomToken(adminFirebase.auth, result.data.customToken);
      const loadAdminSession = httpsCallable<void, AdminIdentity>(adminFirebase.functions, "getAdminSession");
      const session = await loadAdminSession();
      if (!session.data.active) throw new Error("This administrator account is inactive.");
      window.location.assign("/");
    } catch (verificationError) {
      setError(verificationError instanceof Error ? verificationError.message : "The code could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <Link to="/" className="back-link">← Dashboard</Link>
        <p className="eyebrow">SCROLLSMART ADMINISTRATION</p>
        <h1>Administrator sign in</h1>
        <p className="login-copy">Access requires a verified administrator role from the trusted backend.</p>
        {!adminFirebase && <p className="setup-notice">Firebase is not configured. Add the public web app settings and App Check site key to `.env.local`.</p>}
        {!email ? (
          <form onSubmit={emailForm.handleSubmit(sendCode)}>
            <label htmlFor="admin-email">Email address</label>
            <input id="admin-email" type="email" autoComplete="email" {...emailForm.register("email")} />
            {emailForm.formState.errors.email && <small className="field-error">{emailForm.formState.errors.email.message}</small>}
            <button type="submit" disabled={busy || !adminFirebase}>{busy ? "Sending..." : "Send sign-in code"}</button>
          </form>
        ) : (
          <form onSubmit={codeForm.handleSubmit(verifyCode)}>
            <p className="sent-to">Code sent to <strong>{email}</strong>.</p>
            <label htmlFor="admin-otp">Six-digit code</label>
            <input id="admin-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...codeForm.register("otp")} />
            {codeForm.formState.errors.otp && <small className="field-error">{codeForm.formState.errors.otp.message}</small>}
            <button type="submit" disabled={busy}>{busy ? "Verifying..." : "Verify role and sign in"}</button>
            <button className="secondary-button" type="button" disabled={busy} onClick={() => { setEmail(""); setError(""); }}>Change email</button>
          </form>
        )}
        {error && <p role="alert" className="error-message">{error}</p>}
        <p className="login-footnote">Changing this screen or client state never grants administrator access.</p>
      </section>
    </main>
  );
}
