import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { confirm_password_reset } from '../api-client';

export default function ConfirmPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    password: '',
    confirm_password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const resetToken = searchParams.get('token');
    if (!resetToken) {
      setError('Invalid or missing reset token');
      return;
    }
    setToken(resetToken);
  }, [searchParams]);

  const getPasswordStrength = (password: string) => {
    if (password.length < 8) return { strength: 'weak', color: 'var(--danger)' };
    if (password.length < 12) return { strength: 'medium', color: 'var(--warning)' };
    return { strength: 'strong', color: 'var(--success)' };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!token) {
      setError('Invalid reset token');
      return;
    }
    
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    
    if (form.password.length < 12) {
      setError('Password must be at least 12 characters long');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      await confirm_password_reset({
        token,
        password: form.password
      });
      
      // Show success and redirect to login
      alert('Password reset successful! Please log in with your new password.');
      navigate('/login');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!token && !error) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="loading">
            <div className="spinner"></div>
            Loading...
          </div>
        </div>
      </div>
    );
  }

  if (error && !token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div style={{ textAlign: 'center' }}>
            <h1 className="auth-title" style={{ color: 'var(--danger)' }}>
              Invalid Link
            </h1>
            <p className="auth-subtitle">{error}</p>
            <button
              onClick={() => navigate('/reset-password')}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '20px' }}
            >
              Request New Reset Link
            </button>
          </div>
        </div>
      </div>
    );
  }

  const passwordStrength = getPasswordStrength(form.password);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Set New Password</h1>
        <p className="auth-subtitle">
          Enter your new password below
        </p>
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ color: 'var(--danger)', marginBottom: '16px', textAlign: 'center' }}>
              {error}
            </div>
          )}
          
          <div className="form-group">
            <label className="form-label">New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={12}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer'
                }}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {form.password && (
              <div style={{ marginTop: '4px', fontSize: '12px', color: passwordStrength.color }}>
                Strength: {passwordStrength.strength}
              </div>
            )}
          </div>
          
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              className={`form-input ${form.confirm_password && form.password !== form.confirm_password ? 'error' : ''}`}
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              required
              autoComplete="new-password"
            />
            {form.confirm_password && form.password !== form.confirm_password && (
              <div className="form-error">Passwords do not match</div>
            )}
          </div>
          
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: '16px' }}
            disabled={loading || form.password !== form.confirm_password || form.password.length < 12}
          >
            {loading ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
        
        <div style={{ textAlign: 'center' }}>
          <button
            onClick={() => navigate('/login')}
            className="auth-link"
            style={{ border: 'none', background: 'none', cursor: 'pointer' }}
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}