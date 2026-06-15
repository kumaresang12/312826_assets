import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, escalate_invoice } from '../api-client';
import type { InvoiceResponse, EscalationAction } from '../types';
import { QUEUE_APPROVAL_TIER_OPTIONS } from '../types';
export default function EscalatePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<EscalationAction>({ reason: '', target_tier: 'manager' });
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
  const handleEscalate = async () => {
    if (!id || !form.reason) return;
    setSubmitting(true);
    try {
      await escalate_invoice(id, form);
      setToast('Invoice escalated');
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
          <h1 className="page-title">Escalate Invoice</h1>
          <p className="page-subtitle">{invoice.invoice_number}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Invoice Details</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Vendor:</span> {invoice.vendor_name}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Amount:</span> ${invoice.amount.toLocaleString()}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Current Tier:</span> {invoice.approval_tier || '-'}</div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <div className="form-group">
            <label className="form-label required">Escalation Reason</label>
            <textarea className="form-textarea" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Target Tier</label>
            <select className="form-select" value={form.target_tier || ''} onChange={(e) => setForm({ ...form, target_tier: e.target.value as EscalationAction['target_tier'] })}>
              {QUEUE_APPROVAL_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <button className="btn btn-warning" onClick={handleEscalate} disabled={submitting || !form.reason}>
            {submitting ? 'Escalating...' : '↑ Escalate Invoice'}
          </button>
        </div>
      </div>
      {toast && <div className="toast warning" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}