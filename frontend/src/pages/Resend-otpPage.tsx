import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resend_otp } from '../api-client';
export default function ResendOtpPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    try {
      await resend_otp({ email });
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card text-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" width="64" height="64" style={{ margin: '0 auto 1rem' }}>
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
          <h1 style={{ marginBottom: '0.5rem' }}>OTP Sent!</h1>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>Check your email for the verification code.</p>
          <Link to="/verify-email" state={{ email }} className="btn btn-primary">Continue to Verify</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Resend OTP</h1>
          <p>Enter your email to receive a new verification code</p>
        </div>
        {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" required />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner"></span> Sending...</> : 'Resend OTP'}
          </button>
        </form>
        <p className="text-center mt-2">
          <Link to="/verify-email" className="link">Back to Verification</Link>
        </p>
      </div>
    </div>
  );
}