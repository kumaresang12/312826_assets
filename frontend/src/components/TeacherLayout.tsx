import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { ClipboardCheck, LogOut, CheckCircle } from "lucide-react";
import { useAuth } from "../App";
import { logout } from "../api-client";

export default function TeacherLayout() {
  const { user, setUser, setToken } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    setUser(null);
    setToken(null);
    navigate("/login");
  }

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <CheckCircle size={20} />
          </div>
          <span className="sidebar-logo-text">Attendance</span>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section">
            <div className="sidebar-section-title">Menu</div>
            <Link
              to="/teacher/attendance"
              className={`sidebar-nav-item ${
                location.pathname.includes("attendance") ? "active" : ""
              }`}
            >
              <ClipboardCheck size={20} />
              <span>Mark Attendance</span>
            </Link>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {user?.first_name?.charAt(0)}
              {user?.last_name?.charAt(0)}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">
                {user?.first_name} {user?.last_name}
              </div>
              <div className="sidebar-user-role">{user?.role}</div>
            </div>
            <button
              className="btn btn-ghost btn-icon"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="app-main">
        <div className="app-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
