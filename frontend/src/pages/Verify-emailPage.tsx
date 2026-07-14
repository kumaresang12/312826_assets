import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { verify_email, resend_email_verification } from '../api-client';
import type { VerificationResponse } from '../types';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    const verifyToken = async () => {
      const token = searchParams.get('token');
      
      if (!token) {
        setError('No verification token found in URL');
        setLoading(false);
        return;
      }

      try {
        const response = await verify_email({ token });
        setResult(response);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [searchParams]);

  const handleResendVerification = async () => {
    const email = localStorage.getItem('user') ? 
      JSON.parse(localStorage.getItem('user')!).email : 
      prompt('Please enter your email address:');
    
    if (!email) return;

    try {
      setResending(true);
      await resend_email_verification({ email });
      setResendSuccess(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setResending(false);
    }
  };

  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="loading">
            <div className="spinner"></div>
            Verifying your email...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div style={{ textAlign: 'center' }}>
          {result && result.success ? (
            <>
              <h1 className="auth-title" style={{ color: 'var(--success)' }}>
                ✓ Email Verified!
              </h1>
              <p className="auth-subtitle">{result.message}</p>
              {result.new_tier && (
                <div style={{ margin: '20px 0' }}>
                  <span className="badge badge-success">
                    Access Level Upgraded to Tier {result.new_tier}
                  </span>
                </div>
              )}
              <button
                onClick={() => navigate('/dashboard')}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                Continue to Dashboard
              </button>
            </>
          ) : (
            <>
              <h1 className="auth-title" style={{ color: 'var(--danger)' }}>
                Verification Failed
              </h1>
              <p className="auth-subtitle">
                {error || 'The verification link is invalid or has expired.'}
              </p>
              
              {resendSuccess ? (
                <div style={{ color: 'var(--success)', margin: '20px 0' }}>
                  New verification email sent! Please check your inbox.
                </div>
              ) : (
                <button
                  onClick={handleResendVerification}
                  className="btn btn-secondary"
                  style={{ width: '100%', marginBottom: '16px' }}
                  disabled={resending}
                >
                  {resending ? 'Sending...' : 'Resend Verification Email'}
                </button>
              )}
              
              <div style={{ display: 'grid', gap: '8px' }}>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  Back to Dashboard
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="auth-link"
                  style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                >
                  Back to Login
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}