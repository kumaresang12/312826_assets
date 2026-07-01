import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_transactions, get_accounts } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TransactionResponse, TransactionListParams, AccountResponse } from '../types';
import { TRANSACTION_TYPE_OPTIONS, TRANSACTION_STATUS_OPTIONS } from '../types';
export default function TransactionsPage() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TransactionListParams>({
    account_id: undefined,
    transaction_type: undefined,
    status: undefined,
    date_from: undefined,
    date_to: undefined,
    min_amount: undefined,
    max_amount: undefined,
    page: 1,
    page_size: 10,
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadTransactions = async (params: TransactionListParams) => {
    setLoading(true);
    try {
      const res = await get_transactions(params);
      setTransactions(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const res = await get_accounts({ page_size: 100 });
        setAccounts(res.items);
      } catch (e) {
        console.error('Failed to load accounts', e);
      }
    };
    loadAccounts();
  }, []);
  useEffect(() => {
    loadTransactions(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const clearFilters = () => {
    setFilters({
      account_id: undefined,
      transaction_type: undefined,
      status: undefined,
      date_from: undefined,
      date_to: undefined,
      min_amount: undefined,
      max_amount: undefined,
      page: 1,
      page_size: 10,
    });
  };
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'credit': return 'pill-green';
      case 'debit': return 'pill-red';
      case 'transfer': return 'pill-blue';
      default: return 'pill-gray';
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'pending': return 'pill-yellow';
      case 'failed': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<TransactionResponse>[] = [
    { key: 'reference_number', header: 'Reference Number' },
    { key: 'transaction_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'transaction_type', header: 'Type', render: (v) => <span className={`pill ${getTypePillClass(String(v))}`}>{String(v)}</span> },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'description', header: 'Description' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v)}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="action-btn view" title="View" onClick={() => navigate(`/transactions/${row.id}`)}>👁</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Transactions ({total})</h3>
          <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear Filters</button>
        </div>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Account</label>
            <select
              className="filter-select"
              value={filters.account_id || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, account_id: e.target.value || undefined, page: 1 }))}
            >
              <option value="">All Accounts</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_number}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select
              className="filter-select"
              value={filters.transaction_type || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, transaction_type: e.target.value as TransactionListParams['transaction_type'] || undefined, page: 1 }))}
            >
              <option value="">All Types</option>
              {TRANSACTION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as TransactionListParams['status'] || undefined, page: 1 }))}
            >
              <option value="">All Statuses</option>
              {TRANSACTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input
              type="date"
              className="filter-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, date_from: e.target.value || undefined, page: 1 }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input
              type="date"
              className="filter-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, date_to: e.target.value || undefined, page: 1 }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Min Amount</label>
            <input
              type="number"
              className="filter-input"
              placeholder="0"
              value={filters.min_amount ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, min_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Max Amount</label>
            <input
              type="number"
              className="filter-input"
              placeholder="0"
              value={filters.max_amount ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, max_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
            />
          </div>
        </div>
        <DataTable<TransactionResponse>
          data={transactions}
          columns={columns}
          loading={loading}
          emptyMessage="No transactions found"
          onRowClick={(row) => navigate(`/transactions/${row.id}`)}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}
              >
                Previous
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}