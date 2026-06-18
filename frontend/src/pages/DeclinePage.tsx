import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_offer, decline_offer } from '../api-client';
import type { OfferResponse } from '../types';
export default function DeclinePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<OfferResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [declining, setDeclining] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_offer(id);
        setOffer(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleDecline = async () => {
    if (!id || !window.confirm('Are you sure you want to decline this offer?')) return;
    setDeclining(true);
    try {
      await decline_offer(id);
      navigate('/offers');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeclining(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!offer) return <div className="empty-state"><div className="empty-state-title">Offer not found</div></div>;
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Decline Offer</h1>
        <button className="btn btn-secondary" onClick={() => navigate(`/offers/${id}`)}>← Back</button>
      </div>
      <div className="card card-body" style={{ maxWidth: '500px' }}>
        <p style={{ marginBottom: '1rem' }}>You are about to decline the loan offer for <strong>{offer.applicant_name}</strong>.</p>
        <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(offer.loan_amount)}</span></div>
        <div className="detail-row"><span className="detail-label">Rate</span><span className="detail-value">{offer.interest_rate}%</span></div>
        <div style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-danger" onClick={handleDecline} disabled={declining || offer.status !== 'pending'}>
            {declining ? 'Declining...' : 'Decline Offer'}
          </button>
        </div>
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}