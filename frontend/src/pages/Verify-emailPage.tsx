import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verify_email, resend_verification } from '../api-client';
export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);
  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setStatus('error');
        setMessage('No verification token provided');
        return;
      }
      try {
        const response = await verify_email({ token });
        setStatus('success');
        setMessage(response.message);
      } catch (err) {
        setStatus('error');
        setMessage((err as Error).message || 'Verification failed');
      }
    };
    verifyToken();
  }, [token]);
  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    try {
      await resend_verification({ email });
      setMessage('Verification email sent! Please check your inbox.');
    } catch (err) {
      setMessage((err as Error).message || 'Failed to resend verification email');
    } finally {
      setResending(false);
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">A</div>
          <h1 className="auth-title">Email Verification</h1>
        </div>
        {status === 'loading' && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div className="loading-skeleton" style={{ width: 48, height: 48, borderRadius: '50%', margin: '0 auto 16px' }} />
            <p>Verifying your email...</p>
          </div>
        )}
        {status === 'success' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, background: 'var(--success-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width="32" height="32" fill="none" stroke="var(--success)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p style={{ marginBottom: 20, color: 'var(--text-secondary)' }}>{message}</p>
            <Link to="/login" className="btn btn-primary">Go to Login</Link>
          </div>
        )}
        {status === 'error' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, background: 'var(--error-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width="32" height="32" fill="none" stroke="var(--error)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p style={{ marginBottom: 20, color: 'var(--error)' }}>{message}</p>
            <div className="form-group" style={{ marginTop: 20, textAlign: 'left' }}>
              <label className="form-label">Resend verification email</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button className="btn btn-secondary btn-block" onClick={handleResend} disabled={resending || !email}>
              {resending ? 'Sending...' : 'Resend Verification'}
            </button>
            <div style={{ marginTop: 16 }}>
              <Link to="/login" className="link">Back to Login</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}