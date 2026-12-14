import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { getFirebaseServices } from "../../firebase";

export default function AITutorPage() {
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const services = getFirebaseServices();
    if (!services) { setError("Firebase is not configured."); return; }
    setBusy(true);
    setError("");
    try {
      const askTutor = httpsCallable<{ message: string }, { answer: string }>(services.functions, "askAiTutor");
      const result = await askTutor({ message });
      setAnswer(result.data.answer);
    } catch (askError) {
      setError(askError instanceof Error ? askError.message : "The tutor could not answer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <p className="eyebrow">GEMINI AI TUTOR</p>
      <h1>Ask a question</h1>
      <form className="auth-form" onSubmit={ask}>
        <label htmlFor="tutor-question">Your question</label>
        <textarea id="tutor-question" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={4000} required />
        <button className="button" type="submit" disabled={busy}>{busy ? "Thinking..." : "Ask tutor"}</button>
      </form>
      {answer && <article className="panel"><h2>Answer</h2><p>{answer}</p></article>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}
