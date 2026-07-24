import { useState } from 'react';
import { request_password_reset } from '../api-client';

export default function PasswordResetRequestPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await request_password_reset({ email });
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div>
        <div className="page-header">
          <h1>Password Reset Requested</h1>
        </div>

        <div className="card">
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--success-color)', marginBottom: '1rem' }}>
              ✓ Email Sent
            </h2>
            <p>We've sent a password reset link to {email}</p>
            <p>Please check your email and follow the instructions to reset your password.</p>
            <a href="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Return to Home
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Reset Password</h1>
        <p>Enter your email address to receive a password reset link</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              Email Address <span className="required">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your registered email address"
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <a href="/" style={{ color: 'var(--primary-color)', textDecoration: 'none' }}>
            Back to Home
          </a>
        </div>
      </div>
    </div>
  );
}