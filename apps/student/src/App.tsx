import { BookOpen, CircleHelp, Compass, Home, LockKeyhole, Sparkles } from "lucide-react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import SignInPage from "./SignInPage";
import { getFirebaseServices } from "./firebase";
import CourseListPage from "./features/courses/CourseListPage";
import MyLearningPage from "./features/courses/MyLearningPage";
import CourseDetailsPage from "./features/courses/CourseDetailsPage";
import SupportPage from "./features/support/SupportPage";
import AITutorPage from "./features/ai-tutor/AITutorPage";

const navigation = [
  { to: "/", label: "Home", icon: Home },
  { to: "/courses", label: "Explore", icon: Compass },
  { to: "/my-learning", label: "My learning", icon: BookOpen },
  { to: "/tutor", label: "AI tutor", icon: Sparkles },
  { to: "/support", label: "Help", icon: CircleHelp },
];

function HomePage({ user }: { user: User | null }) {
  return (
    <>
      <section className="welcome">
        <div>
          <p className="eyebrow">YOUR LEARNING SPACE</p>
          <h1>{user?.email ? `Welcome back, ${user.email.split("@")[0]}.` : <>Small scrolls.<br />Big progress.</>}</h1>
          <p className="intro">{user ? "Your learning journey is ready to continue when course services are configured." : "Build a learning habit that moves you forward, one lesson at a time."}</p>
          <Link className="button" to="/courses">Explore courses <span aria-hidden="true">→</span></Link>
        </div>
        <div className="welcome-mark" aria-hidden="true"><BookOpen size={68} strokeWidth={1.2} /></div>
      </section>
      <section className="section">
        <div className="section-heading">
          <div><p className="eyebrow">GET STARTED</p><h2>Your learning, all in one place</h2></div>
        </div>
        <div className="cards">
          <article className="card">
            <div className="icon-tile blue"><Compass /></div>
            <h3>Find your next course</h3>
            <p>Explore courses and discover a topic worth your time.</p>
            <Link to="/courses" className="text-link">Browse courses <span aria-hidden="true">→</span></Link>
          </article>
          <article className="card">
            <div className="icon-tile teal"><Sparkles /></div>
            <h3>Learn at your pace</h3>
            <p>Your enrollments and lesson progress will appear here after sign-in is configured.</p>
            <span className="muted-link">Learning dashboard</span>
          </article>
          <article className="card">
            <div className="icon-tile lavender"><LockKeyhole /></div>
            <h3>Your account, protected</h3>
            <p>Secure sign-in and learning features become available when Firebase is configured.</p>
            <span className="status-pill">Setup required</span>
          </article>
        </div>
      </section>
      <p className="notice"><LockKeyhole size={16} /> This app is not connected to Firebase yet. No account or course data is being simulated.</p>
    </>
  );
}

function App() {
  const services = getFirebaseServices();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!services) return;
    return onAuthStateChanged(services.auth, setUser);
  }, [services]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/" aria-label="ScrollSmart home">
          <span className="brand-icon"><BookOpen size={21} /></span>
          <span>Scroll<span className="brand-accent">Smart</span><small>SCROLL · LEARN · WIN</small></span>
        </Link>
        <div className="topbar-actions">
          {user && services
            ? <button className="account-link" onClick={() => signOut(services.auth)}>Sign out</button>
            : <Link className="account-link" to="/login">Sign in</Link>}
        </div>
      </header>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage user={user} />} />
          <Route path="/login" element={<SignInPage />} />
          <Route path="/courses" element={<CourseListPage />} />
          <Route path="/courses/:courseId" element={<CourseDetailsPage signedIn={Boolean(user)} />} />
          <Route path="/my-learning" element={<MyLearningPage signedIn={Boolean(user)} />} />
          <Route path="/tutor" element={<AITutorPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="*" element={<section className="section"><p className="eyebrow">COMING IN A LATER PHASE</p><h1>{navigation.find((item) => item.to === window.location.pathname)?.label ?? "Learning"}</h1><p className="intro">This learning workflow is not implemented yet.</p><Link className="text-link" to="/">Return home <span aria-hidden="true">→</span></Link></section>} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Student navigation">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
            <Icon size={20} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default App;
