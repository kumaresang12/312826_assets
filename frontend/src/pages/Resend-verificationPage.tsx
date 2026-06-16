import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resend_verification } from '../api-client';
export default function ResendVerificationPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await resend_verification({ email });
      setMessage(res.message || 'Verification email sent!');
    } catch (err) {
      setError((err as Error).message || 'Failed to send');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">📧</div>
            <h1 className="auth-title">Resend Verification</h1>
            <p className="auth-subtitle">Enter your email to receive a new verification link</p>
          </div>
          <form onSubmit={handleSubmit}>
            {error && <div className="form-error" style={{ marginBottom: 16, textAlign: 'center' }}>{error}</div>}
            {message && <div style={{ color: 'var(--success)', marginBottom: 16, textAlign: 'center', fontSize: 14 }}>{message}</div>}
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending...' : 'Send Verification Email'}
            </button>
          </form>
          <div className="auth-footer">
            <Link to="/login">Back to Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}