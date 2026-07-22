import { useState, FormEvent } from 'react';
import { Ticket } from 'lucide-react';
import { login } from '../api-client';
import type { LoginRequest, User, UserRole } from '../types';

interface LoginProps {
  onLogin: (user: User, token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [formData, setFormData] = useState<LoginRequest>({
    email: '',
    password: '',
    role: undefined,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await login(formData);
      onLogin(response.user, response.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const demoCredentials = [
    { role: 'admin', email: 'admin@example.com', password: 'admin123' },
    { role: 'agent', email: 'agent1@example.com', password: 'agent123' },
    { role: 'employee', email: 'employee@example.com', password: 'employee123' },
  ];

  const fillCredentials = (email: string, password: string) => {
    setFormData({ ...formData, email, password });
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <Ticket size={40} />
          </div>
          <h1 className="login-title">Service Request Tracker</h1>
          <p className="login-subtitle">Sign in to manage your service requests</p>
        </div>

        {error && (
          <div className="login-error">
            {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label form-label-required" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label form-label-required" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              minLength={8}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="role">
              Role (optional)
            </label>
            <select
              id="role"
              className="form-select"
              value={formData.role || ''}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole || undefined })}
              disabled={loading}
            >
              <option value="">Auto-detect</option>
              <option value="employee">Employee</option>
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg login-submit"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner" style={{ width: 16, height: 16 }} />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="login-demo">
          <p className="login-demo-title">Demo Credentials</p>
          <div className="demo-credentials">
            {demoCredentials.map((cred) => (
              <button
                key={cred.role}
                type="button"
                className="demo-credential"
                onClick={() => fillCredentials(cred.email, cred.password)}
                style={{ cursor: 'pointer', border: 'none', width: '100%' }}
              >
                <span className="demo-credential-role">{cred.role}</span>
                <span className="demo-credential-email">{cred.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
