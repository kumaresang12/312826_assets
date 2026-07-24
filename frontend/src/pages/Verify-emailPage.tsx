import { useState, useEffect } from 'react';
import { verify_email } from '../api-client';

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyToken = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');

      if (!token) {
        setStatus('error');
        setMessage('No verification token provided');
        return;
      }

      try {
        const result = await verify_email({ token });
        setStatus('success');
        setMessage(result.message);
      } catch (err) {
        setStatus('error');
        setMessage((err as Error).message);
      }
    };

    verifyToken();
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Email Verification</h1>
      </div>

      <div className="card">
        {status === 'loading' && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Verifying your email...</p>
          </div>
        )}

        {status === 'success' && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--success-color)', marginBottom: '1rem' }}>
              ✓ Verification Successful
            </h2>
            <p>{message}</p>
            <a href="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Continue to Home
            </a>
          </div>
        )}

        {status === 'error' && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--error-color)', marginBottom: '1rem' }}>
              ✗ Verification Failed
            </h2>
            <p>{message}</p>
            <a href="/" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
              Return to Home
            </a>
          </div>
        )}
      </div>
    </div>
  );
}