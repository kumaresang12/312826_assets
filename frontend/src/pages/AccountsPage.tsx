import { useState, useEffect } from 'react';
import { get_accounts } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AccountResponse, AccountListParams } from '../types';
import { ACCOUNT_TYPE_OPTIONS, ACCOUNT_STATUS_OPTIONS } from '../types';
export default function AccountsPage() {
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AccountListParams>({
    account_type: undefined,
    status: undefined,
    page: 1,
    page_size: 10,
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadAccounts = async (params: AccountListParams) => {
    setLoading(true);
    try {
      const res = await get_accounts(params);
      setAccounts(res.items);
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
    loadAccounts(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const formatCurrency = (val: number, currency: string) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR' }).format(val);
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'savings': return 'pill-green';
      case 'current': return 'pill-blue';
      case 'fixed_deposit': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-green';
      case 'dormant': return 'pill-yellow';
      case 'closed': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<AccountResponse>[] = [
    { key: 'account_number', header: 'Account Number' },
    { key: 'account_type', header: 'Type', render: (v) => <span className={`pill ${getTypePillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'balance', header: 'Balance', render: (v, row) => formatCurrency(Number(v), row.currency) },
    { key: 'currency', header: 'Currency' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created At', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Accounts ({total})</h3>
        </div>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Account Type</label>
            <select
              className="filter-select"
              value={filters.account_type || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, account_type: e.target.value as AccountListParams['account_type'] || undefined, page: 1 }))}
            >
              <option value="">All Types</option>
              {ACCOUNT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as AccountListParams['status'] || undefined, page: 1 }))}
            >
              <option value="">All Statuses</option>
              {ACCOUNT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <DataTable<AccountResponse> data={accounts} columns={columns} loading={loading} emptyMessage="No accounts found" />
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