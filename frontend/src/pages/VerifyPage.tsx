import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { verify_mfa } from '../api-client';
export default function VerifyPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleVerify = async () => {
    setLoading(true);
    try {
      await verify_mfa({ code });
      navigate('/dashboard');
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <>
      <div className="topbar"><h1 className="page-title">Verify MFA</h1></div>
      <div className="card" style={{ maxWidth: '400px' }}>
        <div className="form-group">
          <label className="form-label required">Enter 6-digit code</label>
          <input type="text" className="form-input" maxLength={6} value={code} onChange={e => setCode(e.target.value)} />
        </div>
        {error && <p style={{ color: 'var(--color-danger)', marginBottom: '16px' }}>{error}</p>}
        <button className="btn btn-primary" onClick={handleVerify} disabled={loading || code.length !== 6}>
          {loading ? 'Verifying...' : 'Verify'}
        </button>
      </div>
    </>
  );
}