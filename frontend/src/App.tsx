import { Routes, Route, Link, useLocation } from "react-router-dom";
import { MessageSquare, BarChart3, Send } from "lucide-react";
import FeedbackPage from "./pages/FeedbackPage";
import DashboardPage from "./pages/DashboardPage";

function Sidebar() {
  const location = useLocation();

  const navItems = [
    { path: "/", label: "Submit Feedback", icon: Send },
    { path: "/dashboard", label: "Dashboard", icon: BarChart3 },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <MessageSquare size={24} />
          </div>
          <span className="sidebar-logo-text">Feedback Hub</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <p className="nav-section-title">Navigation</p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${isActive ? "active" : ""}`}
            >
              <Icon className="nav-link-icon" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export default function App() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<FeedbackPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </main>
    </div>
  );
}
