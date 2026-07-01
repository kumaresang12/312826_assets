import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verify_email, resend_verification } from '../api-client';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided');
      return;
    }
    const doVerify = async () => {
      try {
        const res = await verify_email({ token });
        setStatus('success');
        setMessage(res.message);
      } catch (err) {
        setStatus('error');
        try {
          const errData = JSON.parse((err as Error).message);
          setMessage(errData.message || 'Verification failed');
        } catch {
          setMessage((err as Error).message);
        }
      }
    };
    doVerify();
  }, [token]);

  const handleResend = async () => {
    if (!email) {
      setResendMessage('Please enter your email address');
      return;
    }
    setResending(true);
    setResendMessage('');
    try {
      const res = await resend_verification({ email });
      setResendMessage(res.message);
    } catch (err) {
      try {
        const errData = JSON.parse((err as Error).message);
        setResendMessage(errData.message || 'Failed to resend');
      } catch {
        setResendMessage((err as Error).message);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card verify-page">
        {status === 'loading' && (
          <>
            <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
            <h1>Verifying Email...</h1>
            <p>Please wait while we verify your email address.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <h1>✅ Email Verified!</h1>
            <p>{message}</p>
            <div className="alert alert-success">
              Your email has been verified successfully. You can now log in to your account.
            </div>
            <Link to="/login" className="btn btn-primary btn-block">
              Go to Login
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <h1>❌ Verification Failed</h1>
            <div className="alert alert-error">{message}</div>
            <p>If your verification link has expired, you can request a new one.</p>
            <div className="form-group" style={{ marginTop: '1.5rem' }}>
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
              />
            </div>
            <button className="btn btn-secondary btn-block" onClick={handleResend} disabled={resending}>
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            {resendMessage && (
              <div className={`alert ${resendMessage.includes('sent') ? 'alert-success' : 'alert-info'}`} style={{ marginTop: '1rem' }}>
                {resendMessage}
              </div>
            )}
            <div className="auth-footer">
              <Link to="/login">Back to Login</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}