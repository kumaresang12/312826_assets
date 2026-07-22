/**
 * Login Screen Component
 * Handles user authentication with email, password, and role selection
 */

import { useState } from 'react';
import { Ticket, Lock, Mail, ChevronDown, Loader } from 'lucide-react';
import type { UserRole } from '../types';
import { login } from '../api-client';
import type { User } from '../types';

interface LoginProps {
  onLogin: (user: User, token: string) => void;
}

interface LoginFormData {
  email: string;
  password: string;
  role: UserRole;
}

export default function Login({ onLogin }: LoginProps) {
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
    role: 'employee',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      setError('Please enter both email and password');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await login(formData);
      onLogin(response.user, response.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <Ticket size={32} />
          </div>
          <h1 className="login-title">Service Desk</h1>
          <p className="login-subtitle">Sign in to manage your service requests</p>
        </div>

        {error && (
          <div className="login-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <div style={{ position: 'relative' }}>
              <Mail 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)'
                }} 
              />
              <input
                type="email"
                id="email"
                name="email"
                className="form-input"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                disabled={loading}
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)'
                }} 
              />
              <input
                type="password"
                id="password"
                name="password"
                className="form-input"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                disabled={loading}
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="role">
              Role
            </label>
            <div style={{ position: 'relative' }}>
              <select
                id="role"
                name="role"
                className="form-select"
                value={formData.role}
                onChange={handleChange}
                disabled={loading}
                style={{ paddingRight: '40px', appearance: 'none' }}
              >
                <option value="employee">Employee</option>
                <option value="agent">Agent</option>
                <option value="admin">Admin</option>
              </select>
              <ChevronDown 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  right: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)',
                  pointerEvents: 'none'
                }} 
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary login-btn"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader size={18} className="loading-spinner" />
                Signing in...
              </>
            ) : (
              <>
                <Lock size={18} />
                Sign In
              </>
            )}
          </button>
        </form>

        <div style={{ 
          marginTop: 'var(--space-6)', 
          paddingTop: 'var(--space-6)', 
          borderTop: '1px solid var(--color-border)',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--color-text-muted)',
          textAlign: 'center'
        }}>
          <p style={{ marginBottom: 'var(--space-2)' }}>Demo Credentials:</p>
          <p>Employee: john.doe@company.com / password123</p>
          <p>Agent: mike.agent@company.com / password123</p>
          <p>Admin: admin@company.com / admin123</p>
        </div>
      </div>
    </div>
  );
}
