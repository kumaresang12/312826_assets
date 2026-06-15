import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_loans } from '../api-client';
import type { LoanResponse, LoanListParams, LoanStatus } from '../types';
import { LOAN_STATUS_OPTIONS } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const getStatusPill = (status: LoanStatus) => {
  const colors: Record<LoanStatus, string> = { active: 'pill-green', closed: 'pill-gray', defaulted: 'pill-red', written_off: 'pill-gray' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
export default function LoansPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LoanListParams>({ overdue: searchParams.get('overdue') === 'true' || undefined });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_loans({ ...filters, page, page_size: 20 });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'principal_amount', header: 'Principal', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'emi_amount', header: 'EMI', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'outstanding_principal', header: 'Outstanding', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'emis_remaining', header: 'EMIs Left' },
    { key: 'next_emi_date', header: 'Next EMI', render: v => formatDate(v as string | null) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="flex items-center gap-2">
        {getStatusPill(v as LoanStatus)}
        {row.is_overdue && <span className="badge badge-red">Overdue</span>}
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Loans</h1><p className="page-subtitle">{total.toLocaleString()} loans</p></div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as LoanStatus || undefined })}>
            <option value="">All</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Name</label>
          <input className="input" placeholder="Search..." value={filters.customer_name || ''} onChange={e => setFilters({ ...filters, customer_name: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan Number</label>
          <input className="input" placeholder="Search..." value={filters.loan_number || ''} onChange={e => setFilters({ ...filters, loan_number: e.target.value || undefined })} />
        </div>
        <div className="checkbox-group">
          <input type="checkbox" className="checkbox" checked={filters.overdue === true} onChange={e => setFilters({ ...filters, overdue: e.target.checked || undefined })} />
          <label className="filter-label">Overdue Only</label>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={() => { setFilters({}); setPage(1); }}>Reset</button>
        </div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={row => navigate(`/loans/${row.id}`)} emptyMessage="No loans found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}