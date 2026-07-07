import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_transactions, get_accounts } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TransactionResponse, TransactionListParams, AccountResponse } from '../types';
import { TRANSACTION_TYPE_OPTIONS, TRANSACTION_CATEGORY_OPTIONS, TRANSACTION_STATUS_OPTIONS } from '../types';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TransactionListParams>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: false,
    dateRange: false,
    amounts: false
  });
  const navigate = useNavigate();

  const loadData = async (params: TransactionListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_transactions(params);
      setTransactions(response.transactions);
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-IN');
  };

  const getStatusBadge = (status: string) => {
    const badgeClass = status === 'COMPLETED' ? 'badge-success' : 
                      status === 'PENDING' ? 'badge-warning' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  const getTransactionTypeBadge = (type: string) => {
    const badgeClass = type === 'CREDIT' ? 'badge-success' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{type}</span>;
  };

  const clearFilters = () => {
    setFilters({});
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Description', 'Category', 'Type', 'Amount', 'Status'];
    const rows = transactions.map(t => [
      new Date(t.created_at).toLocaleDateString('en-IN'),
      t.description,
      t.category,
      t.transaction_type,
      t.amount.toString(),
      t.status
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'balance_after',
      header: 'Balance After',
      render: (value) => value ? `₹${Number(value).toLocaleString('en-IN')}` : '-'
    }
  ];

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transactions</h1>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={exportToCSV}>
            Export CSV
          </button>
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filters-header" onClick={() => toggleSection('filters')}>
          <h3 className="filters-title">Filters</h3>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="collapsible-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="label">Account</label>
                <select
                  className="select"
                  value={filters.account_id || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    account_id: e.target.value || undefined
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
                <label className="label">Transaction Type</label>
                <select
                  className="select"
                  value={filters.transaction_type || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    transaction_type: e.target.value as any || undefined
                  }))}
                >
                  <option value="">All</option>
                  {TRANSACTION_TYPE_OPTIONS.map(type => (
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
                  {TRANSACTION_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Category</label>
                <select
                  multiple
                  className="select"
                  value={filters.category || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value);
                    setFilters(prev => ({
                      ...prev,
                      category: values.length > 0 ? values : undefined
                    }));
                  }}
                >
                  {TRANSACTION_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="filters-header" onClick={() => toggleSection('dateRange')}>
          <h3 className="filters-title">Date Range</h3>
          <span>{openSections.dateRange ? '−' : '+'}</span>
        </div>
        {openSections.dateRange && (
          <div className="collapsible-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="label">From Date</label>
                <input
                  type="date"
                  className="input"
                  value={filters.date_from || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    date_from: e.target.value || undefined
                  }))}
                />
              </div>
              <div className="form-group">
                <label className="label">To Date</label>
                <input
                  type="date"
                  className="input"
                  value={filters.date_to || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    date_to: e.target.value || undefined
                  }))}
                />
              </div>
            </div>
          </div>
        )}

        <div className="filters-header" onClick={() => toggleSection('amounts')}>
          <h3 className="filters-title">Amount Range</h3>
          <span>{openSections.amounts ? '−' : '+'}</span>
        </div>
        {openSections.amounts && (
          <div className="collapsible-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="label">Minimum Amount</label>
                <input
                  type="number"
                  className="input"
                  value={filters.amount_min || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    amount_min: e.target.value ? Number(e.target.value) : undefined
                  }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Maximum Amount</label>
                <input
                  type="number"
                  className="input"
                  value={filters.amount_max || ''}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    amount_max: e.target.value ? Number(e.target.value) : undefined
                  }))}
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end mt-4">
          <button className="btn btn-secondary" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={transactions}
          columns={columns}
          onRowClick={(transaction) => navigate(`/transactions/${transaction.id}`)}
          loading={loading}
          error={error}
          emptyMessage="No transactions found"
        />
      </div>
    </div>
  );
}