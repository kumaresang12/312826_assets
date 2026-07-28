import { useState, useCallback } from "react";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { MessageSquareText, ListChecks, PenLine } from "lucide-react";
import { FeedbackForm } from "./components/FeedbackForm";
import { FeedbackList } from "./components/FeedbackList";
import "./App.css";

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link to={to} className={`nav-link ${isActive ? "active" : ""}`}>
      {children}
    </Link>
  );
}

function HomePage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleFeedbackSubmitted = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Product Feedback</h1>
        <p className="page-description">
          We value your opinion! Share your experience with our product and help us improve.
        </p>
      </div>

      <div className="two-column-layout">
        <div className="sidebar">
          <FeedbackForm onSuccess={handleFeedbackSubmitted} />
        </div>
        <div>
          <FeedbackList refreshTrigger={refreshTrigger} />
        </div>
      </div>
    </>
  );
}

function SubmitPage() {
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Submit Feedback</h1>
        <p className="page-description">
          Tell us about your experience with our product. Your feedback helps us improve!
        </p>
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <FeedbackForm />
      </div>
    </>
  );
}

function ViewPage() {
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">All Feedback</h1>
        <p className="page-description">
          See what other customers are saying about our product.
        </p>
      </div>

      <FeedbackList />
    </>
  );
}

function AppContent() {
  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-content">
          <Link to="/" className="app-logo">
            <div className="logo-icon">
              <MessageSquareText size={18} />
            </div>
            <span className="logo-text">Product Feedback</span>
          </Link>

          <nav className="app-nav">
            <NavLink to="/">
              <ListChecks size={18} />
              Overview
            </NavLink>
            <NavLink to="/submit">
              <PenLine size={18} />
              Submit
            </NavLink>
            <NavLink to="/feedback">
              <MessageSquareText size={18} />
              View All
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="app-main">
        <div className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/submit" element={<SubmitPage />} />
            <Route path="/feedback" element={<ViewPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <BrowserRouter basename={basename}>
      <AppContent />
    </BrowserRouter>
  );
}
