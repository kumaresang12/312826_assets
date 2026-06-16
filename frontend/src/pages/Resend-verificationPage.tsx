import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resend_verification } from '../api-client';
export default function ResendVerificationPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setToast({ type: 'error', message: 'Please enter your email' });
      return;
    }
    setLoading(true);
    try {
      await resend_verification({ email });
      setToast({ type: 'success', message: 'Verification email sent!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <div className="auth-card">
        <div className="auth-logo">
          <h1>AuthManager</h1>
          <p>Resend Verification Email</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending...' : 'Resend Email'}
          </button>
        </form>
        <div className="auth-links">
          <Link to="/login">← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}