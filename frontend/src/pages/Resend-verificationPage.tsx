import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { resend_verification } from '../api-client';
import type { ResendVerificationRequest } from '../types';
export default function ResendVerificationPage() {
  const [form, setForm] = useState<ResendVerificationRequest>({ email: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await resend_verification(form);
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✉️</div>
            <h1 className="auth-title">Email Sent!</h1>
            <p className="auth-subtitle">
              We've sent a new verification link to <strong>{form.email}</strong>.
            </p>
            <Link to="/register" className="link">Back to registration</Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Resend Verification</h1>
        <p className="auth-subtitle">Enter your email to receive a new verification link</p>
        {error && <div className="message-box message-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ email: e.target.value })}
              placeholder="your@email.com"
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Sending...' : 'Send Verification Email'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--color-text-muted)' }}>
          Don't have an account? <Link to="/register" className="link">Register</Link>
        </p>
      </div>
    </div>
  );
}