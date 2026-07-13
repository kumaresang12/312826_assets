import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { verify_student_email, resend_verification_email } from '../api-client';
import type { VerifyEmailInput } from '../types';

export default function VerifyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<VerifyEmailInput>({ token: '' });
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      await verify_student_email(id, form);
      setToast('Email verified successfully! Your application is now under review.');
      setTimeout(() => navigate('/admin/dashboard'), 2000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!id) return;

    setResending(true);
    setError(null);

    try {
      await resend_verification_email(id);
      setToast('Verification email sent! Please check your inbox.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setResending(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Email Verification</h1>
        <p className="page-description">Enter the verification token sent to your email</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label className="form-label" htmlFor="token">
              Verification Token *
            </label>
            <input
              type="text"
              id="token"
              name="token"
              value={form.token}
              onChange={handleChange}
              className="form-input"
              required
              minLength={32}
              maxLength={32}
              placeholder="Enter the 32-character token from your email"
            />
          </div>

          {error && (
            <div className="form-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', marginBottom: '1rem' }}
          >
            {loading ? 'Verifying...' : 'Verify Email'}
          </button>

          <div style={{ textAlign: 'center' }}>
            <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>
              Didn't receive the email?
            </p>
            <button
              type="button"
              onClick={handleResend}
              className="btn btn-secondary"
              disabled={resending}
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}