import { useState, FormEvent } from "react";
import { ClipboardCheck, Eye, EyeOff } from "lucide-react";
import { login } from "../api-client";
import type { User, UserRole } from "../types";

interface LoginScreenProps {
  onLogin: (user: User, token: string) => void;
}

interface FormData {
  email: string;
  password: string;
  role: UserRole;
  rememberMe: boolean;
}

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
    role: "employee",
    rememberMe: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = "Please enter your email address";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = "Please enter your password";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = await login({
        email: formData.email,
        password: formData.password,
        role: formData.role,
        remember_me: formData.rememberMe,
      });

      onLogin(response.user, response.access_token);
    } catch (error) {
      setErrors({
        general:
          error instanceof Error
            ? error.message
            : "An error occurred. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <ClipboardCheck />
          </div>
          <h1 className="login-title">Service Request Tracker</h1>
          <p className="login-subtitle">Sign in to manage your requests</p>
        </div>

        <form onSubmit={handleSubmit}>
          {errors.general && (
            <div className="login-error">{errors.general}</div>
          )}

          <div className="form-group">
            <label htmlFor="email" className="form-label required">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className={`form-input ${errors.email ? "error" : ""}`}
              placeholder="you@company.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              disabled={isLoading}
              autoComplete="email"
            />
            {errors.email && <p className="form-error">{errors.email}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label required">
              Password
            </label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className={`form-input ${errors.password ? "error" : ""}`}
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                disabled={isLoading}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="form-error">{errors.password}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="role" className="form-label required">
              Role
            </label>
            <select
              id="role"
              className="form-select"
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value as UserRole })
              }
              disabled={isLoading}
            >
              <option value="employee">Employee</option>
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={formData.rememberMe}
                onChange={(e) =>
                  setFormData({ ...formData, rememberMe: e.target.checked })
                }
                disabled={isLoading}
              />
              Remember me
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="loading-spinner" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="login-footer">
          <a href="#">Forgot your password?</a>
        </div>

        {/* Demo credentials hint */}
        <div
          style={{
            marginTop: "var(--spacing-6)",
            padding: "var(--spacing-4)",
            background: "var(--bg-secondary)",
            borderRadius: "var(--radius-lg)",
            fontSize: "var(--font-size-sm)",
          }}
        >
          <strong style={{ display: "block", marginBottom: "var(--spacing-2)" }}>
            Demo Credentials:
          </strong>
          <div style={{ color: "var(--text-secondary)" }}>
            <div>Admin: admin@company.com / admin123</div>
            <div>Agent: agent1@company.com / agent123</div>
            <div>Employee: employee1@company.com / employee123</div>
          </div>
        </div>
      </div>
    </div>
  );
}
