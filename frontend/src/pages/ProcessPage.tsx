import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_invoice, process_invoice } from '../api-client';
import type { InvoiceResponse } from '../types';
export default function ProcessPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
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
  const handleProcess = async () => {
    if (!id) return;
    setProcessing(true);
    try {
      await process_invoice(id);
      setToast('Processing initiated successfully');
      setTimeout(() => navigate('/invoices'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessing(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!invoice) return <div className="card">Invoice not found</div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Process Invoice</h1>
          <p className="page-subtitle">{invoice.invoice_number}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Invoice Details</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Vendor:</span> {invoice.vendor_name}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Amount:</span> ${invoice.amount.toLocaleString()}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Status:</span> {invoice.status}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Date:</span> {new Date(invoice.invoice_date).toLocaleDateString()}</div>
        </div>
        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border-color)' }}>
          <button className="btn btn-primary" onClick={handleProcess} disabled={processing}>
            {processing ? 'Processing...' : '⚡ Start OCR Extraction & Validation'}
          </button>
        </div>
      </div>
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}