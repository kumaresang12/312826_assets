import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { verify_email, resend_verification } from '../api-client';
export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided.');
      return;
    }
    const doVerify = async () => {
      try {
        await verify_email({ token });
        setStatus('success');
        setMessage('Email verified successfully! Redirecting to login...');
        setTimeout(() => navigate('/login'), 3000);
      } catch (err) {
        setStatus('error');
        setMessage((err as Error).message || 'Verification failed');
      }
    };
    doVerify();
  }, [searchParams, navigate]);
  const handleResend = async () => {
    if (!email) {
      setToast({ type: 'error', message: 'Please enter your email' });
      return;
    }
    setResending(true);
    try {
      await resend_verification({ email });
      setToast({ type: 'success', message: 'Verification email sent!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setResending(false);
    }
  };
  return (
    <div className="auth-container">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <div className="auth-card">
        <div className="auth-logo">
          <h1>AuthManager</h1>
          <p>Email Verification</p>
        </div>
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          {status === 'verifying' && (
            <>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
              <p>Verifying your email...</p>
            </>
          )}
          {status === 'success' && (
            <>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
              <p style={{ color: 'var(--success)' }}>{message}</p>
            </>
          )}
          {status === 'error' && (
            <>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>❌</div>
              <p style={{ color: 'var(--error)', marginBottom: '20px' }}>{message}</p>
              <div className="form-group">
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your email to resend"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" onClick={handleResend} disabled={resending}>
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </>
          )}
        </div>
        <div className="auth-links">
          <Link to="/login">← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}