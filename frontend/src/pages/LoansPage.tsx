import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_loans } from '../api-client';
import type { LoanResponse, LoanListParams, LoanStatus } from '../types';
import { LOAN_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(amount: number): string { return '₹' + amount.toLocaleString('en-IN'); }
function formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('en-IN'); }
function getStatusPill(status: LoanStatus): string { const map: Record<LoanStatus, string> = { active: 'pill-green', closed: 'pill-gray', overdue: 'pill-red' }; return map[status]; }
export default function LoansPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<LoanResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanListParams>({ page: 1, page_size: 20 });
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try { const res = await list_loans(filters); setData(res.items); setTotal(res.total); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const columns: Column<LoanResponse>[] = [
    { key: 'loan_account_number', header: 'Account Number' },
    { key: 'principal_amount', header: 'Principal', render: v => formatCurrency(v as number) },
    { key: 'emi_amount', header: 'EMI Amount', render: v => formatCurrency(v as number) },
    { key: 'interest_rate', header: 'Interest Rate', render: v => `${v}%` },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as LoanStatus)}`}>{String(v)}</span> },
    { key: 'next_emi_date', header: 'Next EMI Date', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); navigate(`/loans/${row.id}`); }}>View</button>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">My Loans</h1></div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as LoanStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-text">{error}</div> : (
          <>
            <DataTable data={data} columns={columns} onRowClick={row => navigate(`/loans/${row.id}`)} emptyMessage="No loans found." />
            {total > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {data.length} of {total} loans</span>
                <div className="pagination-buttons">
                  <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-sm btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}