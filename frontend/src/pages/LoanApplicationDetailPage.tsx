import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, reject_loan_application, list_payments } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationUpdate, PaymentResponse, ApproveApplicationInput, RejectApplicationInput } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function getLoanStatusPill(status: string) {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple', closed: 'pill-gray' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getPaymentStatusPill(status: string) {
  const map: Record<string, string> = { scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', retry_pending: 'pill-orange' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getRiskPill(risk: string | null) {
  if (!risk) return '-';
  const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
  return <span className={`pill ${map[risk] || 'pill-gray'}`}>{risk}</span>;
}
export default function LoanApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [form, setForm] = useState<LoanApplicationUpdate>({});
  const [approveForm, setApproveForm] = useState<ApproveApplicationInput>({ approved_amount: 0, approved_rate: 0, approved_term_months: 0 });
  const [rejectForm, setRejectForm] = useState<RejectApplicationInput>({ rejection_reason: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [a, p] = await Promise.all([
          get_loan_application(id),
          list_payments({ loan_application_id: id })
        ]);
        setApp(a);
        setPayments(p.items);
        setForm({ requested_amount: a.requested_amount, requested_term_months: a.requested_term_months, purpose: a.purpose, collateral_description: a.collateral_description, collateral_value: a.collateral_value });
        setApproveForm({ approved_amount: a.requested_amount, approved_rate: 8.5, approved_term_months: a.requested_term_months });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSaveEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_loan_application(id, form);
      setApp(updated);
      setShowEditModal(false);
      setToast({ msg: 'Application updated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setSaving(true);
    try {
      const updated = await submit_loan_application(id);
      setApp(updated);
      setToast({ msg: 'Application submitted', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleApprove = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await approve_loan_application(id, approveForm);
      setApp(updated);
      setShowApproveModal(false);
      setToast({ msg: 'Application approved', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleReject = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await reject_loan_application(id, rejectForm);
      setApp(updated);
      setShowRejectModal(false);
      setToast({ msg: 'Application rejected', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const paymentColumns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'payment_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: v => getPaymentStatusPill(String(v)) }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!app) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/loan-applications')} style={{ marginBottom: 12 }}>← Back</button>
          <h1 className="page-title">{app.application_number}</h1>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            {getLoanStatusPill(app.status)}
            <span className={`pill ${app.loan_type === 'personal' ? 'pill-blue' : app.loan_type === 'home' ? 'pill-green' : 'pill-purple'}`}>{app.loan_type}</span>
          </div>
        </div>
        <div className="detail-actions">
          {app.status === 'draft' && <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>}
          {app.status === 'draft' && <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Submitting...' : 'Submit for Review'}</button>}
          {app.status === 'under_review' && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
          {app.status === 'under_review' && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="section-title" style={{ marginTop: 0 }}>Application Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Borrower</div><div className="detail-value">{app.borrower_name}</div></div>
          <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value">{formatCurrency(app.requested_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Requested Term</div><div className="detail-value">{app.requested_term_months} months</div></div>
          <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{app.purpose}</div></div>
          {app.collateral_description && <div className="detail-item"><div className="detail-label">Collateral</div><div className="detail-value">{app.collateral_description}</div></div>}
          {app.collateral_value && <div className="detail-item"><div className="detail-label">Collateral Value</div><div className="detail-value">{formatCurrency(app.collateral_value)}</div></div>}
        </div>
        <h3 className="section-title">Credit Assessment</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Credit Score at Application</div><div className="detail-value">{app.credit_score_at_application ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Debt-to-Income Ratio</div><div className="detail-value">{app.debt_to_income_ratio ? `${app.debt_to_income_ratio.toFixed(2)}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Risk Rating</div><div className="detail-value">{getRiskPill(app.risk_rating)}</div></div>
        </div>
        {(app.status === 'approved' || app.status === 'disbursed' || app.status === 'closed') && (
          <>
            <h3 className="section-title">Approval Details</h3>
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{app.approved_amount ? formatCurrency(app.approved_amount) : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{app.approved_rate ? `${app.approved_rate}%` : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Approved Term</div><div className="detail-value">{app.approved_term_months ? `${app.approved_term_months} months` : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Monthly Payment</div><div className="detail-value">{app.monthly_payment ? formatCurrency(app.monthly_payment) : '-'}</div></div>
            </div>
          </>
        )}
        {app.status === 'rejected' && app.rejection_reason && (
          <>
            <h3 className="section-title">Rejection</h3>
            <div className="detail-item"><div className="detail-label">Reason</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{app.rejection_reason}</div></div>
          </>
        )}
        <h3 className="section-title">Timeline</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(app.created_at)}</div></div>
          {app.submitted_at && <div className="detail-item"><div className="detail-label">Submitted</div><div className="detail-value">{formatDate(app.submitted_at)}</div></div>}
          {app.decision_at && <div className="detail-item"><div className="detail-label">Decision</div><div className="detail-value">{formatDate(app.decision_at)}</div></div>}
          {app.disbursed_at && <div className="detail-item"><div className="detail-label">Disbursed</div><div className="detail-value">{formatDate(app.disbursed_at)}</div></div>}
        </div>
      </div>
      {payments.length > 0 && (
        <>
          <h2 className="section-title">Payment Schedule</h2>
          <DataTable data={payments} columns={paymentColumns} rowClassName={r => r.is_overdue ? 'overdue' : ''} />
        </>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Requested Amount</label>
                  <input type="number" className="form-input" value={form.requested_amount || 0} onChange={e => setForm(f => ({ ...f, requested_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months)</label>
                  <input type="number" className="form-input" value={form.requested_term_months || 0} onChange={e => setForm(f => ({ ...f, requested_term_months: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea className="form-textarea" value={form.purpose || ''} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Description</label>
                <input className="form-input" value={form.collateral_description || ''} onChange={e => setForm(f => ({ ...f, collateral_description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input type="number" className="form-input" value={form.collateral_value || ''} onChange={e => setForm(f => ({ ...f, collateral_value: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Approved Amount</label>
                <input type="number" className="form-input" value={approveForm.approved_amount} onChange={e => setApproveForm(f => ({ ...f, approved_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Interest Rate (%)</label>
                <input type="number" step="0.01" className="form-input" value={approveForm.approved_rate} onChange={e => setApproveForm(f => ({ ...f, approved_rate: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Term (months)</label>
                <input type="number" className="form-input" value={approveForm.approved_term_months} onChange={e => setApproveForm(f => ({ ...f, approved_term_months: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={approveForm.notes || ''} onChange={e => setApproveForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={saving}>{saving ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Application</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Rejection Reason</label>
                <textarea className="form-textarea" value={rejectForm.rejection_reason} onChange={e => setRejectForm({ rejection_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={saving}>{saving ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}