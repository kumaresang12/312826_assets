import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, verify_application } from '../api-client';
import type { ApplicationResponse, VerificationResponse } from '../types';
export default function VerifyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_application(id);
        setApp(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleVerify = async () => {
    if (!id) return;
    setVerifying(true);
    try {
      const res = await verify_application(id);
      setResult(res);
      const updated = await get_application(id);
      setApp(updated);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="empty-state"><div className="empty-state-title">Application not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verify Application {app.application_number}</h1>
        <button className="btn btn-secondary" onClick={() => navigate(`/applications/${id}`)}>← Back</button>
      </div>
      <div className="card card-body">
        <p style={{ marginBottom: '1rem' }}>Run KYC and credit check for <strong>{app.first_name} {app.last_name}</strong></p>
        <button className="btn btn-primary" onClick={handleVerify} disabled={verifying || app.status !== 'submitted'}>
          {verifying ? 'Verifying...' : 'Run Verification'}
        </button>
        {result && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Results</h3>
            <div className="detail-row"><span className="detail-label">Identity Verified</span><span className="detail-value">{result.identity_verified ? 'Yes' : 'No'}</span></div>
            <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{result.credit_score}</span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${result.verification_status === 'passed' ? 'pill-green' : result.verification_status === 'failed' ? 'pill-red' : 'pill-orange'}`}>{result.verification_status}</span></div>
            {result.failure_reasons.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <strong>Failure Reasons:</strong>
                <ul>{result.failure_reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}