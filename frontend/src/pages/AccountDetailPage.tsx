import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_account, get_transactions, update_account } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AccountResponse, TransactionResponse, AccountUpdateRequest } from '../types';
import { ACCOUNT_STATUS_OPTIONS } from '../types';

export default function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [account, setAccount] = useState<AccountResponse | null>(null);
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModal, setEditModal] = useState<{ form: AccountUpdateRequest } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const [accountRes, transactionsRes] = await Promise.all([
        get_account(id),
        get_transactions({ account_id: id, page_size: 20 })
      ]);
      setAccount(accountRes);
      setTransactions(transactionsRes.transactions);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR'
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-IN');
  };

  const getStatusBadge = (status: string) => {
    const badgeClass = status === 'ACTIVE' ? 'badge-success' : 
                      status === 'INACTIVE' ? 'badge-gray' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  const getTransactionTypeBadge = (type: string) => {
    const badgeClass = type === 'CREDIT' ? 'badge-success' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{type}</span>;
  };

  const handleEditAccount = async () => {
    if (!account || !editModal) return;
    
    try {
      const updated = await update_account(account.id, editModal.form);
      setAccount(updated);
      setEditModal(null);
      setToast('Account updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<TransactionResponse>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => formatDate(String(value))
    },
    { key: 'description', header: 'Description' },
    { key: 'category', header: 'Category' },
    {
      key: 'transaction_type',
      header: 'Type',
      render: (value) => getTransactionTypeBadge(String(value))
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => `${row.transaction_type === 'DEBIT' ? '-' : '+'}₹${Number(value).toLocaleString('en-IN')}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => {
        const badgeClass = value === 'COMPLETED' ? 'badge-success' : 
                          value === 'PENDING' ? 'badge-warning' : 'badge-error';
        return <span className={`badge ${badgeClass}`}>{value}</span>;
      }
    },
    {
      key: 'balance_after',
      header: 'Balance After',
      render: (value) => value ? `₹${Number(value).toLocaleString('en-IN')}` : '-'
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) {
    return <div className="loading">Loading account details...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!account) {
    return <div className="error">Account not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Account Details</h1>
        <div className="flex gap-2">
          <button 
            className="btn btn-primary"
            onClick={() => setEditModal({ form: { nickname: account.nickname, status: account.status } })}
          >
            Edit Account
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/accounts')}>
            Back
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Account Information</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Account Number</div>
              <div className="font-medium">{account.account_number}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Account Type</div>
              <div className="font-medium">{account.account_type}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Nickname</div>
              <div className="font-medium">{account.nickname || '-'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Status</div>
              <div>{getStatusBadge(account.status)}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Balance Information</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Current Balance</div>
              <div className="font-medium text-2xl currency">
                {formatCurrency(account.balance, account.currency)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Currency</div>
              <div className="font-medium">{account.currency}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Last Updated</div>
              <div className="font-medium">{formatDate(account.updated_at)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Created</div>
              <div className="font-medium">{formatDate(account.created_at)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Transaction History</h2>
        </div>
        <DataTable
          data={transactions}
          columns={columns}
          onRowClick={(transaction) => navigate(`/transactions/${transaction.id}`)}
          loading={false}
          error={undefined}
          emptyMessage="No transactions found for this account"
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
                  value={editModal.form.status || account.status}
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