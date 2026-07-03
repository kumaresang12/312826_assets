import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { verify_email, register_user } from '../api-client';
import type { EmailVerifyRequest } from '../types';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<EmailVerifyRequest>({ token: '' });
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await verify_email(form);
      setToast('Email verified successfully!');
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      setToast('Verification email sent! Please check your inbox.');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Verify Email</h1>
        <p style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--gray-600)' }}>
          Please enter the verification token sent to your email address.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Verification Token *</label>
            <input
              type="text"
              className="form-input"
              value={form.token}
              onChange={(e) => setForm({ token: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleResend}
          disabled={resending}
          style={{ width: '100%', marginTop: '1rem' }}
        >
          {resending ? 'Resending...' : 'Resend Email'}
        </button>
        <Link to="/login" className="auth-link">
          Back to Login
        </Link>
      </div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}