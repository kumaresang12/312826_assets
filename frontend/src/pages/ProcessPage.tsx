import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_disbursement, process_disbursement, reverse_disbursement } from '../api-client';
import type { DisbursementResponse, ReversalRequest, DisbursementStatus } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const getStatusPill = (status: DisbursementStatus) => {
  const colors: Record<DisbursementStatus, string> = { pending: 'pill-gray', scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', reversed: 'pill-purple' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
};
export default function ProcessPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [disbursement, setDisbursement] = useState<DisbursementResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showReverseModal, setShowReverseModal] = useState(false);
  const [reverseForm, setReverseForm] = useState<ReversalRequest>({ reversal_reason: '' });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_disbursement(id);
      setDisbursement(data);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleProcess = async () => {
    if (!id || !window.confirm('Process this disbursement?')) return;
    setProcessing(true);
    try {
      const updated = await process_disbursement(id);
      setDisbursement(updated);
      setToast({ type: 'success', message: 'Disbursement processed' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setProcessing(false);
    }
  };
  const handleReverse = async () => {
    if (!id) return;
    setProcessing(true);
    try {
      const updated = await reverse_disbursement(id, reverseForm);
      setDisbursement(updated);
      setShowReverseModal(false);
      setToast({ type: 'success', message: 'Disbursement reversed' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setProcessing(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!disbursement) return <div className="alert alert-danger">Disbursement not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/disbursements')}>← Back to Disbursements</button>
      <div className="page-header">
        <div><h1 className="page-title">{disbursement.disbursement_reference}</h1><p className="page-subtitle">Disbursement Details</p></div>
        <div className="flex gap-2">
          {(disbursement.status === 'scheduled' || disbursement.status === 'pending') && <button className="btn btn-success" onClick={handleProcess} disabled={processing}>{processing ? 'Processing...' : 'Process'}</button>}
          {disbursement.status === 'completed' && <button className="btn btn-danger" onClick={() => setShowReverseModal(true)}>Reverse</button>}
          <button className="btn btn-secondary" onClick={() => navigate(`/applications/${disbursement.application_id}`)}>View Application</button>
        </div>
      </div>
      {disbursement.failure_reason && <div className="alert alert-danger"><span>❌</span><div><strong>Failed:</strong> {disbursement.failure_reason}</div></div>}
      {disbursement.reversal_reason && <div className="alert alert-warning"><span>↩️</span><div><strong>Reversed:</strong> {disbursement.reversal_reason}</div></div>}
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Reference</div><div className="detail-value">{disbursement.disbursement_reference}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(disbursement.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Amount</div><div className="detail-value amount">{formatCurrency(disbursement.amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Channel</div><div className="detail-value">{disbursement.channel.toUpperCase()}</div></div>
          <div className="detail-item"><div className="detail-label">Beneficiary</div><div className="detail-value">{disbursement.beneficiary_name}</div></div>
          <div className="detail-item"><div className="detail-label">Account (Masked)</div><div className="detail-value">{disbursement.beneficiary_account_number_masked}</div></div>
          <div className="detail-item"><div className="detail-label">IFSC</div><div className="detail-value">{disbursement.beneficiary_ifsc}</div></div>
          <div className="detail-item"><div className="detail-label">Account Verified</div><div className="detail-value">{disbursement.account_verified ? '✅' : '❌'}</div></div>
          <div className="detail-item"><div className="detail-label">AML Check</div><div className="detail-value"><span className={`pill ${disbursement.aml_check_status === 'passed' ? 'pill-green' : disbursement.aml_check_status === 'failed' ? 'pill-red' : 'pill-yellow'}`}>{disbursement.aml_check_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">KYC Check</div><div className="detail-value"><span className={`pill ${disbursement.kyc_check_status === 'passed' ? 'pill-green' : disbursement.kyc_check_status === 'failed' ? 'pill-red' : 'pill-yellow'}`}>{disbursement.kyc_check_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Scheduled Date</div><div className="detail-value">{formatDate(disbursement.scheduled_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Processed Date</div><div className="detail-value">{formatDate(disbursement.processed_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Bank Reference</div><div className="detail-value">{disbursement.bank_reference_number || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(disbursement.created_at)}</div></div>
        </div>
      </div>
      {showReverseModal && (
        <div className="modal-overlay" onClick={() => setShowReverseModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Reverse Disbursement</h3><button className="modal-close" onClick={() => setShowReverseModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Reversal Reason <span className="required">*</span></label><textarea className="textarea" value={reverseForm.reversal_reason} onChange={e => setReverseForm({ reversal_reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowReverseModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReverse} disabled={processing || !reverseForm.reversal_reason}>{processing ? 'Processing...' : 'Reverse'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}