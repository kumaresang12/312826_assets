import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, reject_invoice } from '../api-client';
import type { InvoiceResponse, RejectionAction } from '../types';
export default function RejectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<RejectionAction>({ reason: '', rejector_name: '' });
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
  const handleReject = async () => {
    if (!id || !form.reason) return;
    setSubmitting(true);
    try {
      await reject_invoice(id, form);
      setToast('Invoice rejected');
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
          <h1 className="page-title">Reject Invoice</h1>
          <p className="page-subtitle">{invoice.invoice_number}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Invoice Details</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Vendor:</span> {invoice.vendor_name}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Amount:</span> ${invoice.amount.toLocaleString()}</div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <div className="form-group">
            <label className="form-label required">Rejection Reason</label>
            <textarea className="form-textarea" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Provide reason for rejection" />
          </div>
          <div className="form-group">
            <label className="form-label">Rejector Name</label>
            <input className="form-input" value={form.rejector_name || ''} onChange={(e) => setForm({ ...form, rejector_name: e.target.value })} />
          </div>
          <button className="btn btn-danger" onClick={handleReject} disabled={submitting || !form.reason}>
            {submitting ? 'Rejecting...' : '✗ Reject Invoice'}
          </button>
        </div>
      </div>
      {toast && <div className="toast error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}