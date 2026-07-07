import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_accounts, update_account } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AccountResponse, AccountListParams, AccountUpdateRequest } from '../types';
import { ACCOUNT_TYPE_OPTIONS, ACCOUNT_STATUS_OPTIONS } from '../types';

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AccountListParams>({});
  const [editModal, setEditModal] = useState<{ account: AccountResponse; form: AccountUpdateRequest } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: AccountListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_accounts(params);
      setAccounts(response.accounts);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR'
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const badgeClass = status === 'ACTIVE' ? 'badge-success' : 
                      status === 'INACTIVE' ? 'badge-gray' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  const handleEditAccount = async () => {
    if (!editModal) return;
    
    try {
      const updated = await update_account(editModal.account.id, editModal.form);
      setAccounts(prev => prev.map(acc => acc.id === updated.id ? updated : acc));
      setEditModal(null);
      setToast('Account updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<AccountResponse>[] = [
    { key: 'account_number', header: 'Account Number' },
    { key: 'account_type', header: 'Type' },
    {
      key: 'nickname',
      header: 'Nickname',
      render: (value) => value || '-'
    },
    {
      key: 'balance',
      header: 'Balance',
      render: (value, row) => formatCurrency(Number(value), row.currency)
    },
    { key: 'currency', header: 'Currency' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Accounts</h1>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          Refresh
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="label">Account Type</label>
            <select
              className="select"
              value={filters.account_type || ''}
              onChange={(e) => setFilters(prev => ({
                ...prev,
                account_type: e.target.value as any || undefined
              }))}
            >
              <option value="">All</option>
              {ACCOUNT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({
                ...prev,
                status: e.target.value as any || undefined
              }))}
            >
              <option value="">All</option>
              {ACCOUNT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={accounts}
          columns={columns}
          onRowClick={(account) => navigate(`/accounts/${account.id}`)}
          loading={loading}
          error={error}
          emptyMessage="No accounts found"
        />
      </div>

      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Account</h2>
              <button className="modal-close" onClick={() => setEditModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="label">Nickname</label>
                <input
                  type="text"
                  className="input"
                  value={editModal.form.nickname || ''}
                  onChange={(e) => setEditModal(prev => prev ? {
                    ...prev,
                    form: { ...prev.form, nickname: e.target.value || undefined }
                  } : null)}
                />
              </div>
              <div className="form-group">
                <label className="label">Status</label>
                <select
                  className="select"
                  value={editModal.form.status || editModal.account.status}
                  onChange={(e) => setEditModal(prev => prev ? {
                    ...prev,
                    form: { ...prev.form, status: e.target.value as any }
                  } : null)}
                >
                  {ACCOUNT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEditAccount}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}