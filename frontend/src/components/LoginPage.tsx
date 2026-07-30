import { useState } from 'react';
import { useAuth } from '../App';
import { ClipboardList, AlertCircle } from 'lucide-react';

interface DemoAccount {
  email: string;
  password: string;
  role: string;
}

const demoAccounts: DemoAccount[] = [
  { email: 'admin@company.com', password: 'admin123', role: 'Admin' },
  { email: 'john.agent@company.com', password: 'agent123', role: 'Agent' },
  { email: 'mike.employee@company.com', password: 'emp123', role: 'Employee' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin(account: DemoAccount) {
    setEmail(account.email);
    setPassword(account.password);
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <ClipboardList />
            <span>Service Tracker</span>
          </div>
          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">Sign in to manage service requests</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && (
            <div className="toast error">
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label required">Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label required">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="login-options">
            <label className="login-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <a href="#" className="login-forgot">Forgot password?</a>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? <div className="spinner" /> : 'Sign In'}
          </button>
        </form>

        <div className="login-demo">
          <p className="login-demo-title">Demo Accounts</p>
          <div className="demo-accounts">
            {demoAccounts.map((account) => (
              <div
                key={account.email}
                className="demo-account"
                onClick={() => handleDemoLogin(account)}
                style={{ cursor: 'pointer' }}
              >
                <span className="demo-account-info">{account.email}</span>
                <span className="demo-account-role">{account.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
