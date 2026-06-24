import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resend_verification } from '../api-client';
export default function ResendVerificationPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const result = await resend_verification({ email });
      setMessage(result.message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Resend Verification</h1>
        <p className="auth-subtitle">Enter your email to receive a new verification link</p>
        {message && <div className="message-box success" style={{ marginBottom: '20px' }}>{message}</div>}
        {error && <div className="message-box error" style={{ marginBottom: '20px' }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending...' : 'Send Verification Email'}
          </button>
        </form>
        <div className="auth-footer">
          <Link to="/login" className="auth-link">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}