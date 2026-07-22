import { useState } from 'react';
import { Headphones, User, Shield, Users } from 'lucide-react';
import { login } from '../api-client';
import type { UserRole, User as UserType } from '../types';

interface LoginProps {
  onLogin: (user: UserType, token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('employee');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await login({ email, password, role });
      onLogin(response.user, response.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const roles: { value: UserRole; label: string; icon: typeof User }[] = [
    { value: 'employee', label: 'Employee', icon: User },
    { value: 'agent', label: 'Agent', icon: Headphones },
    { value: 'admin', label: 'Admin', icon: Shield },
  ];

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <div className="login-logo-icon">
              <Users size={24} />
            </div>
            <span className="login-title">Service Request Tracker</span>
          </div>
          <p className="login-subtitle">Sign in to manage your service requests</p>
        </div>

        <div className="login-body">
          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Select Role</label>
              <div className="role-selector">
                {roles.map(({ value, label, icon: Icon }) => (
                  <div
                    key={value}
                    className={`role-option ${role === value ? 'selected' : ''}`}
                    onClick={() => setRole(value)}
                  >
                    <div className="role-option-icon">
                      <Icon size={20} />
                    </div>
                    <span className="role-option-label">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label required">Email</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Password</label>
              <input
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="form-hint" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <strong>Demo Accounts:</strong><br />
            Admin: admin@servicedesk.com<br />
            Agent: john.doe@servicedesk.com<br />
            Employee: alice.johnson@company.com<br />
            Password: password123
          </div>
        </div>
      </div>
    </div>
  );
}
