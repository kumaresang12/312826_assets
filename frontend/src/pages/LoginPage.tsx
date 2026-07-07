import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api-client';
import type { LoginRequest } from '../types';

export default function LoginPage() {
  const [form, setForm] = useState<LoginRequest>({ access_code: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.access_code.length < 6 || form.access_code.length > 8) {
      setError('Access code must be 6-8 characters long');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await login(form);
      localStorage.setItem('token', response.token);
      localStorage.setItem('student_id', response.student_id);
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const validateAccessCode = () => {
    if (form.access_code && (form.access_code.length < 6 || form.access_code.length > 8)) {
      setError('Access code must be 6-8 characters long');
    } else {
      setError(null);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">Parent Portal Login</h1>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Access Code</label>
            <input
              type="text"
              className="input"
              value={form.access_code}
              onChange={(e) => setForm({ access_code: e.target.value })}
              onBlur={validateAccessCode}
              maxLength={8}
              required
            />
          </div>
          {error && (
            <div style={{ color: 'var(--error)', marginBottom: '1rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.875rem' }}
        >
          Forgot your access code?
        </button>

        {showHelp && (
          <div className="modal">
            <div className="modal-content">
              <div className="modal-header">
                <h3 className="modal-title">Need Help?</h3>
                <button className="close-btn" onClick={() => setShowHelp(false)}>&times;</button>
              </div>
              <div>
                <p>If you've forgotten your access code, please contact the school office:</p>
                <ul style={{ marginTop: '1rem', paddingLeft: '1.5rem' }}>
                  <li>Phone: (555) 123-4567</li>
                  <li>Email: office@school.edu</li>
                  <li>Office Hours: 8:00 AM - 4:00 PM</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}