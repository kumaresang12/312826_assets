import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import { useAuth } from "../App";
import { login } from "../api-client";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setUser, setToken } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await login({ username, password });
      if (response.success && response.data && response.token) {
        setUser(response.data);
        setToken(response.token);
        navigate(response.data.role === "admin" ? "/admin" : "/teacher");
      } else {
        setError(response.message || "Invalid credentials");
      }
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="login-logo">
            <CheckCircle size={32} />
          </div>
          <h1 className="login-title">Student Attendance Tracker</h1>
          <p className="login-subtitle">Sign in to manage attendance</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? <span className="spinner" /> : "Sign In"}
          </button>
        </form>

        <div className="login-demo">
          <p className="login-demo-title">Demo Credentials</p>
          <div className="login-demo-credentials">
            <p>
              <strong>Admin:</strong> <code>admin</code> / <code>admin123</code>
            </p>
            <p>
              <strong>Teacher:</strong> <code>jsmith</code> / <code>teacher123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
