import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, reject_loan_application, generate_emi_schedule, list_emi_payments, record_emi_payment } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationUpdateRequest, ApproveRequest, RejectRequest, EMIPaymentResponse, RecordPaymentRequest } from '../types';
import { COLLATERAL_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function LoanApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [emis, setEmis] = useState<EMIPaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEmiModal, setShowEmiModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedEmi, setSelectedEmi] = useState<EMIPaymentResponse | null>(null);
  const [editForm, setEditForm] = useState<LoanApplicationUpdateRequest>({});
  const [approveForm, setApproveForm] = useState<ApproveRequest>({ approved_amount: 0, interest_rate: 0, tenure_months: 0 });
  const [rejectForm, setRejectForm] = useState<RejectRequest>({ rejection_reason: '' });
  const [emiDate, setEmiDate] = useState('');
  const [paymentForm, setPaymentForm] = useState<RecordPaymentRequest>({ amount_paid: 0, payment_date: '', payment_method: 'upi' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadApp = async () => {
    if (!id) return;
    try {
      const data = await get_loan_application(id);
      setApp(data);
      if (data.status === 'disbursed' || data.status === 'approved') {
        const emisData = await list_emi_payments({ loan_application_id: id, page_size: 100 });
        setEmis(emisData.items);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApp();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '-';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const handleEdit = () => {
    if (!app) return;
    setEditForm({
      loan_amount: app.loan_amount,
      tenure_months: app.tenure_months,
      purpose: app.purpose,
      collateral_type: app.collateral_type || undefined,
      collateral_value: app.collateral_value || undefined,
      collateral_description: app.collateral_description || undefined
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setSaving(true);
    try {
      await update_loan_application(app.id, editForm);
      setShowEditModal(false);
      showToast('Application updated', 'success');
      loadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleSubmitApp = async () => {
    if (!app || !window.confirm('Submit this application for review?')) return;
    setSaving(true);
    try {
      await submit_loan_application(app.id);
      showToast('Application submitted', 'success');
      loadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleApprove = () => {
    if (!app) return;
    setApproveForm({ approved_amount: app.loan_amount, interest_rate: 12, tenure_months: app.tenure_months });
    setShowApproveModal(true);
  };
  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setSaving(true);
    try {
      await approve_loan_application(app.id, approveForm);
      setShowApproveModal(false);
      showToast('Application approved', 'success');
      loadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleReject = () => {
    setRejectForm({ rejection_reason: '' });
    setShowRejectModal(true);
  };
  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setSaving(true);
    try {
      await reject_loan_application(app.id, rejectForm);
      setShowRejectModal(false);
      showToast('Application rejected', 'success');
      loadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleGenerateEmi = () => {
    setEmiDate('');
    setShowEmiModal(true);
  };
  const handleEmiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setSaving(true);
    try {
      await generate_emi_schedule(app.id, { first_emi_date: emiDate });
      setShowEmiModal(false);
      showToast('EMI schedule generated', 'success');
      loadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleRecordPayment = (emi: EMIPaymentResponse) => {
    setSelectedEmi(emi);
    setPaymentForm({ amount_paid: emi.total_amount, payment_date: new Date().toISOString().split('T')[0], payment_method: 'upi' });
    setShowPaymentModal(true);
  };
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmi) return;
    setSaving(true);
    try {
      await record_emi_payment(selectedEmi.id, paymentForm);
      setShowPaymentModal(false);
      showToast('Payment recorded', 'success');
      loadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading application...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!app) return null;
  const canEdit = app.status === 'draft';
  const canSubmit = app.status === 'draft';
  const canApproveReject = app.status === 'submitted' || app.status === 'under_review';
  const canGenerateEmi = app.status === 'approved' && emis.length === 0;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application: {app.application_number}</h1>
      </div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        {canEdit && <button className="btn btn-primary" onClick={handleEdit}>Edit</button>}
        {canSubmit && <button className="btn btn-success" onClick={handleSubmitApp} disabled={saving}>Submit</button>}
        {canApproveReject && <button className="btn btn-success" onClick={handleApprove}>Approve</button>}
        {canApproveReject && <button className="btn btn-danger" onClick={handleReject}>Reject</button>}
        {canGenerateEmi && <button className="btn btn-primary" onClick={handleGenerateEmi}>Generate EMI Schedule</button>}
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Application Details</h3>
          <div className="detail-row"><span className="detail-label">Application #</span><span className="detail-value">{app.application_number}</span></div>
          <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{app.customer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Loan Type</span><span className="detail-value"><span className={`pill pill-${app.loan_type}`}>{app.loan_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${app.status}`}>{app.status.replace('_', ' ')}</span></span></div>
          <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{app.purpose}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Loan Amount</h3>
          <div className="detail-row"><span className="detail-label">Requested Amount</span><span className="detail-value">{formatCurrency(app.loan_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value">{formatCurrency(app.approved_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{app.interest_rate ? `${app.interest_rate}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Tenure</span><span className="detail-value">{app.tenure_months} months</span></div>
          <div className="detail-row"><span className="detail-label">EMI Amount</span><span className="detail-value">{formatCurrency(app.emi_amount)}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Collateral</h3>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{app.collateral_type?.replace('_', ' ') || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Value</span><span className="detail-value">{formatCurrency(app.collateral_value)}</span></div>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{app.collateral_description || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Timeline</h3>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(app.created_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{formatDate(app.submitted_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Approved</span><span className="detail-value">{formatDate(app.approved_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Disbursed</span><span className="detail-value">{formatDate(app.disbursed_at)}</span></div>
          {app.rejection_reason && <div className="detail-row"><span className="detail-label">Rejection Reason</span><span className="detail-value">{app.rejection_reason}</span></div>}
          {app.remarks && <div className="detail-row"><span className="detail-label">Remarks</span><span className="detail-value">{app.remarks}</span></div>}
        </div>
      </div>
      {emis.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3 className="detail-section-title">EMI Schedule</h3>
          <div className="table-wrapper" style={{ boxShadow: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>EMI #</th>
                  <th>Due Date</th>
                  <th>Principal</th>
                  <th>Interest</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {emis.map(emi => (
                  <tr key={emi.id}>
                    <td>{emi.emi_number}</td>
                    <td>{formatDate(emi.due_date)}</td>
                    <td>{formatCurrency(emi.principal_amount)}</td>
                    <td>{formatCurrency(emi.interest_amount)}</td>
                    <td>{formatCurrency(emi.total_amount)}</td>
                    <td>{formatCurrency(emi.amount_paid)}</td>
                    <td><span className={`pill pill-${emi.status}`}>{emi.status.replace('_', ' ')}</span></td>
                    <td>
                      {(emi.status === 'pending' || emi.status === 'overdue' || emi.status === 'partially_paid') && (
                        <button className="btn btn-sm btn-primary" onClick={() => handleRecordPayment(emi)}>Record Payment</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Loan Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" min={10000} required value={editForm.loan_amount || ''} onChange={e => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (months) <span className="required">*</span></label>
                  <input className="form-input" type="number" min={6} max={360} required value={editForm.tenure_months || ''} onChange={e => setEditForm({ ...editForm, tenure_months: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={editForm.purpose || ''} onChange={e => setEditForm({ ...editForm, purpose: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Collateral Type</label>
                    <select className="form-select" value={editForm.collateral_type || ''} onChange={e => setEditForm({ ...editForm, collateral_type: e.target.value as typeof COLLATERAL_TYPE_OPTIONS[number] || undefined })}>
                      <option value="">None</option>
                      {COLLATERAL_TYPE_OPTIONS.filter(t => t !== 'none').map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Collateral Value</label>
                    <input className="form-input" type="number" min={0} value={editForm.collateral_value || ''} onChange={e => setEditForm({ ...editForm, collateral_value: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Loan</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleApproveSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Approved Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" min={0} required value={approveForm.approved_amount} onChange={e => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" min={0} max={100} step={0.01} required value={approveForm.interest_rate} onChange={e => setApproveForm({ ...approveForm, interest_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (months) <span className="required">*</span></label>
                  <input className="form-input" type="number" min={1} max={360} required value={approveForm.tenure_months} onChange={e => setApproveForm({ ...approveForm, tenure_months: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <textarea className="form-textarea" value={approveForm.remarks || ''} onChange={e => setApproveForm({ ...approveForm, remarks: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={saving}>{saving ? 'Approving...' : 'Approve'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Loan</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Rejection Reason <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={rejectForm.rejection_reason} onChange={e => setRejectForm({ rejection_reason: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={saving}>{saving ? 'Rejecting...' : 'Reject'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEmiModal && (
        <div className="modal-overlay" onClick={() => setShowEmiModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Generate EMI Schedule</h3>
              <button className="modal-close" onClick={() => setShowEmiModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEmiSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First EMI Date <span className="required">*</span></label>
                  <input className="form-input" type="date" required value={emiDate} onChange={e => setEmiDate(e.target.value)} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEmiModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Generating...' : 'Generate'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showPaymentModal && selectedEmi && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Payment - EMI #{selectedEmi.emi_number}</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" min={0} step={0.01} required value={paymentForm.amount_paid} onChange={e => setPaymentForm({ ...paymentForm, amount_paid: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Date <span className="required">*</span></label>
                  <input className="form-input" type="date" required value={paymentForm.payment_date} onChange={e => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method <span className="required">*</span></label>
                  <select className="form-select" required value={paymentForm.payment_method} onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value as typeof PAYMENT_METHOD_OPTIONS[number] })}>
                    {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Transaction Reference</label>
                  <input className="form-input" value={paymentForm.transaction_reference || ''} onChange={e => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Recording...' : 'Record Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}