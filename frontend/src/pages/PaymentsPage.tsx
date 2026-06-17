import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_payments, update_payment } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PaymentResponse, PaymentUpdate, PaymentListParams, PaymentStatus, PaymentMethod } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

function formatDate(d: string | null): string {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-US');
}

function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getStatusPill(status: PaymentStatus): string {
  const map: Record<PaymentStatus, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
  return map[status] || 'pill-gray';
}

export default function PaymentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PaymentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [showFailure, setShowFailure] = useState<PaymentResponse | null>(null);
  const [failureReason, setFailureReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const load = async (p: PaymentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_payments(p);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };

  const handleStatusUpdate = async (id: string, status: PaymentStatus) => {
    if (status === 'failed') {
      const item = items.find(i => i.id === id);
      if (item) {
        setShowFailure(item);
        setFailureReason('');
      }
      return;
    }
    setSaving(true);
    try {
      await update_payment(id, { status });
      setToast({ msg: `Payment marked as ${status}`, type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleFailureSubmit = async () => {
    if (!showFailure) return;
    setSaving(true);
    try {
      await update_payment(showFailure.id, { status: 'failed', failure_reason: failureReason });
      setShowFailure(null);
      setToast({ msg: 'Payment marked as failed', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_reference', header: 'Reference' },
    { key: 'claim_number', header: 'Claim #' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as PaymentStatus)}`}>{v as string}</span> },
    { key: 'processed_date', header: 'Processed', render: (v) => formatDate(v as string | null) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {row.status === 'pending' && (
          <button className="btn btn-sm btn-primary" onClick={() => handleStatusUpdate(row.id, 'processing')} disabled={saving}>Mark Processing</button>
        )}
        {row.status === 'processing' && (
          <>
            <button className="btn btn-sm btn-success" onClick={() => handleStatusUpdate(row.id, 'completed')} disabled={saving}>Mark Completed</button>
            <button className="btn btn-sm btn-danger" onClick={() => handleStatusUpdate(row.id, 'failed')} disabled={saving}>Mark Failed</button>
          </>
        )}
      </div>
    )}
  ];

  const pageCount = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by reference or claim..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PaymentStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.payment_method || ''} onChange={e => setFilters(f => ({ ...f, payment_method: e.target.value as PaymentMethod || undefined, page: 1 }))}>
            <option value="">All Methods</option>
            {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onRowClick={row => navigate(`/claims/${row.claim_id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total} results</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {pageCount || 1}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === pageCount || pageCount === 0} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showFailure && (
        <div className="modal-overlay" onClick={() => setShowFailure(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Payment as Failed</h2>
              <button className="modal-close" onClick={() => setShowFailure(null)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">Failure Reason</label>
              <textarea className="form-textarea" value={failureReason} onChange={e => setFailureReason(e.target.value)} placeholder="Enter the reason for payment failure..." />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowFailure(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleFailureSubmit} disabled={saving}>{saving ? 'Processing...' : 'Mark Failed'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}