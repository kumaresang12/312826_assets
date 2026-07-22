import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { verify_2fa } from '../api-client';
import type { TwoFactorVerifyRequest } from '../types';

export default function VerifyPage() {
  const [form, setForm] = useState<TwoFactorVerifyRequest>({
    totp_code: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await verify_2fa(form);
      if (response.verified) {
        setToast('2FA verification successful!');
        setTimeout(() => navigate('/expenses'), 1500);
      } else {
        setToast('Invalid code. Please try again.');
      }
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="main-content">
      <div className="card" style={{ maxWidth: '400px', margin: '4rem auto' }}>
        <div className="card-header">
          <h2 className="card-title">Verify 2FA Setup</h2>
        </div>
        <div className="card-body">
          <p style={{ marginBottom: '1.5rem' }}>
            Enter the 6-digit code from your authenticator app to verify the setup.
          </p>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Verification Code</label>
              <input
                type="text"
                className="form-control"
                value={form.totp_code}
                onChange={(e) => setForm({ ...form, totp_code: e.target.value })}
                required
                maxLength={6}
                minLength={6}
                placeholder="000000"
                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>
          <button 
            className="btn btn-secondary" 
            style={{ width: '100%', marginTop: '1rem' }}
            onClick={() => navigate('/setup')}
          >
            Back to Setup
          </button>
        </div>
      </div>
      {toast && (
        <div className={`toast ${toast.includes('successful') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}