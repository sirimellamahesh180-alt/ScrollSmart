import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyLearning, type MyLearningCourse } from "./courseService";

export default function MyLearningPage({ signedIn }: { signedIn: boolean }) {
  const [courses, setCourses] = useState<MyLearningCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    if (!signedIn) {
      setCourses([]);
      setLoading(false);
      return () => { active = false; };
    }
    void getMyLearning().then((result) => {
      if (active) setCourses(result);
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Your learning could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [signedIn]);

  const continueCourse = courses.find((course) => course.completionPercent < 100 && course.lastLessonId);
  const completedCourses = courses.filter((course) => course.totalLessons > 0 && course.completionPercent === 100);

  return (
    <section className="section learning-page">
      <p className="eyebrow">YOUR LEARNING SPACE</p>
      <h1>My learning</h1>
      <p className="intro">Pick up where you left off and keep track of your course progress.</p>
      {!signedIn && <p className="setup-notice" role="status">Sign in to see courses and progress linked to your account. <Link className="text-link" to="/login">Sign in</Link></p>}
      {loading && signedIn && <p role="status">Loading your learning…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {continueCourse && (
        <section className="learning-section" aria-labelledby="continue-heading">
          <div className="section-heading"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2 id="continue-heading">Continue learning</h2></div></div>
          <article className="learning-course continue-course">
            <div className="learning-course-copy">
              <p className="eyebrow">{continueCourse.category}</p>
              <h3>{continueCourse.title}</h3>
              {continueCourse.lastLessonTitle && <p>Last lesson: {continueCourse.lastLessonTitle}</p>}
              <ProgressBar value={continueCourse.completionPercent} />
              <span className="muted-link">Course player is not available yet.</span>
            </div>
          </article>
        </section>
      )}

      {signedIn && !loading && !error && courses.length === 0 && (
        <div className="learning-empty">
          <h2>Your learning starts here</h2>
          <p>Courses you enroll in will appear here with your lesson progress.</p>
          <Link className="button learning-button" to="/courses">Explore courses <span aria-hidden="true">→</span></Link>
        </div>
      )}

      {courses.length > 0 && (
        <>
          <section className="learning-section" aria-labelledby="enrolled-heading">
            <div className="section-heading"><div><p className="eyebrow">YOUR COURSES</p><h2 id="enrolled-heading">Enrolled courses</h2></div></div>
            <div className="learning-courses">
              {courses.filter((course) => course.completionPercent < 100).map((course) => <CourseCard key={course.id} course={course} />)}
            </div>
          </section>
          {completedCourses.length > 0 && (
            <section className="learning-section" aria-labelledby="completed-heading">
              <div className="section-heading"><div><p className="eyebrow">NICE WORK</p><h2 id="completed-heading">Completed courses</h2></div></div>
              <div className="learning-courses">
                {completedCourses.map((course) => <CourseCard key={course.id} course={course} />)}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}

function CourseCard({ course }: { course: MyLearningCourse }) {
  return (
    <article className="learning-course">
      {course.thumbnailUrl && <img className="learning-thumbnail" src={course.thumbnailUrl} alt="" />}
      <div className="learning-course-copy">
        <p className="eyebrow">{course.category}</p>
        <h3>{course.title}</h3>
        {course.instructorName && <p>By {course.instructorName}</p>}
        <ProgressBar value={course.completionPercent} />
        <p className="learning-meta">{course.completedLessons} of {course.totalLessons} lessons completed</p>
        {course.lastLessonTitle && <p className="learning-meta">Recently watched: {course.lastLessonTitle}</p>}
        <span className="muted-link">Course player is not available yet.</span>
      </div>
    </article>
  );
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="learning-progress">
      <div className="progress-track" role="progressbar" aria-label="Course completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <span style={{ width: `${value}%` }} />
      </div>
      <span>{value}%</span>
    </div>
  );
}
