import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_expenses, export_expenses } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams, Status } from '../types';
export default function RejectPage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadExpenses = async (params: ExpenseListParams) => {
    setLoading(true);
    try {
      const res = await get_expenses({ ...params, page, page_size: 20 });
      setExpenses(res.items.filter(e => e.status === 'Approved' || e.status === 'Rejected'));
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  useEffect(() => { loadExpenses(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { 'Approved': 'pill-green', 'Rejected': 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_expenses({ status: filters.status, date_from: filters.date_from, date_to: filters.date_to });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      setToast({ type: 'success', message: 'Export started' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setExporting(false);
  };
  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'submitter_name', header: 'Submitter' },
    { key: 'expense_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'category_name', header: 'Category' },
    { key: 'amount', header: 'Amount', render: (v) => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'reviewer_name', header: 'Reviewer', render: (v) => v || '—' },
    { key: 'reviewed_at', header: 'Reviewed', render: (v) => v ? formatDate(String(v)) : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); navigate(`/expenses/${row.id}`); }}>👁️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Approval History</h1>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting...' : '📥 Export CSV'}
        </button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-item">
            <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as Status || undefined })}>
              <option value="">All Status</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div className="filter-item">
            <input type="date" className="form-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} placeholder="From" />
          </div>
          <div className="filter-item">
            <input type="date" className="form-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} placeholder="To" />
          </div>
        </div>
        <DataTable data={expenses} columns={columns} loading={loading} emptyMessage="No approval history" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {expenses.length} of {total} expenses</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}