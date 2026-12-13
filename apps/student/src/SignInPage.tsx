import { zodResolver } from "@hookform/resolvers/zod";
import { httpsCallable } from "firebase/functions";
import { signInWithCustomToken } from "firebase/auth";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { emailOtpRequestSchema, emailOtpVerificationSchema } from "@scrollsmart/validation";
import { getFirebaseServices } from "./firebase";

interface OtpRequestResult {
  ok: boolean;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

interface OtpVerificationResult {
  customToken: string;
}

export default function SignInPage() {
  const services = getFirebaseServices();
  const navigate = useNavigate();
  const [sentTo, setSentTo] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const emailForm = useForm<{ email: string }>({ resolver: zodResolver(emailOtpRequestSchema) });
  const codeForm = useForm<{ email: string; otp: string }>({
    resolver: zodResolver(emailOtpVerificationSchema),
    defaultValues: { email: "", otp: "" },
  });

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((remaining) => remaining - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function sendCode(email: string) {
    if (!services?.appCheck) {
      setError("Sign-in is unavailable until Firebase and App Check are configured.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const requestOtp = httpsCallable<{ email: string }, OtpRequestResult>(services.functions, "requestEmailOtp");
      await requestOtp({ email });
      setSentTo(email.trim().toLowerCase());
      codeForm.setValue("email", email.trim().toLowerCase());
      codeForm.setValue("otp", "");
      setSecondsLeft(60);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "The verification code could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(values: { email: string; otp: string }) {
    if (!services?.appCheck) {
      setError("Sign-in is unavailable until Firebase and App Check are configured.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const verifyOtp = httpsCallable<{ email: string; otp: string }, OtpVerificationResult>(services.functions, "verifyEmailOtp");
      const result = await verifyOtp(values);
      await signInWithCustomToken(services.auth, result.data.customToken);
      navigate("/", { replace: true });
    } catch (verificationError) {
      setError(verificationError instanceof Error ? verificationError.message : "The verification code could not be checked.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card">
      <Link to="/" className="text-link">← Back to learning</Link>
      <p className="eyebrow auth-eyebrow">WELCOME TO SCROLLSMART</p>
      <h1>Sign in to learn</h1>
      <p className="auth-copy">We’ll email you a six-digit code. It expires in five minutes.</p>
      {!services && <p className="setup-notice">Firebase is not configured. Add the public web app settings and App Check site key to `.env.local` to enable sign-in.</p>}
      {!sentTo ? (
        <form className="auth-form" onSubmit={emailForm.handleSubmit(({ email }) => sendCode(email))}>
          <label htmlFor="student-email">Email address</label>
          <input id="student-email" type="email" autoComplete="email" placeholder="you@example.com" {...emailForm.register("email")} />
          {emailForm.formState.errors.email && <small className="field-error">{emailForm.formState.errors.email.message}</small>}
          <button className="button auth-submit" type="submit" disabled={busy || !services}>
            {busy ? "Sending code..." : "Send sign-in code"}
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={codeForm.handleSubmit(verifyCode)}>
          <p className="sent-message">Enter the code sent to <strong>{sentTo}</strong>.</p>
          <label htmlFor="student-otp">Six-digit code</label>
          <input id="student-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" {...codeForm.register("otp")} />
          {codeForm.formState.errors.otp && <small className="field-error">{codeForm.formState.errors.otp.message}</small>}
          <button className="button auth-submit" type="submit" disabled={busy}>
            {busy ? "Verifying..." : "Verify and sign in"}
          </button>
          <button className="plain-button" type="button" disabled={busy || secondsLeft > 0} onClick={() => sendCode(sentTo)}>
            {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
          </button>
          <button className="plain-button" type="button" disabled={busy} onClick={() => { setSentTo(""); setError(""); }}>
            Change email address
          </button>
        </form>
      )}
      {error && <p role="alert" className="form-error">{error}</p>}
      <p className="security-note">Your code is verified securely by ScrollSmart. Never share it with anyone.</p>
    </section>
  );
}
