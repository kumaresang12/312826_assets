import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login_user } from '../api-client';
import type { LoginRequest } from '../types';

export default function LoginPage() {
  const [form, setForm] = useState<LoginRequest>({
    email: '',
    password: '',
    totp_code: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await login_user(form);
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('refresh_token', response.refresh_token);
      setToast('Login successful!');
      setTimeout(() => navigate('/expenses'), 1000);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="main-content">
      <div className="card" style={{ maxWidth: '400px', margin: '4rem auto' }}>
        <div className="card-header">
          <h2 className="card-title">Sign In</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">2FA Code (Optional)</label>
              <input
                type="text"
                className="form-control"
                value={form.totp_code}
                onChange={(e) => setForm({ ...form, totp_code: e.target.value })}
                maxLength={6}
                placeholder="Enter 6-digit code"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
          <p style={{ textAlign: 'center', marginTop: '1rem' }}>
            Don't have an account? <Link to="/register">Create one</Link>
          </p>
        </div>
      </div>
      {toast && (
        <div className={`toast ${toast.includes('successful') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}