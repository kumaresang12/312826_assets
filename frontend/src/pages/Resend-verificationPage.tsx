import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { resend_verification } from '../api-client';
export default function ResendVerificationPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError(null);
    try {
      await resend_verification({ email });
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message || 'Failed to send verification email');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">A</div>
          <h1 className="auth-title">Resend Verification</h1>
          <p className="auth-subtitle">Enter your email to receive a new verification link</p>
        </div>
        {success ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, background: 'var(--success-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width="32" height="32" fill="none" stroke="var(--success)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>Verification email sent! Check your inbox.</p>
            <Link to="/login" className="btn btn-primary">Back to Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <div className="toast error" style={{ position: 'relative', marginBottom: 20 }}>{error}</div>}
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? 'Sending...' : 'Send Verification Email'}
            </button>
            <div className="auth-footer">
              <Link to="/login" className="link">Back to Login</Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}