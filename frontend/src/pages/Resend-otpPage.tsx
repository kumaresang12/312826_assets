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
    if (!email) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    setError(null);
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
        <div className="auth-card">
          <div className="auth-logo">
            <h1>Neo Student</h1>
          </div>
          <h2 className="auth-title">Code Sent!</h2>
          <p className="auth-subtitle">Check your email for the verification code</p>
          <Link to="/verify" state={{ email }} className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            Enter Code
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Neo Student</h1>
        </div>
        <h2 className="auth-title">Resend Verification Code</h2>
        <p className="auth-subtitle">Enter your email to receive a new code</p>
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', textAlign: 'center', fontSize: '0.875rem' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={email}
              onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Sending...' : 'Send Code'}
          </button>
        </form>
        <div className="auth-link">
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}