import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { enrollInCourse, getCourseDetails, type CourseDetails } from "./courseService";

export default function CourseDetailsPage({ signedIn }: { signedIn: boolean }) {
  const { courseId } = useParams();
  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setError("");
    if (!courseId) {
      setError("Course not found.");
      return;
    }
    void getCourseDetails(courseId).then((details) => {
      if (active) setCourse(details);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Course details could not be loaded.");
    });
    return () => { active = false; };
  }, [courseId]);

  async function enroll() {
    if (!courseId) return;
    if (!signedIn) {
      setNotice("Sign in before enrolling.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await enrollInCourse(courseId);
      setCourse((current) => current ? { ...current, isEnrolled: result.status === "active" } : current);
      setNotice("Enrollment active.");
    } catch (enrollError) {
      setError(enrollError instanceof Error ? enrollError.message : "Enrollment could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <section className="section"><p className="eyebrow">COURSE DETAILS</p><h1>Unable to open course</h1><p className="form-error" role="alert">{error}</p><Link className="text-link" to="/courses">Return to courses</Link></section>;
  if (!course) return <section className="section" role="status">Loading course…</section>;

  const durationMinutes = course.modules.reduce((total, module) =>
    total + module.lessons.reduce((moduleTotal, lesson) => moduleTotal + lesson.durationSeconds, 0), 0) / 60;

  return (
    <section className="section course-details">
      <Link className="text-link" to="/courses">← Explore courses</Link>
      <div className="course-hero">
        <div>
          <p className="eyebrow">{course.category}</p>
          <h1>{course.title}</h1>
          {course.instructorName && <p className="course-instructor">By {course.instructorName}</p>}
          <p className="course-description">{course.description}</p>
          <p className="course-meta">{course.modules.length} chapters · {durationMinutes > 0 ? `${Math.ceil(durationMinutes)} min` : "Duration pending"}</p>
        </div>
        {course.thumbnailUrl
          ? <img src={course.thumbnailUrl} alt="" className="course-thumbnail" />
          : <div className="course-thumbnail course-thumbnail-empty" aria-hidden="true">ScrollSmart</div>}
      </div>

      <div className="course-action-row">
        <strong>{course.isPaid ? `₹${course.priceInPaise / 100}` : "Free course"}</strong>
        {course.isEnrolled
          ? <span className="status-pill">Enrolled</span>
          : signedIn
            ? <button className="button course-enroll-button" type="button" disabled={busy} onClick={() => void enroll()}>{busy ? "Enrolling…" : course.isPaid ? "Purchase and enroll" : "Enroll free"}</button>
            : <Link className="button course-enroll-button" to="/login">Sign in to enroll</Link>}
      </div>
      {notice && <p role="status" className="notice">{notice}</p>}

      <section className="course-curriculum" aria-labelledby="curriculum-heading">
        <div className="section-heading"><div><p className="eyebrow">CURRICULUM</p><h2 id="curriculum-heading">Course content</h2></div></div>
        {course.modules.map((module, moduleIndex) => (
          <article className="course-module" key={module.id}>
            <h3>{moduleIndex + 1}. {module.title}</h3>
            {module.lessons.map((lesson, lessonIndex) => (
              <div className="course-lesson" key={lesson.id}>
                <div>
                  <strong>{moduleIndex + 1}.{lessonIndex + 1} {lesson.title}</strong>
                  <small>{lesson.durationSeconds > 0 ? `${Math.ceil(lesson.durationSeconds / 60)} min` : "Duration pending"}</small>
                </div>
                {lesson.canAccess
                  ? <span className="status-pill">Available</span>
                  : <span className="locked-lesson" aria-label="Locked"><span aria-hidden="true">🔒</span> Locked</span>}
              </div>
            ))}
            {module.lessons.length === 0 && <p className="muted-link">No published lessons in this chapter.</p>}
          </article>
        ))}
        {course.modules.length === 0 && <p className="muted-link">Course content is being prepared.</p>}
      </section>
    </section>
  );
}
