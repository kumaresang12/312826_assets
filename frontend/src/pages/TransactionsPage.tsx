import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_account, update_account, list_account_transactions } from '../api-client';
import type { Account, AccountUpdate, Transaction, TransactionListParams, AccountStatus, TransactionType } from '../types';
import { ACCOUNT_STATUS_OPTIONS } from '../types';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}
function getStatusPill(status: AccountStatus) {
  const colors: Record<AccountStatus, string> = { active: 'pill-green', pending: 'pill-yellow', suspended: 'pill-orange', closed: 'pill-gray' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}
function getTxTypePill(type: TransactionType) {
  const colors: Record<TransactionType, string> = { credit: 'pill-green', debit: 'pill-red' };
  return <span className={`pill ${colors[type]}`}>{type}</span>;
}

export default function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(true);
  const [txParams, setTxParams] = useState<TransactionListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(0);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<AccountUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadAccount = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_account(id);
      setAccount(data);
      setEditForm({ account_name: data.account_name, status: data.status, owner_name: data.owner_name, owner_email: data.owner_email });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async () => {
    if (!id) return;
    setTxLoading(true);
    try {
      const res = await list_account_transactions(id, txParams);
      setTransactions(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setTxLoading(false);
    }
  };

  useEffect(() => { loadAccount(); }, [id]);
  useEffect(() => { loadTransactions(); }, [id, txParams]);

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_account(id, editForm);
      showToast('Account updated', 'success');
      setShowEdit(false);
      loadAccount();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const txColumns: Column<Transaction>[] = [
    { key: 'reference_number', header: 'Reference' },
    { key: 'transaction_type', header: 'Type', render: (v) => getTxTypePill(v as TransactionType) },
    { key: 'amount', header: 'Amount', render: (v, row) => formatCurrency(v as number, row.currency) },
    { key: 'description', header: 'Description' },
    { key: 'balance_after', header: 'Balance After', render: (v, row) => formatCurrency(v as number, row.currency) },
    { key: 'created_at', header: 'Date', render: (v) => formatDate(v as string) },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (!account) return <div className="empty-state">Account not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back to Accounts</button>
      <div className="page-header">
        <h1 className="page-title">{account.account_name}</h1>
        <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit Account</button>
      </div>
      <div className="card">
        <h3 className="card-title">Account Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Account Number</div><div className="detail-value">{account.account_number}</div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value" style={{ textTransform: 'capitalize' }}>{account.account_type}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(account.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Balance</div><div className="detail-value">{formatCurrency(account.balance, account.currency)}</div></div>
          <div className="detail-item"><div className="detail-label">Currency</div><div className="detail-value">{account.currency}</div></div>
          <div className="detail-item"><div className="detail-label">Owner</div><div className="detail-value">{account.owner_name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{account.owner_email}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(account.created_at)}</div></div>
        </div>
      </div>
      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Transaction History</h3>
          <div className="filters-bar" style={{ marginBottom: 0 }}>
            <input type="date" className="filter-input" value={txParams.start_date || ''} onChange={(e) => setTxParams((p) => ({ ...p, start_date: e.target.value || undefined, page: 1 }))} />
            <input type="date" className="filter-input" value={txParams.end_date || ''} onChange={(e) => setTxParams((p) => ({ ...p, end_date: e.target.value || undefined, page: 1 }))} />
          </div>
        </div>
        <DataTable<Transaction> data={transactions} columns={txColumns} loading={txLoading} emptyMessage="No transactions found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={txParams.page === 1} onClick={() => setTxParams((p) => ({ ...p, page: (p.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {txParams.page} of {totalPages}</span>
            <button className="pagination-btn" disabled={txParams.page === totalPages} onClick={() => setTxParams((p) => ({ ...p, page: (p.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Account</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input className="form-input" value={editForm.account_name || ''} onChange={(e) => setEditForm({ ...editForm, account_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as AccountStatus })}>
                  {ACCOUNT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name</label>
                <input className="form-input" value={editForm.owner_name || ''} onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner Email</label>
                <input className="form-input" type="email" value={editForm.owner_email || ''} onChange={(e) => setEditForm({ ...editForm, owner_email: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}