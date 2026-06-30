import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { verify_email, initiate_registration } from '../api-client';
export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const sessionId = sessionStorage.getItem('registration_session_id') || '';
  const email = sessionStorage.getItem('registration_email') || '';
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || code.length !== 6) {
      setError('Please enter a 6-digit verification code');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await verify_email({ session_id: sessionId, code });
      navigate('/register/personal-info');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleResend = async () => {
    setResending(true);
    try {
      await initiate_registration({ email, captcha_token: 'demo-token' });
      setToast('Verification code resent!');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setResending(false);
    }
  };
  return (
    <div className="registration-container">
      {toast && <div className="toast success">{toast}</div>}
      <div className="registration-card">
        <div className="registration-header">
          <h1>Verify Your Email</h1>
          <p>Check your inbox for the code</p>
        </div>
        <div className="registration-body">
          <div className="step-indicator">
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step active">2</div>
            <div className="step-connector" />
            <div className="step disabled">3</div>
            <div className="step-connector" />
            <div className="step disabled">4</div>
            <div className="step-connector" />
            <div className="step disabled">5</div>
          </div>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <p style={{ color: 'var(--text-muted)' }}>We sent a verification code to:</p>
            <p style={{ fontWeight: '600' }}>{email}</p>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Verification Code *</label>
              <input
                type="text"
                className={`form-input ${error ? 'invalid' : ''}`}
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit code"
                maxLength={6}
                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' }}
              />
            </div>
            {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Email'}
            </button>
          </form>
          <div style={{ marginTop: '1rem', textAlign: 'center' }}>
            <button onClick={handleResend} disabled={resending} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer' }}>
              {resending ? 'Resending...' : "Didn't receive the code? Resend"}
            </button>
          </div>
          <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/register')}>Back</button>
          </div>
        </div>
      </div>
    </div>
  );
}