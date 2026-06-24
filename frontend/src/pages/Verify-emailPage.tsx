import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verify_email, resend_verification } from '../api-client';
export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided.');
      return;
    }
    const verifyToken = async () => {
      try {
        const result = await verify_email({ token });
        setStatus('success');
        setMessage(result.message || 'Your email has been verified successfully!');
      } catch (e) {
        setStatus('error');
        setMessage((e as Error).message || 'Verification failed. The link may have expired.');
      }
    };
    verifyToken();
  }, [searchParams]);
  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResendLoading(true);
    setResendMessage(null);
    try {
      const result = await resend_verification({ email: resendEmail });
      setResendMessage(result.message);
      setShowResend(false);
    } catch (e) {
      setResendMessage((e as Error).message);
    } finally {
      setResendLoading(false);
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        {status === 'loading' && (
          <>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <h1 className="auth-title">Verifying Email</h1>
            <p className="auth-subtitle">Please wait while we verify your email address...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
            <h1 className="auth-title">Email Verified!</h1>
            <p className="auth-subtitle">{message}</p>
            <Link to="/login" className="btn btn-primary" style={{ marginTop: '24px', display: 'inline-flex' }}>
              Continue to Login
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>❌</div>
            <h1 className="auth-title">Verification Failed</h1>
            <p className="auth-subtitle">{message}</p>
            {resendMessage && (
              <div className={`message-box ${resendMessage.includes('sent') ? 'success' : 'error'}`} style={{ margin: '16px 0' }}>
                {resendMessage}
              </div>
            )}
            {!showResend ? (
              <div style={{ marginTop: '24px' }}>
                <button className="btn btn-secondary" onClick={() => setShowResend(true)} style={{ marginRight: '12px' }}>
                  Resend Verification
                </button>
                <Link to="/login" className="btn btn-primary" style={{ display: 'inline-flex' }}>
                  Back to Login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleResend} style={{ marginTop: '24px' }}>
                <div className="form-group">
                  <input type="email" className="form-input" placeholder="Enter your email" value={resendEmail} onChange={e => setResendEmail(e.target.value)} required />
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowResend(false)} style={{ flex: 1 }}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={resendLoading} style={{ flex: 1 }}>
                    {resendLoading ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}