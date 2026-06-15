import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_beneficiary, verify_beneficiary } from '../api-client';
import type { BeneficiaryResponse } from '../types';

export default function VerifyPage() {
  const { beneficiaryId } = useParams<{ beneficiaryId: string }>();
  const navigate = useNavigate();
  const [beneficiary, setBeneficiary] = useState<BeneficiaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!beneficiaryId) return;
      try {
        const data = await get_beneficiary(beneficiaryId);
        setBeneficiary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [beneficiaryId]);

  const handleVerify = async () => {
    if (!beneficiaryId) return;
    setVerifying(true);
    try {
      await verify_beneficiary(beneficiaryId);
      setToast('Beneficiary verified');
      setTimeout(() => navigate(-1), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!beneficiary) return <div className="error">Beneficiary not found</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">Back</button>
        <h1>Beneficiary Details</h1>
      </div>
      <div className="detail-card">
        <p><strong>ID:</strong> {beneficiary.id}</p>
        <p><strong>Customer ID:</strong> {beneficiary.customer_id}</p>
        <p><strong>Holder Name:</strong> {beneficiary.account_holder_name}</p>
        <p><strong>Bank:</strong> {beneficiary.bank_name}</p>
        <p><strong>Account:</strong> {beneficiary.account_number}</p>
        <p><strong>IFSC:</strong> {beneficiary.ifsc_code}</p>
        <p><strong>Verified:</strong> {beneficiary.is_verified ? 'Yes' : 'No'}</p>
      </div>
      <button onClick={handleVerify} disabled={verifying} className="btn btn-primary">
        {verifying ? 'Verifying...' : 'Verify Beneficiary'}
      </button>
    </div>
  );
}