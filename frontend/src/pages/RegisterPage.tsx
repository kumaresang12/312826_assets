import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api-client';
import type { RegisterRequest } from '../types';
export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterRequest>({ email: '', password: '', first_name: '', last_name: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.email) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email format';
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (!form.first_name) errs.first_name = 'First name is required';
    if (!form.last_name) errs.last_name = 'Last name is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form);
      setToast({ type: 'success', message: 'Registration successful! Please check your email.' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <div className="auth-card">
        <div className="auth-logo">
          <h1>AuthManager</h1>
          <p>Create your account</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">First Name<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.first_name ? 'error' : ''}`}
              placeholder="Enter first name"
              value={form.first_name}
              onChange={e => setForm({ ...form, first_name: e.target.value })}
            />
            {errors.first_name && <div className="form-error">{errors.first_name}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Last Name<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.last_name ? 'error' : ''}`}
              placeholder="Enter last name"
              value={form.last_name}
              onChange={e => setForm({ ...form, last_name: e.target.value })}
            />
            {errors.last_name && <div className="form-error">{errors.last_name}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Email<span className="required">*</span></label>
            <input
              type="email"
              className={`form-input ${errors.email ? 'error' : ''}`}
              placeholder="Enter your email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Password<span className="required">*</span></label>
            <input
              type="password"
              className={`form-input ${errors.password ? 'error' : ''}`}
              placeholder="Create a password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <div className="auth-links">
          <Link to="/login">← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}