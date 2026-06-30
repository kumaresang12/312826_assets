import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_transfers, create_transfer, cancel_transfer, list_accounts, list_beneficiaries } from '../api-client';
import type { Transfer, TransferCreate, TransferListParams, TransferStatus, Account, Beneficiary } from '../types';
import { TRANSFER_STATUS_OPTIONS } from '../types';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}
function getStatusPill(status: TransferStatus) {
  const colors: Record<TransferStatus, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red', cancelled: 'pill-gray' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}
function generateIdempotencyKey(): string {
  return `txn_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TransferListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TransferCreate>({ source_account_id: '', beneficiary_id: '', amount: 0, currency: 'USD', idempotency_key: generateIdempotencyKey() });
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadTransfers = async (params: TransferListParams) => {
    setLoading(true);
    try {
      const res = await list_transfers(params);
      setTransfers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadFormData = async () => {
    try {
      const [accRes, benRes] = await Promise.all([
        list_accounts({ status: 'active', page_size: 100 }),
        list_beneficiaries({ status: 'active', page_size: 100 }),
      ]);
      setAccounts(accRes.items);
      setBeneficiaries(benRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  useEffect(() => { loadTransfers(filters); }, [filters]);
  useEffect(() => { loadFormData(); }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_transfer(form);
      showToast('Transfer initiated', 'success');
      setShowModal(false);
      setForm({ source_account_id: '', beneficiary_id: '', amount: 0, currency: 'USD', idempotency_key: generateIdempotencyKey() });
      loadTransfers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (transfer: Transfer) => {
    if (!window.confirm('Cancel this transfer?')) return;
    setCancelling(transfer.id);
    try {
      await cancel_transfer(transfer.id);
      showToast('Transfer cancelled', 'success');
      loadTransfers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCancelling(null);
    }
  };

  const getBeneficiaryName = (id: string) => {
    const ben = beneficiaries.find((b) => b.id === id);
    return ben ? ben.beneficiary_name : id;
  };

  const columns: Column<Transfer>[] = [
    { key: 'transfer_number', header: 'Transfer #' },
    { key: 'amount', header: 'Amount', render: (v, row) => formatCurrency(v as number, row.currency) },
    { key: 'currency', header: 'Currency' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as TransferStatus) },
    { key: 'beneficiary_id', header: 'Beneficiary', render: (v) => getBeneficiaryName(v as string) },
    { key: 'scheduled_date', header: 'Scheduled', render: (v) => v ? formatDate(v as string) : '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        row.status === 'pending' ? (
          <button className="btn btn-sm btn-secondary" onClick={() => handleCancel(row)} disabled={cancelling === row.id}>
            {cancelling === row.id ? 'Cancelling...' : 'Cancel'}
          </button>
        ) : null
      )
    },
  ];

  const today = new Date().toISOString().split('T')[0];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transfers</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Transfer</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as TransferStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TRANSFER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" placeholder="Start date" value={filters.start_date || ''} onChange={(e) => setFilters((f) => ({ ...f, start_date: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" placeholder="End date" value={filters.end_date || ''} onChange={(e) => setFilters((f) => ({ ...f, end_date: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        <DataTable<Transfer> data={transfers} columns={columns} loading={loading} emptyMessage="No transfers found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Transfer</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Source Account <span className="required">*</span></label>
                <select className="form-select" value={form.source_account_id} onChange={(e) => setForm({ ...form, source_account_id: e.target.value })}>
                  <option value="">Select account</option>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_name} ({a.account_number})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Beneficiary <span className="required">*</span></label>
                <select className="form-select" value={form.beneficiary_id} onChange={(e) => setForm({ ...form, beneficiary_id: e.target.value })}>
                  <option value="">Select beneficiary</option>
                  {beneficiaries.map((b) => <option key={b.id} value={b.id}>{b.beneficiary_name} - {b.bank_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount <span className="required">*</span></label>
                <input className="form-input" type="number" min="0.01" step="0.01" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <select className="form-select" value={form.currency || 'USD'} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled Date</label>
                <input className="form-input" type="date" min={today} value={form.scheduled_date || ''} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Memo</label>
                <textarea className="form-textarea" value={form.memo || ''} onChange={(e) => setForm({ ...form, memo: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Processing...' : 'Create Transfer'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}