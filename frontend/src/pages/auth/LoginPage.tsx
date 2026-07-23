import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      showToast('success', 'Welcome back!', 'You have successfully logged in.');
      navigate('/dashboard');
    } catch (err) {
      setError('Invalid email or password. Please try again.');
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
          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">Sign in to your account to continue</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <Input
            type="email"
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            error={error ? ' ' : undefined}
          />
          <Input
            type="password"
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            error={error || undefined}
          />
          <Button
            type="submit"
            loading={loading}
            className="login-submit"
            style={{ width: '100%' }}
          >
            Sign In
          </Button>
        </form>

        <div className="login-footer">
          <Link to="/forgot-password">Forgot your password?</Link>
        </div>

        <div style={{ marginTop: '24px', padding: '16px', background: 'var(--color-gray-50)', borderRadius: '8px' }}>
          <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>Demo Credentials:</p>
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            <strong>Admin:</strong> admin@school.com / admin123<br />
            <strong>Teacher:</strong> john.smith@school.com / admin123
          </p>
        </div>
      </div>
    </div>
  );
}
