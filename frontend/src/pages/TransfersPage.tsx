import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_transfers, get_accounts, create_transfer } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TransferResponse, TransferListParams, AccountResponse, TransferCreateRequest } from '../types';
import { TRANSFER_STATUS_OPTIONS } from '../types';

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<TransferResponse[]>([]);
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TransferListParams>({});
  const [createForm, setCreateForm] = useState<TransferCreateRequest>({
    from_account_id: '',
    to_account_id: '',
    amount: 0,
    currency: 'INR',
    description: ''
  });
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: TransferListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_transfers(params);
      setTransfers(response.transfers);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const response = await get_accounts({ page_size: 100 });
      setAccounts(response.accounts);
    } catch (err) {
      console.error('Failed to load accounts:', err);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadAccounts();
  }, []);

  const formatDate = (dateStr: string | null | undefined) => {
    return dateStr ? new Date(dateStr).toLocaleString('en-IN') : '-';
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR'
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const badgeClass = status === 'COMPLETED' ? 'badge-success' : 
                      status === 'PENDING' ? 'badge-warning' : 
                      status === 'FAILED' ? 'badge-error' : 'badge-gray';
    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  const getAccountName = (accountId: string) => {
    const account = accounts.find(acc => acc.id === accountId);
    return account ? (account.nickname || account.account_number) : accountId;
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!createForm.from_account_id || !createForm.to_account_id || createForm.amount <= 0) {
      setToast('Please fill in all required fields');
      return;
    }

    if (createForm.from_account_id === createForm.to_account_id) {
      setToast('Source and destination accounts must be different');
      return;
    }

    try {
      setCreating(true);
      const newTransfer = await create_transfer(createForm);
      setTransfers(prev => [newTransfer, ...prev]);
      setCreateForm({
        from_account_id: '',
        to_account_id: '',
        amount: 0,
        currency: 'INR',
        description: ''
      });
      setToast('Transfer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const columns: Column<TransferResponse>[] = [
    { key: 'transfer_number', header: 'Transfer #' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'from_account_id',
      header: 'From Account',
      render: (value) => getAccountName(String(value))
    },
    {
      key: 'to_account_id',
      header: 'To Account',
      render: (value) => getAccountName(String(value))
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => formatCurrency(Number(value), row.currency)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'processed_at',
      header: 'Processed',
      render: (value) => formatDate(value ? String(value) : undefined)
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
        <h1 className="page-title">Transfers</h1>
        <button className="btn btn-secondary" onClick={() => { loadData(filters); loadAccounts(); }}>
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Create New Transfer</h2>
          </div>
          <form onSubmit={handleCreateTransfer} className="space-y-4">
            <div className="form-group">
              <label className="label">From Account *</label>
              <select
                className="select"
                value={createForm.from_account_id}
                onChange={(e) => setCreateForm(prev => ({ ...prev, from_account_id: e.target.value }))}
                required
              >
                <option value="">Select account</option>
                {accounts.filter(acc => acc.status === 'ACTIVE').map(account => (
                  <option key={account.id} value={account.id}>
                    {account.nickname || account.account_number} (₹{account.balance.toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">To Account *</label>
              <select
                className="select"
                value={createForm.to_account_id}
                onChange={(e) => setCreateForm(prev => ({ ...prev, to_account_id: e.target.value }))}
                required
              >
                <option value="">Select account</option>
                {accounts.filter(acc => acc.status === 'ACTIVE').map(account => (
                  <option key={account.id} value={account.id}>
                    {account.nickname || account.account_number}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Amount *</label>
              <input
                type="number"
                className="input"
                value={createForm.amount || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                min="0.01"
                step="0.01"
                required
              />
            </div>
            <div className="form-group">
              <label className="label">Currency *</label>
              <select
                className="select"
                value={createForm.currency}
                onChange={(e) => setCreateForm(prev => ({ ...prev, currency: e.target.value }))}
                required
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Description</label>
              <textarea
                className="textarea"
                value={createForm.description}
                onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Optional description"
              />
            </div>
            <button type="submit" className="btn btn-primary w-full" disabled={creating}>
              {creating ? 'Creating...' : 'Create Transfer'}
            </button>
          </form>
        </div>

        <div className="card col-span-2">
          <div className="card-header">
            <h2 className="card-title">Filters</h2>
          </div>
          <div className="filters-grid">
            <div className="form-group">
              <label className="label">From Account</label>
              <select
                className="select"
                value={filters.from_account_id || ''}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  from_account_id: e.target.value || undefined
                }))}
              >
                <option value="">All Accounts</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>
                    {account.nickname || account.account_number}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">To Account</label>
              <select
                className="select"
                value={filters.to_account_id || ''}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  to_account_id: e.target.value || undefined
                }))}
              >
                <option value="">All Accounts</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>
                    {account.nickname || account.account_number}
                  </option>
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
                {TRANSFER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={transfers}
          columns={columns}
          onRowClick={(transfer) => navigate(`/transfers/${transfer.id}`)}
          loading={loading}
          error={error}
          emptyMessage="No transfers found"
        />
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}