import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loans } from '../api-client';
import type { LoanResponse, LoanListParams, LoanType, LoanStatus } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function LoansPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanListParams>({ status: searchParams.get('status') as LoanStatus || undefined });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_loans({ ...filters, page: p, page_size: 20 });
      setLoans(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined })), 300));
  };
  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'principal_amount', header: 'Principal', render: (v) => formatCurrency(Number(v)) },
    { key: 'emi_amount', header: 'EMI', render: (v) => formatCurrency(Number(v)) },
    { key: 'outstanding_balance', header: 'Outstanding', render: (v) => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'next_emi_date', header: 'Next EMI', render: (v) => formatDate(v as string | null) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Loan number..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan Type</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, loan_type: e.target.value as LoanType || undefined }))}>
            <option value="">All</option>
            {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as LoanStatus || undefined }))}>
            <option value="">All</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={loans} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => navigate(`/loans/${row.id}`)} title="View">👁️</button>
            </div>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {loans.length} of {total} loans</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" onClick={() => loadData(page - 1)} disabled={page <= 1}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}