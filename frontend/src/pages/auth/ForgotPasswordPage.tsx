import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowLeft } from 'lucide-react';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import api from '../../api-client';
import { useToast } from '../../contexts/ToastContext';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.auth.resetPassword(email);
      setSubmitted(true);
      showToast('success', 'Email sent', 'Check your email for password reset instructions.');
    } catch {
      showToast('error', 'Error', 'Failed to send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <GraduationCap />
            <span>AttendTrack</span>
          </div>
          <h1 className="login-title">Reset password</h1>
          <p className="login-subtitle">
            {submitted
              ? 'Check your email for a password reset link'
              : 'Enter your email and we\'ll send you a reset link'}
          </p>
        </div>

        {!submitted ? (
          <form className="login-form" onSubmit={handleSubmit}>
            <Input
              type="email"
              label="Email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button
              type="submit"
              loading={loading}
              style={{ width: '100%' }}
            >
              Send Reset Link
            </Button>
          </form>
        ) : (
          <Button
            variant="secondary"
            onClick={() => setSubmitted(false)}
            style={{ width: '100%' }}
          >
            Send Another Link
          </Button>
        )}

        <div className="login-footer">
          <Link to="/login" style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
            <ArrowLeft size={16} /> Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
