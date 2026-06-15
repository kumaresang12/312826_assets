import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, approve_invoice } from '../api-client';
import type { InvoiceResponse, ApprovalAction } from '../types';
export default function ApprovePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<ApprovalAction>({ approver_name: '', comments: '', is_autonomous: false });
  useEffect(() => {
    if (id) {
      const load = async () => {
        try {
          const data = await get_invoice(id);
          setInvoice(data);
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      load();
    }
  }, [id]);
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await approve_invoice(id, form);
      setToast('Invoice approved successfully');
      setTimeout(() => navigate('/invoices'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!invoice) return <div className="card">Invoice not found</div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Approve Invoice</h1>
          <p className="page-subtitle">{invoice.invoice_number}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Invoice Details</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Vendor:</span> {invoice.vendor_name}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Amount:</span> ${invoice.amount.toLocaleString()}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Tier:</span> {invoice.approval_tier || '-'}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Risk Score:</span> {invoice.risk_score?.toFixed(2) || '-'}</div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <div className="form-group">
            <label className="form-label">Approver Name</label>
            <input className="form-input" value={form.approver_name || ''} onChange={(e) => setForm({ ...form, approver_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Comments</label>
            <textarea className="form-textarea" value={form.comments || ''} onChange={(e) => setForm({ ...form, comments: e.target.value })} />
          </div>
          <button className="btn btn-success" onClick={handleApprove} disabled={submitting}>
            {submitting ? 'Approving...' : '✓ Approve Invoice'}
          </button>
        </div>
      </div>
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}