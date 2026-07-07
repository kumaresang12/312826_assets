import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { get_transactions, get_transaction, get_accounts } from '../api-client'
import type { Transaction, TransactionListParams, Account } from '../types'
import { TRANSACTION_TYPE_OPTIONS, TRANSACTION_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TransactionListParams>({});
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    if (id) {
      loadTransactionDetail();
    } else {
      loadTransactions();
      loadAccounts();
    }
  }, [id, filters]);

  const loadTransactions = async () => {
    try {
      const response = await get_transactions(filters);
      setTransactions(response.transactions);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTransactionDetail = async () => {
    if (!id) return;
    try {
      const data = await get_transaction(id);
      setTransaction(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const response = await get_accounts();
      setAccounts(response.accounts);
    } catch (e) {
      console.error('Failed to load accounts for filter:', e);
    }
  };

  const refreshTransactions = async () => {
    setLoading(true);
    await loadTransactions();
  };

  if (id && transaction) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Transaction Details</h1>
          <p className="page-subtitle">Transaction ID: {transaction.id}</p>
        </div>
        
        <div className="card">
          <div className="card-body">
            <div className="form-grid">
              <div>
                <strong>Description:</strong> {transaction.description}
              </div>
              <div>
                <strong>Type:</strong> <span className={`pill pill-${transaction.transaction_type}`}>{transaction.transaction_type}</span>
              </div>
              <div>
                <strong>Amount:</strong> <span className="amount">${transaction.amount.toFixed(2)}</span>
              </div>
              <div>
                <strong>Status:</strong> <span className={`pill pill-${transaction.status}`}>{transaction.status}</span>
              </div>
              <div>
                <strong>Reference Number:</strong> {transaction.reference_number || '-'}
              </div>
              <div>
                <strong>Date:</strong> {new Date(transaction.created_at).toLocaleString()}
              </div>
            </div>
            <div style={{ marginTop: '24px' }}>
              <button className="btn btn-secondary" onClick={() => navigate('/transactions')}>
                Back to Transactions
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const columns: Column<Transaction>[] = [
    { key: 'created_at', header: 'Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'description', header: 'Description' },
    { key: 'transaction_type', header: 'Type', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { key: 'amount', header: 'Amount', render: (value) => `$${Number(value).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { key: 'reference_number', header: 'Reference', render: (value) => String(value || '-') }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transactions</h1>
        <p className="page-subtitle">View your transaction history</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Account</label>
          <select 
            className="select" 
            value={filters.account_id || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, account_id: e.target.value || undefined }))}
          >
            <option value="">All Accounts</option>
            {accounts.map(account => (
              <option key={account.id} value={account.id}>
                {account.account_number} ({account.account_type})
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select 
            className="select" 
            value={filters.transaction_type || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, transaction_type: e.target.value as any || undefined }))}
          >
            <option value="">All Types</option>
            {TRANSACTION_TYPE_OPTIONS.map(type => (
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
            {TRANSACTION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input 
            type="date" 
            className="input" 
            value={filters.start_date || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, start_date: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input 
            type="date" 
            className="input" 
            value={filters.end_date || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, end_date: e.target.value || undefined }))}
          />
        </div>
        <button className="btn btn-secondary" onClick={refreshTransactions}>
          🔄 Refresh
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
        data={transactions}
        columns={columns}
        loading={loading}
        onRowClick={(transaction) => navigate(`/transactions/${transaction.id}`)}
        emptyMessage="No transactions found."
      />
    </div>
  );
}

export default TransactionsPage;