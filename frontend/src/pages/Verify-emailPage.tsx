import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verify_email } from '../api-client';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  
  const token = searchParams.get('token');

  useEffect(() => {
    if (token) {
      handleVerification();
    } else {
      setMessage('Invalid verification link');
      setSuccess(false);
      setLoading(false);
    }
  }, [token]);

  const handleVerification = async () => {
    if (!token) return;
    
    try {
      const result = await verify_email(token);
      setMessage(result.message);
      setSuccess(true);
    } catch (error) {
      setMessage((error as Error).message);
      setSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-header">
          <h1 className="register-title">Email Verification</h1>
          <p className="register-subtitle">Confirming your email address</p>
        </div>

        <div className="card">
          <div className="card-content">
            {loading ? (
              <div className="loading">
                <p>Verifying your email...</p>
              </div>
            ) : (
              <div className="text-center">
                <div className={`mb-4 ${success ? 'text-success' : 'text-error'}`}>
                  {success ? '✓' : '✗'}
                </div>
                <h3 className="mb-4">{success ? 'Email Verified!' : 'Verification Failed'}</h3>
                <p className="mb-4">{message}</p>
                
                {success ? (
                  <div className="flex flex-col gap-2">
                    <Link to="/login" className="btn btn-primary">
                      Sign In Now
                    </Link>
                    <Link to="/" className="btn btn-outline">
                      Back to Home
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link to="/" className="btn btn-primary">
                      Register Again
                    </Link>
                    <Link to="/login" className="btn btn-outline">
                      Try to Sign In
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}