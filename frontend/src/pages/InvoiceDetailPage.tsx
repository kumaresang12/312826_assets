import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, update_invoice, submit_invoice, approve_invoice, reject_invoice } from '../api-client';
import type { InvoiceResponse, InvoiceUpdate, InvoiceApproval, InvoiceRejection } from '../types';
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [approveModal, setApproveModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [form, setForm] = useState<InvoiceUpdate>({});
  const [approveForm, setApproveForm] = useState<InvoiceApproval>({ approved_by: '' });
  const [rejectForm, setRejectForm] = useState<InvoiceRejection>({ rejected_by: '', rejection_reason: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try { const inv = await get_invoice(id); setInvoice(inv); }
      catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => { const dt = new Date(d + 'T00:00:00'); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()}`; };
  const formatDateTime = (d: string) => { const dt = new Date(d); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()} ${dt.toLocaleTimeString()}`; };
  const statusPill = (s: string) => {
    const colors: Record<string, string> = { DRAFT: 'gray', SUBMITTED: 'blue', APPROVED: 'cyan', ISSUED: 'green', PARTIALLY_PAID: 'yellow', PAID: 'green', CANCELLED: 'red' };
    return <span className={`pill pill-${colors[s] || 'gray'}`}>{s}</span>;
  };
  const openEdit = () => {
    if (!invoice) return;
    setForm({ base_rent_amount: invoice.base_rent_amount, revenue_share_amount: invoice.revenue_share_amount, adjustments: invoice.adjustments, notes: invoice.notes });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const inv = await update_invoice(id, form);
      setInvoice(inv);
      setEditModal(false);
      showToast('Invoice updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this invoice for approval?')) return;
    setSubmitting(true);
    try {
      const inv = await submit_invoice(id);
      setInvoice(inv);
      showToast('Invoice submitted', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleApprove = async () => {
    if (!id || !approveForm.approved_by) return;
    setSubmitting(true);
    try {
      const inv = await approve_invoice(id, approveForm);
      setInvoice(inv);
      setApproveModal(false);
      setApproveForm({ approved_by: '' });
      showToast('Invoice approved', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleReject = async () => {
    if (!id || !rejectForm.rejected_by || !rejectForm.rejection_reason) return;
    setSubmitting(true);
    try {
      const inv = await reject_invoice(id, rejectForm);
      setInvoice(inv);
      setRejectModal(false);
      setRejectForm({ rejected_by: '', rejection_reason: '' });
      showToast('Invoice rejected', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!invoice) return <div className="empty-state">Invoice not found</div>;
  const canEdit = invoice.status === 'DRAFT';
  const canSubmit = invoice.status === 'DRAFT';
  const canApproveReject = invoice.status === 'SUBMITTED';
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate('/invoices')}>← Back to Invoices</button>
      <div className="page-header">
        <h1 className="page-title">{invoice.invoice_number} {invoice.is_overdue && <span className="overdue-badge">Overdue</span>}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canEdit && <button className="btn btn-primary" onClick={openEdit}>Edit</button>}
          {canSubmit && <button className="btn btn-success" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {canApproveReject && <button className="btn btn-success" onClick={() => { setApproveForm({ approved_by: '' }); setApproveModal(true); }}>Approve</button>}
          {canApproveReject && <button className="btn btn-danger" onClick={() => { setRejectForm({ rejected_by: '', rejection_reason: '' }); setRejectModal(true); }}>Reject</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Invoice Number</div><div className="detail-value">{invoice.invoice_number}</div></div>
          <div className="detail-item"><div className="detail-label">Tenant</div><div className="detail-value">{invoice.tenant_name}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{statusPill(invoice.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Period Start</div><div className="detail-value">{formatDate(invoice.billing_period_start)}</div></div>
          <div className="detail-item"><div className="detail-label">Period End</div><div className="detail-value">{formatDate(invoice.billing_period_end)}</div></div>
          <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{formatDate(invoice.due_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Base Rent</div><div className="detail-value">{formatCurrency(invoice.base_rent_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Revenue Share</div><div className="detail-value">{formatCurrency(invoice.revenue_share_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Adjustments</div><div className="detail-value">{formatCurrency(invoice.adjustments)}</div></div>
          <div className="detail-item"><div className="detail-label">Total Amount</div><div className="detail-value" style={{ fontWeight: 700 }}>{formatCurrency(invoice.total_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Paid Amount</div><div className="detail-value">{formatCurrency(invoice.paid_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Outstanding</div><div className="detail-value">{formatCurrency(invoice.outstanding_amount)}</div></div>
          {invoice.submitted_by && <div className="detail-item"><div className="detail-label">Submitted By</div><div className="detail-value">{invoice.submitted_by}</div></div>}
          {invoice.approved_by && <div className="detail-item"><div className="detail-label">Approved By</div><div className="detail-value">{invoice.approved_by}</div></div>}
          {invoice.approval_notes && <div className="detail-item"><div className="detail-label">Approval Notes</div><div className="detail-value">{invoice.approval_notes}</div></div>}
          {invoice.rejection_reason && <div className="detail-item"><div className="detail-label">Rejection Reason</div><div className="detail-value">{invoice.rejection_reason}</div></div>}
          {invoice.notes && <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{invoice.notes}</div></div>}
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(invoice.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDateTime(invoice.updated_at)}</div></div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Invoice</span><button className="btn btn-icon" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Base Rent Amount</label><input type="number" className="form-input" value={form.base_rent_amount ?? ''} onChange={e => setForm({ ...form, base_rent_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Revenue Share Amount</label><input type="number" className="form-input" value={form.revenue_share_amount ?? ''} onChange={e => setForm({ ...form, revenue_share_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Adjustments</label><input type="number" className="form-input" value={form.adjustments ?? ''} onChange={e => setForm({ ...form, adjustments: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes ?? ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {approveModal && (
        <div className="modal-overlay" onClick={() => setApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Approve Invoice</span><button className="btn btn-icon" onClick={() => setApproveModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Approved By <span className="required">*</span></label><input className="form-input" value={approveForm.approved_by} onChange={e => setApproveForm({ ...approveForm, approved_by: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={approveForm.approval_notes ?? ''} onChange={e => setApproveForm({ ...approveForm, approval_notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setApproveModal(false)}>Cancel</button><button className="btn btn-success" onClick={handleApprove} disabled={submitting || !approveForm.approved_by}>{submitting ? 'Approving...' : 'Approve'}</button></div>
          </div>
        </div>
      )}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => setRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Reject Invoice</span><button className="btn btn-icon" onClick={() => setRejectModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Rejected By <span className="required">*</span></label><input className="form-input" value={rejectForm.rejected_by} onChange={e => setRejectForm({ ...rejectForm, rejected_by: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Rejection Reason <span className="required">*</span></label><textarea className="form-input" value={rejectForm.rejection_reason} onChange={e => setRejectForm({ ...rejectForm, rejection_reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setRejectModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReject} disabled={submitting || !rejectForm.rejected_by || !rejectForm.rejection_reason}>{submitting ? 'Rejecting...' : 'Reject'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}