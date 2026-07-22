import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { setup_2fa } from '../api-client';
import type { TwoFactorSetupResponse } from '../types';

export default function SetupPage() {
  const [data, setData] = useState<TwoFactorSetupResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const setup = async () => {
      try {
        const response = await setup_2fa();
        setData(response);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    setup();
  }, []);

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading 2FA setup...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <h3>Setup Failed</h3>
          <p>Unable to setup 2FA. Please try again.</p>
          <button className="btn btn-primary" onClick={() => navigate('/expenses')}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="card" style={{ maxWidth: '500px', margin: '2rem auto' }}>
        <div className="card-header">
          <h2 className="card-title">Setup Two-Factor Authentication</h2>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">1. Scan this QR code with your authenticator app:</label>
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <img src={data.qr_code_url} alt="2FA QR Code" style={{ maxWidth: '200px' }} />
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">2. Or enter this secret manually:</label>
            <input
              type="text"
              className="form-control"
              value={data.secret}
              readOnly
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">3. Save these backup codes:</label>
            <div style={{ background: 'var(--surface)', padding: '1rem', borderRadius: 'var(--radius)' }}>
              {data.backup_codes.map((code, index) => (
                <div key={index} style={{ fontFamily: 'monospace', margin: '0.25rem 0' }}>
                  {code}
                </div>
              ))}
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button 
              className="btn btn-primary" 
              onClick={() => navigate('/verify')}
            >
              Verify Setup
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate('/expenses')}
            >
              Skip for Now
            </button>
          </div>
        </div>
      </div>
      {toast && (
        <div className="toast toast-error">
          {toast}
        </div>
      )}
    </div>
  );
}