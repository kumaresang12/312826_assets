import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_offer, accept_offer, create_disbursement } from '../api-client';
import type { OfferResponse, DisbursementCreate } from '../types';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
export default function AcceptPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<OfferResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showDisburse, setShowDisburse] = useState(false);
  const [disbForm, setDisbForm] = useState<Omit<DisbursementCreate, 'offer_id'>>({ bank_account_number: '', bank_routing_number: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      try { const o = await get_offer(id!); setOffer(o); }
      catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleAccept = async () => {
    setAccepting(true);
    try {
      const o = await accept_offer(id!);
      setOffer(o);
      setToast({ type: 'success', message: 'Offer accepted!' });
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setAccepting(false); }
  };
  const handleDisburse = async () => {
    if (disbForm.bank_routing_number.length !== 9) {
      setToast({ type: 'error', message: 'Routing number must be 9 digits' });
      return;
    }
    setSubmitting(true);
    try {
      const d = await create_disbursement({ offer_id: id!, ...disbForm });
      setToast({ type: 'success', message: 'Disbursement initiated!' });
      setTimeout(() => navigate(`/disbursements`), 1000);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!offer) return <div className="empty-state"><p>Offer not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/offers')} style={{ marginBottom: '0.5rem' }}>← Back to Offers</button>
          <h1 className="page-title">Offer Details</h1>
        </div>
        <span className={`status-pill status-${offer.status}`}>{offer.status}</span>
      </div>
      <div className="action-bar">
        {offer.status === 'pending' && <button className="btn btn-success" onClick={handleAccept} disabled={accepting}>{accepting ? 'Accepting...' : 'Accept Offer'}</button>}
        {offer.status === 'accepted' && <button className="btn btn-primary" onClick={() => setShowDisburse(true)}>Initiate Disbursement</button>}
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Loan Summary</h3>
          <div className="detail-item"><span className="detail-label">Application</span><span className="detail-value">{offer.application_number}</span></div>
          <div className="detail-item"><span className="detail-label">Applicant</span><span className="detail-value">{offer.applicant_name}</span></div>
          <div className="detail-item"><span className="detail-label">Loan Amount</span><span className="detail-value">{formatCurrency(offer.loan_amount)}</span></div>
          <div className="detail-item"><span className="detail-label">Term</span><span className="detail-value">{offer.loan_term_months} months</span></div>
        </div>
        <div className="detail-section">
          <h3>Rate & Fees</h3>
          <div className="detail-item"><span className="detail-label">Interest Rate</span><span className="detail-value">{offer.interest_rate}%</span></div>
          <div className="detail-item"><span className="detail-label">APR</span><span className="detail-value">{offer.apr}%</span></div>
          <div className="detail-item"><span className="detail-label">Origination Fee</span><span className="detail-value">{formatCurrency(offer.origination_fee)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Payment</h3>
          <div className="detail-item"><span className="detail-label">Monthly Payment</span><span className="detail-value" style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatCurrency(offer.monthly_payment)}</span></div>
          <div className="detail-item"><span className="detail-label">Total Interest</span><span className="detail-value">{formatCurrency(offer.total_interest)}</span></div>
          <div className="detail-item"><span className="detail-label">Total Payment</span><span className="detail-value">{formatCurrency(offer.total_payment)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Status</h3>
          <div className="detail-item"><span className="detail-label">Expires</span><span className="detail-value">{formatDateTime(offer.expires_at)}</span></div>
          {offer.accepted_at && <div className="detail-item"><span className="detail-label">Accepted</span><span className="detail-value">{formatDateTime(offer.accepted_at)}</span></div>}
          <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{formatDateTime(offer.created_at)}</span></div>
        </div>
      </div>
      {showDisburse && (
        <div className="modal-overlay" onClick={() => setShowDisburse(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Initiate Disbursement</h3>
              <button className="modal-close" onClick={() => setShowDisburse(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Enter bank account details for fund transfer.</p>
              <div className="form-group">
                <label className="required">Bank Account Number</label>
                <input className="input" value={disbForm.bank_account_number} onChange={e => setDisbForm({ ...disbForm, bank_account_number: e.target.value })} maxLength={20} />
              </div>
              <div className="form-group">
                <label className="required">Bank Routing Number (9 digits)</label>
                <input className="input" value={disbForm.bank_routing_number} onChange={e => setDisbForm({ ...disbForm, bank_routing_number: e.target.value.replace(/\D/g, '').slice(0, 9) })} maxLength={9} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDisburse(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDisburse} disabled={submitting}>{submitting ? 'Processing...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}