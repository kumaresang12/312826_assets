import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowLeft, CheckCircle } from 'lucide-react';
import { apiClient } from '../../api-client';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await apiClient.passwordResetRequest({ email });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <div className="auth-logo-icon">
              <GraduationCap size={28} />
            </div>
            <span className="auth-logo-text">AttendTrack</span>
          </div>
          <h1 className="auth-title">Reset Password</h1>
          <p className="auth-subtitle">
            Enter your email to receive a password reset link
          </p>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: 64, 
              height: 64, 
              borderRadius: '50%', 
              background: 'var(--color-success-100)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              margin: '0 auto var(--space-4)'
            }}>
              <CheckCircle size={32} color="var(--color-success-600)" />
            </div>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Check your email</h3>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-6)' }}>
              If an account exists for {email}, you will receive a password reset link.
            </p>
            <Link to="/login">
              <Button variant="secondary" icon={<ArrowLeft size={16} />}>
                Back to Login
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 'var(--space-4)' }}>
                {error}
              </div>
            )}
            <form className="auth-form" onSubmit={handleSubmit}>
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
              <Button type="submit" loading={loading} style={{ width: '100%' }}>
                Send Reset Link
              </Button>
            </form>
            <div className="auth-footer" style={{ marginTop: 'var(--space-4)' }}>
              <Link to="/login" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', justifyContent: 'center' }}>
                <ArrowLeft size={16} />
                Back to Login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
