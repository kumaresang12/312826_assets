import { Link } from "react-router-dom";
import { Package, CheckCircle, Shield, Zap } from "lucide-react";

export default function Landing() {
  return (
    <div className="landing-container">
      <header className="landing-header">
        <div className="landing-logo">
          <Package size={28} />
          <span>Item Manager</span>
        </div>
        <nav className="landing-nav">
          <Link to="/login" className="btn btn-ghost">
            Sign in
          </Link>
          <Link to="/register" className="btn btn-primary">
            Get started
          </Link>
        </nav>
      </header>

      <main className="landing-hero">
        <div className="landing-hero-content">
          <h1>Organize Your Items with Ease</h1>
          <p>
            A simple, powerful tool to manage your items, tasks, and projects.
            Stay organized and boost your productivity with our intuitive interface.
          </p>
          <div className="landing-hero-buttons">
            <Link to="/register" className="btn btn-primary btn-lg">
              Start for free
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Sign in to your account
            </Link>
          </div>
        </div>
      </main>

      <section style={{ padding: "var(--space-16) var(--space-8)", backgroundColor: "white" }}>
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: "var(--font-size-2xl)", fontWeight: "var(--font-weight-bold)", marginBottom: "var(--space-12)", color: "var(--color-gray-900)" }}>
            Everything you need to stay organized
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "var(--space-8)" }}>
            <div style={{ textAlign: "center", padding: "var(--space-6)" }}>
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "56px", height: "56px", borderRadius: "var(--radius-xl)", backgroundColor: "var(--color-primary-50)", marginBottom: "var(--space-4)" }}>
                <CheckCircle size={28} color="var(--color-primary-600)" />
              </div>
              <h3 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-semibold)", marginBottom: "var(--space-2)", color: "var(--color-gray-900)" }}>
                Simple Item Management
              </h3>
              <p style={{ color: "var(--color-gray-500)" }}>
                Create, update, and organize your items with just a few clicks. Track status and stay on top of everything.
              </p>
            </div>

            <div style={{ textAlign: "center", padding: "var(--space-6)" }}>
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "56px", height: "56px", borderRadius: "var(--radius-xl)", backgroundColor: "var(--color-success-50)", marginBottom: "var(--space-4)" }}>
                <Shield size={28} color="var(--color-success-600)" />
              </div>
              <h3 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-semibold)", marginBottom: "var(--space-2)", color: "var(--color-gray-900)" }}>
                Secure & Private
              </h3>
              <p style={{ color: "var(--color-gray-500)" }}>
                Your data is private and secure. Only you can see and manage your items with our authentication system.
              </p>
            </div>

            <div style={{ textAlign: "center", padding: "var(--space-6)" }}>
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "56px", height: "56px", borderRadius: "var(--radius-xl)", backgroundColor: "var(--color-warning-50)", marginBottom: "var(--space-4)" }}>
                <Zap size={28} color="var(--color-warning-600)" />
              </div>
              <h3 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-semibold)", marginBottom: "var(--space-2)", color: "var(--color-gray-900)" }}>
                Fast & Responsive
              </h3>
              <p style={{ color: "var(--color-gray-500)" }}>
                Works seamlessly on any device. Access your items from desktop, tablet, or mobile with the same great experience.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer style={{ padding: "var(--space-8)", borderTop: "1px solid var(--color-gray-200)", textAlign: "center", color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>
        <p>&copy; {new Date().getFullYear()} Item Manager. All rights reserved.</p>
      </footer>
    </div>
  );
}
