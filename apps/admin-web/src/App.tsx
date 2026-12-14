import { Activity, Bell, BookOpen, CircleHelp, CreditCard, LayoutDashboard, LockKeyhole, Shield, Users } from "lucide-react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { useEffect, useState } from "react";
import type { AdminIdentity } from "@scrollsmart/shared-types";
import SignInPage from "./SignInPage";
import { adminFirebase } from "./firebase";
import CourseManagementPage from "./features/courses/CourseManagementPage";
import SettlementPage from "./features/settlement/SettlementPage";

const links = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Students", icon: Users },
  { label: "Courses", icon: BookOpen },
  { label: "Payments", icon: CreditCard },
  { label: "Support", icon: CircleHelp },
];

export default function App() {
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const services = adminFirebase;
    if (!services) return;
    let active = true;
    const unsubscribe = onAuthStateChanged(services.auth, async (user) => {
      if (!user) {
        if (active) setAdmin(null);
        return;
      }

      try {
        const getAdminSession = httpsCallable<void, AdminIdentity>(services.functions, "getAdminSession");
        const result = await getAdminSession();
        if (active) {
          setAdmin(result.data);
          setSessionError("");
        }
      } catch {
        if (active) {
          setAdmin(null);
          setSessionError("This account does not have active administrator access.");
        }
        await signOut(services.auth);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="ScrollSmart dashboard">
          <span className="brand-icon"><BookOpen size={20} /></span>
          <span>Scroll<span>Smart</span><small>ADMIN CONSOLE</small></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Administration navigation">
          {links.map(({ label, icon: Icon }, index) => (
            <NavLink key={label} to={index === 0 ? "/" : `/${label.toLowerCase()}`} end={index === 0} className={({ isActive }) => isActive ? "side-link selected" : "side-link"}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
          {admin?.role === "superAdmin" && (
            <>
              <NavLink to="/administrators" className={({ isActive }) => isActive ? "side-link selected" : "side-link"}><Shield size={18} /><span>Administrators</span></NavLink>
              <NavLink to="/audit-logs" className={({ isActive }) => isActive ? "side-link selected" : "side-link"}><Activity size={18} /><span>Audit logs</span></NavLink>
            </>
          )}
          {!admin && <Link to="/login" className="side-link"><LockKeyhole size={18} /><span>Sign in</span></Link>}
        </nav>
        <div className="sidebar-bottom">
          <span className="workspace-label">ACCESS</span>
          <div className="role-card"><Shield size={17} /><div><strong>{admin?.role === "superAdmin" ? "Super Admin" : admin?.role === "manager" ? "Manager" : "Not signed in"}</strong><small>{admin?.active ? "Verified by backend" : "Role verification required"}</small></div></div>
          {admin && <button className="logout-button" onClick={() => adminFirebase && signOut(adminFirebase.auth)}>Sign out</button>}
          {sessionError && <p className="session-error" role="status">{sessionError}</p>}
        </div>
      </aside>
      <main className="dashboard">
        <Routes>
          <Route path="/login" element={<SignInPage />} />
          <Route path="/" element={<DashboardOverview admin={admin} />} />
          <Route path="/courses" element={<CourseManagementPage />} />
          <Route path="/settlement" element={admin ? <SettlementPage /> : <UnavailablePage />} />
          <Route path="*" element={<UnavailablePage />} />
        </Routes>
      </main>
    </div>
  );
}

function DashboardOverview({ admin }: { admin: AdminIdentity | null }) {
  return (
    <>
        <header className="header">
          <div><p className="crumb">ADMINISTRATION <span>/</span> OVERVIEW</p><h1>Dashboard overview</h1></div>
          <button className="icon-button" aria-label="Notifications" disabled><Bell size={19} /></button>
        </header>
        <section className="welcome-card">
          <div><p className="eyebrow">SCROLL · LEARN · WIN</p><h2>Welcome to ScrollSmart</h2><p>Platform operations will appear here after Firebase and trusted admin access are configured.</p></div>
          <div className="welcome-symbol"><Activity size={40} /></div>
        </section>
        <section className="panel">
          <div className="panel-icon"><LockKeyhole size={21} /></div>
          <div><h2>{admin ? `Signed in as ${admin.role === "superAdmin" ? "Super Admin" : "Manager"}` : "Admin data is protected"}</h2><p>{admin ? "Your administrator identity was verified by a trusted backend function. Operational data APIs are not implemented yet." : "There are no demo statistics. Sign in with an active, server-provisioned administrator account to continue."}</p></div>
        </section>
        <p className="footnote">No student, financial, or operational data is loaded or simulated.</p>
    </>
  );
}

function UnavailablePage() {
  const location = useLocation();
  const label = links.find((item) => `/${item.label.toLowerCase()}` === location.pathname)?.label ?? "Administration";
  return <section className="unavailable-page"><p className="crumb">ADMINISTRATION <span>/</span> {label.toUpperCase()}</p><h1>{label}</h1><p>This workflow is not implemented yet. No sample records are displayed.</p><Link to="/" className="back-link">Return to dashboard</Link></section>;
}
