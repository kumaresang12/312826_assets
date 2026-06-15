import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_disbursement, retry_disbursement } from '../api-client';
import type { DisbursementDetailResponse } from '../types';

export default function RetryPage() {
  const { disbursementId } = useParams<{ disbursementId: string }>();
  const navigate = useNavigate();
  const [disbursement, setDisbursement] = useState<DisbursementDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!disbursementId) return;
      try {
        const data = await get_disbursement(disbursementId);
        setDisbursement(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [disbursementId]);

  const handleRetry = async () => {
    if (!disbursementId) return;
    setRetrying(true);
    try {
      await retry_disbursement(disbursementId);
      setToast('Disbursement retry initiated');
      setTimeout(() => navigate(-1), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRetrying(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!disbursement) return <div className="error">Disbursement not found</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">Back</button>
        <h1>Disbursement Details</h1>
      </div>
      <div className="detail-card">
        <p><strong>ID:</strong> {disbursement.id}</p>
        <p><strong>Amount:</strong> {disbursement.amount}</p>
        <p><strong>Status:</strong> {disbursement.status}</p>
      </div>
      <button onClick={handleRetry} disabled={retrying} className="btn btn-primary">
        {retrying ? 'Retrying...' : 'Retry Disbursement'}
      </button>
    </div>
  );
}