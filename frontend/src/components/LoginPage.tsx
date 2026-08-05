import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { BookOpen, AlertCircle } from 'lucide-react';
import { useAuth } from '../App';

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    if (user?.role === 'ADMIN') {
      return <Navigate to="/dashboard" replace />;
    } else if (user?.role === 'LIBRARIAN') {
      return <Navigate to="/lending" replace />;
    } else {
      return <Navigate to="/catalog" replace />;
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon">
            <BookOpen />
          </div>
          <span className="login-logo-text">Library System</span>
        </div>

        <h2 className="login-title">Welcome back</h2>
        <p className="login-subtitle">Sign in to your account to continue</p>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email address</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="login-demo-info">
          <div className="login-demo-title">Demo Accounts</div>
          <div
            className="login-demo-account"
            style={{ cursor: 'pointer' }}
            onClick={() => handleDemoLogin('admin@library.com', 'Admin123!')}
          >
            <span>Admin</span>
            <span>admin@library.com</span>
          </div>
          <div
            className="login-demo-account"
            style={{ cursor: 'pointer' }}
            onClick={() => handleDemoLogin('sarah.johnson@library.com', 'Librarian123!')}
          >
            <span>Librarian</span>
            <span>sarah.johnson@library.com</span>
          </div>
          <div
            className="login-demo-account"
            style={{ cursor: 'pointer' }}
            onClick={() => handleDemoLogin('john.smith@email.com', 'Member123!')}
          >
            <span>Member</span>
            <span>john.smith@email.com</span>
          </div>
        </div>
      </div>
    </div>
  );
}
