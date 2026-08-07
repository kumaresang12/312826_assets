import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, update_invoice, validate_invoice, approve_invoice, reject_invoice, process_payment, list_suppliers } from '../api-client';
import type { InvoiceResponse, InvoiceUpdateRequest, SupplierResponse } from '../types';
const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP'] as const;
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [form, setForm] = useState<InvoiceUpdateRequest>({});
  const [approvalNotes, setApprovalNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) {
      loadInvoice();
      loadSuppliers();
    }
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadSuppliers = async () => {
    try {
      const res = await list_suppliers({ page_size: 100 });
      setSuppliers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadInvoice = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_invoice(id!);
      setInvoice(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleValidate = async () => {
    setActionLoading('validate');
    try {
      const updated = await validate_invoice(id!);
      setInvoice(updated);
      setToast('Validation initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const handleApprove = async () => {
    setSubmitting(true);
    try {
      const updated = await approve_invoice(id!, { notes: approvalNotes || undefined });
      setInvoice(updated);
      setShowApproveModal(false);
      setApprovalNotes('');
      setToast('Invoice approved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleReject = async () => {
    if (!rejectionReason.trim()) return;
    setSubmitting(true);
    try {
      const updated = await reject_invoice(id!, { rejection_reason: rejectionReason });
      setInvoice(updated);
      setShowRejectModal(false);
      setRejectionReason('');
      setToast('Invoice rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handlePay = async () => {
    if (!window.confirm('Process payment for this invoice?')) return;
    setActionLoading('pay');
    try {
      const updated = await process_payment(id!);
      setInvoice(updated);
      setToast('Payment processed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const openEditModal = () => {
    if (!invoice) return;
    setForm({ invoice_number: invoice.invoice_number, amount: invoice.amount, currency: invoice.currency, due_date: invoice.due_date, description: invoice.description });
    setShowEditModal(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated = await update_invoice(id!, form);
      setInvoice(updated);
      setShowEditModal(false);
      setToast('Invoice updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatCurrency = (amount: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const formatDateTime = (date: string) => new Date(date).toLocaleString();
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!invoice) return <div className="empty-state">Invoice not found</div>;
  const isOverdue = invoice.status !== 'paid' && invoice.status !== 'archived' && new Date(invoice.due_date) < new Date();
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '1rem' }}>Invoice {invoice.invoice_number}</h1>
        </div>
        <span className={`status-pill status-${invoice.status}`}>{invoice.status.replace(/_/g, ' ')}</span>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Invoice Number</div>
            <div className="detail-value">{invoice.invoice_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Supplier</div>
            <div className="detail-value">{invoice.supplier_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Amount</div>
            <div className="detail-value amount">{formatCurrency(invoice.amount, invoice.currency)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Currency</div>
            <div className="detail-value">{invoice.currency}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className={`detail-value ${isOverdue ? 'overdue' : ''}`}>{formatDate(invoice.due_date)} {isOverdue && '(Overdue)'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{invoice.status.replace(/_/g, ' ')}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{invoice.description}</div>
          </div>
          {invoice.required_approval_level && (
            <div className="detail-item">
              <div className="detail-label">Required Approval Level</div>
              <div className="detail-value">{invoice.required_approval_level}</div>
            </div>
          )}
          {invoice.approval_notes && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Approval Notes</div>
              <div className="detail-value">{invoice.approval_notes}</div>
            </div>
          )}
          {invoice.rejection_reason && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Rejection Reason</div>
              <div className="detail-value" style={{ color: 'var(--danger)' }}>{invoice.rejection_reason}</div>
            </div>
          )}
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDateTime(invoice.created_at)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDateTime(invoice.updated_at)}</div>
          </div>
        </div>
        <div className="detail-actions">
          {invoice.status === 'pending_validation' && (
            <>
              <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
              <button className="btn btn-warning" onClick={handleValidate} disabled={actionLoading === 'validate'}>{actionLoading === 'validate' ? 'Validating...' : 'Validate'}</button>
            </>
          )}
          {invoice.status === 'pending_approval' && (
            <>
              <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>
              <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>
            </>
          )}
          {invoice.status === 'approved' && (
            <button className="btn btn-success" onClick={handlePay} disabled={actionLoading === 'pay'}>{actionLoading === 'pay' ? 'Processing...' : 'Process Payment'}</button>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Invoice</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="required">Invoice Number</label>
                  <input type="text" required maxLength={50} value={form.invoice_number || ''} onChange={e => setForm(f => ({ ...f, invoice_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Supplier</label>
                  <select disabled value={invoice.supplier_id}>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="required">Amount</label>
                  <input type="number" required min="0.01" step="0.01" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="required">Currency</label>
                  <select required value={form.currency || ''} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}>
                    {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="required">Due Date</label>
                  <input type="date" required value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Description</label>
                  <textarea required maxLength={500} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Invoice</h2>
              <button className="btn btn-icon" onClick={() => setShowApproveModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Notes (optional)</label>
                <textarea maxLength={1000} value={approvalNotes} onChange={e => setApprovalNotes(e.target.value)} placeholder="Add any approval notes..." />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={submitting}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Invoice</h2>
              <button className="btn btn-icon" onClick={() => setShowRejectModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Rejection Reason</label>
                <textarea required maxLength={1000} value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="Provide a reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={submitting || !rejectionReason.trim()}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}