import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request_password_reset } from '../api-client';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      await request_password_reset({ email });
      setSuccess(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div style={{ textAlign: 'center' }}>
            <h1 className="auth-title" style={{ color: 'var(--success)' }}>
              ✓ Reset Link Sent
            </h1>
            <p className="auth-subtitle">
              Please check your email for password reset instructions.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '20px' }}
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Reset Password</h1>
        <p className="auth-subtitle">
          Enter your email address and we'll send you a reset link
        </p>
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ color: 'var(--danger)', marginBottom: '16px', textAlign: 'center' }}>
              {error}
            </div>
          )}
          
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className={`form-input ${email && !validateEmail(email) ? 'error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="Enter your email address"
            />
            {email && !validateEmail(email) && (
              <div className="form-error">Please enter a valid email address</div>
            )}
          </div>
          
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: '16px' }}
            disabled={loading || !validateEmail(email)}
          >
            {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
          </button>
        </form>
        
        <div style={{ textAlign: 'center' }}>
          <p>
            Remember your password?{' '}
            <button
              onClick={() => navigate('/login')}
              className="auth-link"
              style={{ border: 'none', background: 'none', cursor: 'pointer' }}
            >
              Back to Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}