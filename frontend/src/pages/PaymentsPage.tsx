import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_payments, create_payment, update_payment, process_payment, list_claims } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, ClaimResponse } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function PaymentsPage() {
  const [data, setData] = useState<PaymentResponse[]>([]);
  const [approvedClaims, setApprovedClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({
    claim_id: '', amount: 0, payment_method: 'ach', payee_name: '',
  });
  const [editForm, setEditForm] = useState<PaymentUpdate>({});
  const loadData = async (params: PaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_payments({ ...params, page, page_size: 20 });
      setData(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_claims({ status: 'approved', page_size: 100 });
        setApprovedClaims(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const handleCreate = async () => {
    try {
      await create_payment({ ...form, amount: Number(form.amount) });
      setShowCreate(false);
      setForm({ claim_id: '', amount: 0, payment_method: 'ach', payee_name: '' });
      setToast('Payment created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_payment(editItem.id, editForm);
      setShowEdit(false);
      setEditItem(null);
      setToast('Payment updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleProcess = async (id: string) => {
    setProcessing(id);
    try {
      await process_payment(id);
      setToast('Payment processed successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessing(null);
    }
  };
  const openEdit = (item: PaymentResponse) => {
    setEditItem(item);
    setEditForm({
      status: item.status,
      payment_date: item.payment_date || '',
      notes: item.notes || '',
    });
    setShowEdit(true);
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green',
      failed: 'pill-red', refunded: 'pill-purple',
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_reference', header: 'Reference' },
    { key: 'claim_number', header: 'Claim #' },
    { key: 'payee_name', header: 'Payee' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method', render: (v) => (v as string).toUpperCase() },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'payment_date', header: 'Payment Date', render: (v) => (v as string) || 'N/A' },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Payment</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by reference..."
            onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value as PaymentListParams['status'] || undefined })); }}>
            <option value="">All Status</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.payment_method || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, payment_method: e.target.value as PaymentListParams['payment_method'] || undefined })); }}>
            <option value="">All Methods</option>
            {PAYMENT_METHOD_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
          <input type="date" className="filter-input" placeholder="From" value={filters.date_from || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, date_from: e.target.value || undefined })); }} />
          <input type="date" className="filter-input" placeholder="To" value={filters.date_to || ''}
            onChange={e => { setPage(1); setFilters(f => ({ ...f, date_to: e.target.value || undefined })); }} />
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading">Loading...</div>
        ) : data.length === 0 ? (
          <div className="empty-state">No payments found</div>
        ) : (
          <>
            <DataTable
              data={data}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  {row.status === 'pending' && (
                    <button className="btn btn-success btn-sm" onClick={() => handleProcess(row.id)} disabled={processing === row.id}>
                      {processing === row.id ? 'Processing...' : 'Process'}
                    </button>
                  )}
                  <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                </div>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {data.length} of {total} payments</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Payment</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Claim</label>
                <select className="form-select" value={form.claim_id}
                  onChange={e => setForm({ ...form, claim_id: e.target.value })}>
                  <option value="">Select approved claim...</option>
                  {approvedClaims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.policyholder_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Amount</label>
                  <input type="number" className="form-input" step="0.01" value={form.amount}
                    onChange={e => setForm({ ...form, amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Payment Method</label>
                  <select className="form-select" value={form.payment_method}
                    onChange={e => setForm({ ...form, payment_method: e.target.value as PaymentCreate['payment_method'] })}>
                    {PAYMENT_METHOD_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Payee Name</label>
                <input type="text" className="form-input" value={form.payee_name}
                  onChange={e => setForm({ ...form, payee_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Account Last 4 Digits</label>
                <input type="text" className="form-input" maxLength={4} value={form.payee_account_last_four || ''}
                  onChange={e => setForm({ ...form, payee_account_last_four: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''}
                  onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Payment</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value as PaymentUpdate['status'] })}>
                  {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Date</label>
                <input type="date" className="form-input" value={editForm.payment_date || ''}
                  onChange={e => setEditForm({ ...editForm, payment_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}