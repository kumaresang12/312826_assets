import { useState } from "react";
import { HelpCircle, AlertCircle, Loader2 } from "lucide-react";
import { login } from "../api-client";
import type { User, UserRole } from "../types";

interface LoginProps {
  onLogin: (user: User) => void;
}

interface LoginForm {
  email: string;
  password: string;
  role: UserRole;
}

export default function Login({ onLogin }: LoginProps) {
  const [form, setForm] = useState<LoginForm>({
    email: "",
    password: "",
    role: "employee",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await login(form);
      if (response.success && response.user) {
        // Store in localStorage for session persistence
        localStorage.setItem("helpdesk_user", JSON.stringify(response.user));
        localStorage.setItem("helpdesk_token", response.token || "");
        onLogin(response.user);
      } else {
        setError(response.message || "Login failed. Please try again.");
      }
    } catch (err) {
      setError("Unable to connect. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <HelpCircle />
            <span>HelpDesk Portal</span>
          </div>
          <p className="login-subtitle">
            Sign in to manage service requests
          </p>
        </div>

        {error && (
          <div className="login-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label required" htmlFor="email">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-input"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label required" htmlFor="password">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              className="form-input"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={8}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label required" htmlFor="role">
              Sign in as
            </label>
            <select
              id="role"
              name="role"
              className="form-select"
              value={form.role}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="employee">Employee</option>
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="loading-spinner" size={18} />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="text-center mt-4 text-sm text-muted">
          <p>Demo credentials:</p>
          <p>admin@helpdesk.com / password123</p>
        </div>
      </div>
    </div>
  );
}
