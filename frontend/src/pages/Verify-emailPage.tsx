import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { verify_email, register_user } from '../api-client';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      verifyToken(token);
    } else {
      setStatus('pending');
      setMessage('Please check your email for the verification link.');
    }
  }, [searchParams]);

  const verifyToken = async (token: string) => {
    try {
      await verify_email({ token });
      setStatus('success');
      setMessage('Email verified successfully! You can now proceed to your dashboard.');
    } catch (err) {
      setStatus('error');
      setMessage((err as Error).message);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    try {
      // Note: This is a simplified resend - in real implementation, 
      // you'd need to store the email or have a separate resend endpoint
      const email = localStorage.getItem('registration_email') || '';
      if (email) {
        await register_user({ email, password: 'temp' }); // This would need proper handling
        setMessage('Verification email resent! Please check your inbox.');
      } else {
        setMessage('Please register again to receive a new verification email.');
      }
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Email Verification</h1>
          <p className="auth-subtitle">Verify your email to continue</p>
        </div>

        {status === 'success' && (
          <div className="success">
            {message}
          </div>
        )}

        {status === 'error' && (
          <div className="error">
            {message}
          </div>
        )}

        {status === 'pending' && (
          <div className="warning">
            {message}
          </div>
        )}

        {status !== 'success' && (
          <div style={{ marginTop: '1rem' }}>
            <button 
              onClick={handleResend}
              className="btn btn-secondary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Resend Email'}
            </button>
          </div>
        )}

        <div className="auth-link">
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}