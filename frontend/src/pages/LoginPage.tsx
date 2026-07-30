import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api-client';
import { useAuth } from '../App';
import type { LoginRequest } from '../types';
export default function LoginPage() {
  const [form, setForm] = useState<LoginRequest>({ username: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { setAuth, setRequiresPasswordChange } = useAuth();
  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.username || form.username.length < 3) e.username = 'Username is required (min 3 characters)';
    if (!form.password || form.password.length < 8) e.password = 'Password is required (min 8 characters)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await login(form);
      setAuth(res.user, res.access_token);
      if (res.requires_password_change) {
        setRequiresPasswordChange(true);
        navigate('/change-password');
      } else {
        setRequiresPasswordChange(false);
        navigate('/dashboard');
      }
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">Efa Hospital</div>
          <p className="login-subtitle">Patient Management System</p>
        </div>
        <form onSubmit={handleSubmit}>
          {apiError && <div style={{ color: 'var(--color-danger)', marginBottom: 16, fontSize: 14 }}>{apiError}</div>}
          <div className="form-group">
            <label className="form-label">Username <span className="required">*</span></label>
            <input type="text" className={`form-input ${errors.username ? 'error' : ''}`} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            {errors.username && <div className="form-error">{errors.username}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Password <span className="required">*</span></label>
            <input type="password" className={`form-input ${errors.password ? 'error' : ''}`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? <><span className="loading-spinner"></span> Logging in...</> : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}