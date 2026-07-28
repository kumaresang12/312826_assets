import { useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { MessageSquare, BarChart3 } from "lucide-react";
import FeedbackForm from "./components/FeedbackForm";
import PasswordGate from "./components/PasswordGate";
import FeedbackList from "./components/FeedbackList";

function ViewFeedbackPage() {
  const [authToken, setAuthToken] = useState<string | null>(null);

  const handleLogout = () => {
    setAuthToken(null);
  };

  if (!authToken) {
    return <PasswordGate onAuthenticated={setAuthToken} />;
  }

  return <FeedbackList token={authToken} onLogout={handleLogout} />;
}

export default function App() {
  const location = useLocation();

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="navbar-brand">
            <MessageSquare size={24} />
            <span>Feedback Portal</span>
          </div>
          <div className="navbar-links">
            <Link
              to="/"
              className={`nav-link ${location.pathname === "/" ? "nav-link-active" : ""}`}
            >
              <MessageSquare size={18} />
              <span>Submit Feedback</span>
            </Link>
            <Link
              to="/view"
              className={`nav-link ${location.pathname === "/view" ? "nav-link-active" : ""}`}
            >
              <BarChart3 size={18} />
              <span>View Feedback</span>
            </Link>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<FeedbackForm />} />
          <Route path="/view" element={<ViewFeedbackPage />} />
        </Routes>
      </main>

      <footer className="footer">
        <p>&copy; {new Date().getFullYear()} Feedback Portal. All rights reserved.</p>
      </footer>
    </div>
  );
}
