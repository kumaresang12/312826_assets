import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_accounts, create_account, update_account } from '../api-client'
import type { Account, AccountListParams, CreateAccountRequest, UpdateAccountRequest } from '../types'
import { ACCOUNT_TYPE_OPTIONS, ACCOUNT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AccountListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [createForm, setCreateForm] = useState<CreateAccountRequest>({ account_type: 'savings' });
  const [editForm, setEditForm] = useState<UpdateAccountRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadAccounts = async () => {
    try {
      const response = await get_accounts(filters);
      setAccounts(response.accounts);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newAccount = await create_account(createForm);
      setAccounts(prev => [...prev, newAccount]);
      setShowCreateModal(false);
      setCreateForm({ account_type: 'savings' });
      setToast('Account created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setSubmitting(true);
    try {
      const updatedAccount = await update_account(editingAccount.id, editForm);
      setAccounts(prev => prev.map(acc => acc.id === updatedAccount.id ? updatedAccount : acc));
      setShowEditModal(false);
      setEditingAccount(null);
      setEditForm({});
      setToast('Account updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (account: Account) => {
    setEditingAccount(account);
    setEditForm({
      nickname: account.nickname || '',
      status: account.status
    });
    setShowEditModal(true);
  };

  const columns: Column<Account>[] = [
    { key: 'account_number', header: 'Account Number' },
    { key: 'account_type', header: 'Type', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { key: 'nickname', header: 'Nickname', render: (value) => String(value || '-') },
    { key: 'balance', header: 'Balance', render: (value) => `$${Number(value).toFixed(2)}` },
    { key: 'available_balance', header: 'Available', render: (value) => value ? `$${Number(value).toFixed(2)}` : '-' },
    { key: 'status', header: 'Status', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { 
      key: 'id', 
      header: 'Actions', 
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Accounts</h1>
        <p className="page-subtitle">Manage your bank accounts</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Account Type</label>
          <select 
            className="select" 
            value={filters.account_type || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, account_type: e.target.value as any || undefined }))}
          >
            <option value="">All Types</option>
            {ACCOUNT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select" 
            value={filters.status || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Status</option>
            {ACCOUNT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn" onClick={() => setShowCreateModal(true)}>
          Add Account
        </button>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={accounts}
        columns={columns}
        loading={loading}
        onRowClick={(account) => navigate(`/accounts/${account.id}`)}
        emptyMessage="No accounts found."
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Account</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Account Type <span className="required">*</span></label>
                  <select 
                    className="form-input" 
                    value={createForm.account_type} 
                    onChange={(e) => setCreateForm(prev => ({ ...prev, account_type: e.target.value as any }))}
                    required
                  >
                    {ACCOUNT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Nickname</label>
                  <input 
                    className="form-input" 
                    value={createForm.nickname || ''} 
                    onChange={(e) => setCreateForm(prev => ({ ...prev, nickname: e.target.value }))}
                    placeholder="Optional nickname"
                  />
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingAccount && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Account</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Nickname</label>
                  <input 
                    className="form-input" 
                    value={editForm.nickname || ''} 
                    onChange={(e) => setEditForm(prev => ({ ...prev, nickname: e.target.value }))}
                    placeholder="Account nickname"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-input" 
                    value={editForm.status || editingAccount.status} 
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ACCOUNT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? 'Updating...' : 'Update Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default AccountsPage;