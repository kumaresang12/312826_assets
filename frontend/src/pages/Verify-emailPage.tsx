import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { verify_email, resend_verification } from '../api-client';
export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  useEffect(() => {
    if (token) {
      verify_email({ token })
        .then((res) => {
          setStatus('success');
          setMessage(res.message || 'Email verified successfully!');
        })
        .catch((err) => {
          setStatus('error');
          setMessage((err as Error).message || 'Verification failed');
        });
    } else {
      setStatus('error');
      setMessage('No verification token provided');
    }
  }, [token]);
  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail) return;
    setResendLoading(true);
    setResendMessage('');
    try {
      const res = await resend_verification({ email: resendEmail });
      setResendMessage(res.message || 'Verification email sent!');
    } catch (err) {
      setResendMessage((err as Error).message || 'Failed to resend');
    } finally {
      setResendLoading(false);
    }
  };
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">{status === 'success' ? '✅' : status === 'error' ? '❌' : '⏳'}</div>
            <h1 className="auth-title">
              {status === 'loading' ? 'Verifying...' : status === 'success' ? 'Email Verified!' : 'Verification Failed'}
            </h1>
            <p className="auth-subtitle">{message}</p>
          </div>
          {status === 'success' && (
            <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
              Continue to Login
            </Link>
          )}
          {status === 'error' && (
            <div style={{ marginTop: 24 }}>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
                Didn't receive the email? Request a new one:
              </p>
              <form onSubmit={handleResend}>
                <div className="form-group">
                  <input
                    type="email"
                    className="form-input"
                    placeholder="Enter your email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-secondary" style={{ width: '100%' }} disabled={resendLoading}>
                  {resendLoading ? 'Sending...' : 'Resend Verification'}
                </button>
                {resendMessage && <p style={{ fontSize: 13, marginTop: 12, textAlign: 'center' }}>{resendMessage}</p>}
              </form>
            </div>
          )}
          <div className="auth-footer">
            <Link to="/login">Back to Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}