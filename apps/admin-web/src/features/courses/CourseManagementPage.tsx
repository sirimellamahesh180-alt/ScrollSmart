import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { adminFirebase } from "../../firebase";

export default function CourseManagementPage() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("249");
  const [isPaid, setIsPaid] = useState(true);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!adminFirebase) { setStatus("Firebase is not configured."); return; }
    setBusy(true);
    setStatus("");
    try {
      const upsert = httpsCallable(adminFirebase.functions, "upsertCourse");
      await upsert({ course: {
        title,
        description,
        category,
        priceInPaise: isPaid ? Math.round(Number(price) * 100) : 0,
        isPaid,
        status: "draft",
      } });
      setStatus("Course draft saved.");
      setTitle("");
      setDescription("");
      setCategory("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Course could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="unavailable-page">
      <p className="crumb">ADMINISTRATION <span>/</span> COURSES</p>
      <h1>Course management</h1>
      <form className="auth-form" onSubmit={save}>
        <label htmlFor="course-title">Title</label>
        <input id="course-title" value={title} onChange={(event) => setTitle(event.target.value)} required />
        <label htmlFor="course-description">Description</label>
        <textarea id="course-description" value={description} onChange={(event) => setDescription(event.target.value)} required />
        <label htmlFor="course-category">Category</label>
        <input id="course-category" value={category} onChange={(event) => setCategory(event.target.value)} required />
        <label htmlFor="course-paid"><input id="course-paid" type="checkbox" checked={isPaid} onChange={(event) => setIsPaid(event.target.checked)} /> Paid course</label>
        {isPaid && <><label htmlFor="course-price">Price (₹)</label><input id="course-price" type="number" min="1" value={price} onChange={(event) => setPrice(event.target.value)} /></>}
        <button type="submit" disabled={busy}>{busy ? "Saving..." : "Save course draft"}</button>
      </form>
      {status && <p role="status" className="notice">{status}</p>}
    </section>
  );
}
