import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_offer, accept_offer, decline_offer, create_disbursement } from '../api-client';
import type { OfferResponse, DisbursementCreate } from '../types';
export default function AcceptPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<OfferResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showDisburse, setShowDisburse] = useState(false);
  const [disburseForm, setDisburseForm] = useState<DisbursementCreate>({ offer_id: '', bank_account_number: '', bank_routing_number: '', account_holder_name: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastError, setToastError] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_offer(id);
        setOffer(data);
        setDisburseForm(f => ({ ...f, offer_id: id }));
      } catch (e) {
        showToast((e as Error).message, true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (!offer) return;
    const update = () => {
      const exp = new Date(offer.expires_at).getTime();
      const now = Date.now();
      const diff = exp - now;
      if (diff <= 0) { setTimeLeft('Expired'); return; }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      setTimeLeft(`${days}d ${hours}h ${mins}m`);
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [offer]);
  const showToast = (msg: string, error = false) => {
    setToast(msg);
    setToastError(error);
    setTimeout(() => setToast(null), 3000);
  };
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  const formatDate = (val: string) => new Date(val).toLocaleDateString('en-US');
  const handleAccept = async () => {
    if (!id || !window.confirm('Accept this offer?')) return;
    setActionLoading('accept');
    try {
      const updated = await accept_offer(id);
      setOffer(updated);
      showToast('Offer accepted');
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setActionLoading(null);
    }
  };
  const handleDecline = async () => {
    if (!id || !window.confirm('Decline this offer?')) return;
    setActionLoading('decline');
    try {
      const updated = await decline_offer(id);
      setOffer(updated);
      showToast('Offer declined');
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setActionLoading(null);
    }
  };
  const handleDisburse = async () => {
    setSaving(true);
    try {
      const disb = await create_disbursement(disburseForm);
      showToast('Disbursement initiated');
      navigate(`/disbursements`);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading offer...</div>;
  if (!offer) return <div className="empty-state"><div className="empty-state-title">Offer not found</div></div>;
  const isExpired = new Date(offer.expires_at) < new Date();
  const isPending = offer.status === 'pending' && !isExpired;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Offer Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/offers')}>← Back</button>
      </div>
      <div className="actions-bar">
        {isPending && (
          <>
            <button className="btn btn-success" onClick={handleAccept} disabled={actionLoading === 'accept'}>
              {actionLoading === 'accept' ? 'Accepting...' : 'Accept Offer'}
            </button>
            <button className="btn btn-danger" onClick={handleDecline} disabled={actionLoading === 'decline'}>
              {actionLoading === 'decline' ? 'Declining...' : 'Decline Offer'}
            </button>
          </>
        )}
        {offer.status === 'accepted' && (
          <button className="btn btn-primary" onClick={() => setShowDisburse(true)}>Initiate Disbursement</button>
        )}
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-header">Offer Status</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${offer.status === 'pending' ? 'pill-yellow' : offer.status === 'accepted' ? 'pill-green' : offer.status === 'declined' ? 'pill-red' : 'pill-gray'}`}>{offer.status}</span></div>
            <div className="detail-row"><span className="detail-label">Expires</span><span className="detail-value">{formatDate(offer.expires_at)}</span></div>
            {isPending && <div className="detail-row"><span className="detail-label">Time Left</span><span className="countdown">{timeLeft}</span></div>}
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Applicant</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{offer.applicant_name}</span></div>
            <div className="detail-row"><span className="detail-label">Application</span><span className="detail-value" style={{ cursor: 'pointer', color: 'var(--primary)' }} onClick={() => navigate(`/applications/${offer.application_id}`)}>{offer.application_id.slice(0, 8)}...</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Loan Terms</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Loan Amount</span><span className="detail-value">{formatCurrency(offer.loan_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{offer.interest_rate}%</span></div>
            <div className="detail-row"><span className="detail-label">APR</span><span className="detail-value">{offer.apr}%</span></div>
            <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{offer.loan_term_months} months</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Payment Details</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Monthly Payment</span><span className="detail-value">{formatCurrency(offer.monthly_payment)}</span></div>
            <div className="detail-row"><span className="detail-label">Origination Fee</span><span className="detail-value">{formatCurrency(offer.origination_fee)}</span></div>
            <div className="detail-row"><span className="detail-label">Total Repayment</span><span className="detail-value">{formatCurrency(offer.total_repayment)}</span></div>
          </div>
        </div>
      </div>
      {showDisburse && (
        <div className="modal-overlay" onClick={() => setShowDisburse(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Initiate Disbursement</h2>
              <button className="modal-close" onClick={() => setShowDisburse(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Account Holder Name <span className="required">*</span></label>
                <input className="form-input" value={disburseForm.account_holder_name} onChange={e => setDisburseForm(f => ({ ...f, account_holder_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Bank Account Number <span className="required">*</span></label>
                <input className="form-input" value={disburseForm.bank_account_number} onChange={e => setDisburseForm(f => ({ ...f, bank_account_number: e.target.value }))} maxLength={20} />
              </div>
              <div className="form-group">
                <label className="form-label">Routing Number <span className="required">*</span></label>
                <input className="form-input" value={disburseForm.bank_routing_number} onChange={e => setDisburseForm(f => ({ ...f, bank_routing_number: e.target.value }))} maxLength={9} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDisburse(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDisburse} disabled={saving}>{saving ? 'Processing...' : 'Disburse Funds'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastError ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}