import { useState, useEffect } from 'react';
import { setup_mfa } from '../api-client';
import type { MfaSetupResponse } from '../types';
export default function SetupPage() {
  const [data, setData] = useState<MfaSetupResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try { setData(await setup_mfa()); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading-container"><div className="loading-spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p></div>;
  if (!data) return null;
  return (
    <>
      <div className="topbar"><h1 className="page-title">MFA Setup</h1></div>
      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="form-group">
          <label className="form-label">Secret Key</label>
          <input type="text" className="form-input" value={data.secret} readOnly />
        </div>
        <div className="form-group">
          <label className="form-label">QR Code</label>
          <img src={data.qr_code_url} alt="QR Code" style={{ maxWidth: '200px' }} />
        </div>
        <div className="form-group">
          <label className="form-label">Backup Codes</label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {data.backup_codes.map((code, i) => (
              <span key={i} className="badge badge-neutral">{code}</span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}