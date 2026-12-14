import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { adminFirebase } from "../../firebase";

export default function SettlementPage() {
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!adminFirebase) { setStatus("Firebase is not configured."); return; }
    setBusy(true);
    setStatus("");
    try {
      const initiate = httpsCallable(adminFirebase.functions, "initiateSettlementBankChange");
      await initiate({ bankName, accountNumber, ifsc });
      setStatus("Request recorded. A Super Admin notification was created; provider confirmation is still required.");
      setBankName("");
      setAccountNumber("");
      setIfsc("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Bank change request could not be created.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="unavailable-page">
      <p className="crumb">ADMINISTRATION <span>/</span> SETTLEMENT</p>
      <h1>Settlement bank change</h1>
      <p>Enter new bank details to initiate a request. Raw account details are not stored or shown in notifications.</p>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="bank-name">Bank name</label>
        <input id="bank-name" value={bankName} onChange={(event) => setBankName(event.target.value)} required />
        <label htmlFor="account-number">Account number</label>
        <input id="account-number" type="password" value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} pattern="[0-9]{9,18}" required />
        <label htmlFor="ifsc">IFSC</label>
        <input id="ifsc" value={ifsc} onChange={(event) => setIfsc(event.target.value.toUpperCase())} required />
        <button type="submit" disabled={busy}>{busy ? "Submitting..." : "Initiate change request"}</button>
      </form>
      {status && <p role="status" className="notice">{status}</p>}
    </section>
  );
}
