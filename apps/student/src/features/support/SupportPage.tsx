import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { getFirebaseServices } from "../../firebase";

export default function SupportPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const services = getFirebaseServices();
    if (!services) { setStatus("Firebase is not configured."); return; }
    setBusy(true);
    try {
      const create = httpsCallable<{ subject: string; message: string }, { id: string }>(services.functions, "createSupportTicket");
      await create({ subject, message });
      setStatus("Support ticket created.");
      setSubject("");
      setMessage("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Ticket could not be created.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <p className="eyebrow">STUDENT SUPPORT</p>
      <h1>Get help</h1>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="support-subject">Subject</label>
        <input id="support-subject" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} required />
        <label htmlFor="support-message">Message</label>
        <textarea id="support-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} required />
        <button className="button" type="submit" disabled={busy}>{busy ? "Sending..." : "Create ticket"}</button>
      </form>
      {status && <p role="status" className="notice">{status}</p>}
    </section>
  );
}
