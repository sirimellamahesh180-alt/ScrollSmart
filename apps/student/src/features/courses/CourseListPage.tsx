import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Course } from "@scrollsmart/shared-types";
import { enrollInCourse, listCourses } from "./courseService";

export default function CourseListPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  async function load() {
    setError("");
    try {
      setCourses(await listCourses(category || undefined));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Courses could not be loaded.");
    }
  }

  useEffect(() => { void load(); }, []);

  async function enroll(course: Course) {
    setBusyId(course.id);
    setError("");
    try {
      await enrollInCourse(course.id);
    } catch (enrollError) {
      setError(enrollError instanceof Error ? enrollError.message : "Enrollment could not be completed.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="section">
      <p className="eyebrow">COURSE CATALOGUE</p>
      <h1>Explore courses</h1>
      <form className="auth-form" onSubmit={(event) => { event.preventDefault(); void load(); }}>
        <label htmlFor="course-category">Category</label>
        <input id="course-category" value={category} onChange={(event) => setCategory(event.target.value)} placeholder="e.g. Mathematics" />
        <button className="button" type="submit">Search</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="cards">
        {courses.map((course) => (
          <article className="card" key={course.id}>
            <p className="eyebrow">{course.category}</p>
            <h3>{course.title}</h3>
            <p>{course.description}</p>
            <Link className="text-link" to={`/courses/${course.id}`}>View course <span aria-hidden="true">→</span></Link>
            <button className="button" type="button" disabled={busyId === course.id} onClick={() => void enroll(course)}>
              {busyId === course.id ? "Enrolling..." : course.isPaid ? `Enroll for ₹${course.priceInPaise / 100}` : "Enroll free"}
            </button>
          </article>
        ))}
        {courses.length === 0 && <p className="muted-link">No published courses match this search.</p>}
      </div>
    </section>
  );
}
