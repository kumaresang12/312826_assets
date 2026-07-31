import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verify_email } from '../api-client';
import type { VerifyResponse } from '../types';
export default function VerifyPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!token) {
      setError('No verification token provided');
      setLoading(false);
      return;
    }
    const doVerify = async () => {
      try {
        const res = await verify_email(token);
        setResult(res);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    doVerify();
  }, [token]);
  return (
    <div className="auth-page">
      <div className="auth-card">
        {loading && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
            <h1 className="auth-title">Verifying...</h1>
            <p className="auth-subtitle">Please wait while we verify your email</p>
          </div>
        )}
        {!loading && result && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✅</div>
            <h1 className="auth-title">Email Verified!</h1>
            <p className="auth-subtitle">{result.message}</p>
            <p style={{ marginBottom: '1.5rem' }}>Your email <strong>{result.email}</strong> has been verified.</p>
            <Link to="/students" className="btn btn-primary">Go to Dashboard</Link>
          </div>
        )}
        {!loading && error && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>❌</div>
            <h1 className="auth-title">Verification Failed</h1>
            <div className="message-box message-error">{error}</div>
            <p style={{ marginTop: '1rem' }}>
              <Link to="/resend-verification" className="link">Request a new verification link</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}