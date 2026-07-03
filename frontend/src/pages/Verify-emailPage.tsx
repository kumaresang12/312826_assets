import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { verify_email } from '../api-client';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const verifyToken = async () => {
      const token = searchParams.get('token');
      
      if (!token) {
        setError('Verification token is missing');
        setLoading(false);
        return;
      }

      try {
        await verify_email({ token });
        setSuccess(true);
        setTimeout(() => navigate('/dashboard'), 3000);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [searchParams, navigate]);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Email Verification</h1>
        </div>

        {loading && (
          <div className="loading">
            Verifying your email...
          </div>
        )}

        {success && (
          <div>
            <div style={{ textAlign: 'center', color: 'var(--success)', marginBottom: '1rem' }}>
              ✓ Email verified successfully!
            </div>
            <p style={{ textAlign: 'center', color: 'var(--gray-600)' }}>
              Redirecting you to dashboard...
            </p>
          </div>
        )}

        {error && (
          <div>
            <div className="form-error" style={{ marginBottom: '1rem', textAlign: 'center' }}>
              {error}
            </div>
            <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}