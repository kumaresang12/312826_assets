import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { initiate_registration } from '../api-client';
export default function InitiatePage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [captchaToken, setCaptchaToken] = useState('demo-token');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const session = await initiate_registration({ email, captcha_token: captchaToken });
      sessionStorage.setItem('registration_session_id', session.id);
      sessionStorage.setItem('registration_email', email);
      navigate('/register/verify');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="registration-container">
      <div className="registration-card">
        <div className="registration-header">
          <h1>Student Registration</h1>
          <p>Begin your journey with us</p>
        </div>
        <div className="registration-body">
          <div className="step-indicator">
            <div className="step active">1</div>
            <div className="step-connector" />
            <div className="step disabled">2</div>
            <div className="step-connector" />
            <div className="step disabled">3</div>
            <div className="step-connector" />
            <div className="step disabled">4</div>
            <div className="step-connector" />
            <div className="step disabled">5</div>
          </div>
          <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Email Verification</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className={`form-input ${error && !email ? 'invalid' : ''}`}
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email address"
              />
            </div>
            <div className="form-group" style={{ padding: '1rem', background: 'var(--bg)', borderRadius: 'var(--radius)', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>🤖 CAPTCHA verification</p>
              <input type="hidden" value={captchaToken} onChange={e => setCaptchaToken(e.target.value)} />
            </div>
            {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending...' : 'Send Verification Email'}
            </button>
          </form>
          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <Link to="/admin" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Admin Portal →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}