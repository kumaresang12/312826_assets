import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_cloud_accounts, create_cloud_account, update_cloud_account, delete_cloud_account } from '../api-client';
import type { CloudAccountResponse, CloudAccountRequest, CloudAccountListParams } from '../types';
import { CLOUD_PROVIDER_OPTIONS, ACCOUNT_STATUS_OPTIONS } from '../types';

function CloudAccountsPage() {
  const [accounts, setAccounts] = useState<CloudAccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CloudAccountResponse | null>(null);
  const [filters, setFilters] = useState<CloudAccountListParams>({});
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const navigate = useNavigate();

  const [createForm, setCreateForm] = useState<CloudAccountRequest>({
    account_name: '',
    cloud_provider: 'aws',
    external_account_id: '',
    credentials: {},
    is_active: true
  });

  const [editForm, setEditForm] = useState<CloudAccountRequest>({
    account_name: '',
    cloud_provider: 'aws',
    external_account_id: '',
    credentials: {},
    is_active: true
  });

  const loadData = async (params: CloudAccountListParams = {}) => {
    try {
      setLoading(true);
      const result = await get_cloud_accounts(params);
      setAccounts(result.accounts);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      setCreating(true);
      const newAccount = await create_cloud_account(createForm);
      setAccounts([...accounts, newAccount]);
      setShowCreateModal(false);
      setCreateForm({
        account_name: '',
        cloud_provider: 'aws',
        external_account_id: '',
        credentials: {},
        is_active: true
      });
      setToast('Account created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = (account: CloudAccountResponse) => {
    setEditingAccount(account);
    setEditForm({
      account_name: account.account_name,
      cloud_provider: account.cloud_provider,
      external_account_id: account.external_account_id,
      credentials: {},
      is_active: account.is_active
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingAccount) return;
    try {
      setUpdating(true);
      const updatedAccount = await update_cloud_account(editingAccount.id, editForm);
      setAccounts(accounts.map(acc => acc.id === editingAccount.id ? updatedAccount : acc));
      setShowEditModal(false);
      setEditingAccount(null);
      setToast('Account updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this account?')) return;
    try {
      setDeleting(id);
      await delete_cloud_account(id);
      setAccounts(accounts.filter(acc => acc.id !== id));
      setToast('Account deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const className = status === 'active' ? 'badge-success' : 
                     status === 'inactive' ? 'badge-secondary' : 'badge-error';
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const getProviderBadge = (provider: string) => {
    return <span className={`badge badge-${provider}`}>{provider.toUpperCase()}</span>;
  };

  const columns: Column<CloudAccountResponse>[] = [
    { key: 'account_name', header: 'Account Name' },
    { key: 'cloud_provider', header: 'Provider', render: (value) => getProviderBadge(String(value)) },
    { key: 'external_account_id', header: 'External ID' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(String(value)) },
    { 
      key: 'last_sync_at', 
      header: 'Last Sync', 
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'Never'
    },
    { 
      key: 'created_at', 
      header: 'Created', 
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => navigate(`/accounts/${row.id}`)}
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Details
          </button>
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn danger"
            disabled={deleting === row.id}
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cloud Accounts</h1>
        <p className="page-subtitle">Manage cloud account connections</p>
      </div>

      <div className="page-actions">
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add Account
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label>Provider</label>
          <select 
            value={filters.provider || ''} 
            onChange={(e) => setFilters({ ...filters, provider: e.target.value as any })}
          >
            <option value="">All Providers</option>
            {CLOUD_PROVIDER_OPTIONS.map(provider => (
              <option key={provider} value={provider}>{provider.toUpperCase()}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select 
            value={filters.status || ''} 
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {ACCOUNT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button onClick={() => setFilters({})} className="btn btn-secondary">
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        </div>
      )}

      <div className="card">
        <DataTable
          data={accounts}
          columns={columns}
          loading={loading}
          emptyMessage="No cloud accounts found. Add your first account to get started."
        />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Cloud Account</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <div className="form-group">
              <label>Account Name *</label>
              <input
                type="text"
                value={createForm.account_name}
                onChange={(e) => setCreateForm({ ...createForm, account_name: e.target.value })}
                placeholder="My AWS Production Account"
              />
            </div>
            <div className="form-group">
              <label>Cloud Provider *</label>
              <select
                value={createForm.cloud_provider}
                onChange={(e) => setCreateForm({ ...createForm, cloud_provider: e.target.value as any })}
              >
                {CLOUD_PROVIDER_OPTIONS.map(provider => (
                  <option key={provider} value={provider}>{provider.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>External Account ID *</label>
              <input
                type="text"
                value={createForm.external_account_id}
                onChange={(e) => setCreateForm({ ...createForm, external_account_id: e.target.value })}
                placeholder="123456789012"
              />
            </div>
            <div className="form-group">
              <label>Credentials (JSON)</label>
              <textarea
                value={JSON.stringify(createForm.credentials, null, 2)}
                onChange={(e) => {
                  try {
                    setCreateForm({ ...createForm, credentials: JSON.parse(e.target.value) });
                  } catch {
                    // Invalid JSON, keep the string value
                  }
                }}
                placeholder="{}"
              />
            </div>
            <div className="form-group">
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  checked={createForm.is_active}
                  onChange={(e) => setCreateForm({ ...createForm, is_active: e.target.checked })}
                />
                <label>Active</label>
              </div>
            </div>
            <div className="form-actions">
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleCreate} 
                className="btn btn-primary"
                disabled={creating || !createForm.account_name || !createForm.external_account_id}
              >
                {creating ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingAccount && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Cloud Account</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <div className="form-group">
              <label>Account Name *</label>
              <input
                type="text"
                value={editForm.account_name}
                onChange={(e) => setEditForm({ ...editForm, account_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Cloud Provider *</label>
              <select
                value={editForm.cloud_provider}
                onChange={(e) => setEditForm({ ...editForm, cloud_provider: e.target.value as any })}
              >
                {CLOUD_PROVIDER_OPTIONS.map(provider => (
                  <option key={provider} value={provider}>{provider.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>External Account ID *</label>
              <input
                type="text"
                value={editForm.external_account_id}
                onChange={(e) => setEditForm({ ...editForm, external_account_id: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Credentials (JSON)</label>
              <textarea
                value={JSON.stringify(editForm.credentials, null, 2)}
                onChange={(e) => {
                  try {
                    setEditForm({ ...editForm, credentials: JSON.parse(e.target.value) });
                  } catch {
                    // Invalid JSON, keep the string value
                  }
                }}
              />
            </div>
            <div className="form-group">
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  checked={editForm.is_active}
                  onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                />
                <label>Active</label>
              </div>
            </div>
            <div className="form-actions">
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleUpdate} 
                className="btn btn-primary"
                disabled={updating || !editForm.account_name || !editForm.external_account_id}
              >
                {updating ? 'Updating...' : 'Update Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default CloudAccountsPage;