import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_accounts, create_account, update_account, delete_account } from '../api-client';
import type { Account, AccountCreate, AccountUpdate, AccountListParams, AccountStatus, AccountType } from '../types';
import { ACCOUNT_STATUS_OPTIONS, ACCOUNT_TYPE_OPTIONS } from '../types';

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

export default function AccountsPage() {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AccountListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editAccount, setEditAccount] = useState<Account | null>(null);
  const [form, setForm] = useState<AccountCreate>({ account_name: '', account_type: 'checking', currency: 'USD', owner_name: '', owner_email: '' });
  const [editForm, setEditForm] = useState<AccountUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadAccounts = async (params: AccountListParams) => {
    setLoading(true);
    try {
      const res = await list_accounts(params);
      setAccounts(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAccounts(filters); }, [filters]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_account(form);
      showToast('Account created', 'success');
      setShowModal(false);
      setForm({ account_name: '', account_type: 'checking', currency: 'USD', owner_name: '', owner_email: '' });
      loadAccounts(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editAccount) return;
    setSaving(true);
    try {
      await update_account(editAccount.id, editForm);
      showToast('Account updated', 'success');
      setEditAccount(null);
      loadAccounts(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (account: Account) => {
    if (!window.confirm('Are you sure you want to close this account?')) return;
    try {
      await delete_account(account.id);
      showToast('Account closed', 'success');
      loadAccounts(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEdit = (account: Account) => {
    setEditAccount(account);
    setEditForm({ account_name: account.account_name, status: account.status, owner_name: account.owner_name, owner_email: account.owner_email });
  };

  const columns: Column<Account>[] = [
    { key: 'account_number', header: 'Account #' },
    { key: 'account_name', header: 'Name' },
    { key: 'account_type', header: 'Type', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as AccountStatus) },
    { key: 'balance', header: 'Balance', render: (v, row) => formatCurrency(v as number, row.currency) },
    { key: 'currency', header: 'Currency' },
    { key: 'owner_name', header: 'Owner' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/accounts/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Accounts</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Account</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search accounts..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as AccountStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {ACCOUNT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.account_type || ''} onChange={(e) => setFilters((f) => ({ ...f, account_type: (e.target.value || undefined) as AccountType | undefined, page: 1 }))}>
          <option value="">All Types</option>
          {ACCOUNT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<Account> data={accounts} columns={columns} loading={loading} emptyMessage="No accounts found" />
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
              <h2 className="modal-title">Add Account</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Account Name <span className="required">*</span></label>
                <input className="form-input" value={form.account_name} onChange={(e) => setForm({ ...form, account_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Account Type <span className="required">*</span></label>
                <select className="form-select" value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value as AccountType })}>
                  {ACCOUNT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Currency <span className="required">*</span></label>
                <select className="form-select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name <span className="required">*</span></label>
                <input className="form-input" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.owner_email} onChange={(e) => setForm({ ...form, owner_email: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editAccount && (
        <div className="modal-overlay" onClick={() => setEditAccount(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Account</h2>
              <button className="modal-close" onClick={() => setEditAccount(null)}>&times;</button>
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
              <button className="btn btn-secondary" onClick={() => setEditAccount(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}