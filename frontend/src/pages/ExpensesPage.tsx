import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_expenses, get_categories, delete_expense } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams, CategoryResponse, Status } from '../types';
import { STATUS_OPTIONS } from '../types';
export default function ExpensesPage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadExpenses = async (params: ExpenseListParams) => {
    setLoading(true);
    try {
      const res = await get_expenses({ ...params, page, page_size: 20 });
      setExpenses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  const loadCategories = async () => {
    try {
      const res = await get_categories({ is_active: true, page_size: 100 });
      setCategories(res.items);
    } catch { /* ignore */ }
  };
  useEffect(() => { loadExpenses(filters); }, [filters, page]);
  useEffect(() => { loadCategories(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { 'Draft': 'pill-gray', 'Pending Approval': 'pill-yellow', 'Approved': 'pill-green', 'Rejected': 'pill-red', 'Paid': 'pill-blue' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const handleDelete = async (expense: ExpenseResponse) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    try {
      await delete_expense(expense.id);
      setToast({ type: 'success', message: 'Expense deleted' });
      loadExpenses(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
  };
  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'expense_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'category_name', header: 'Category' },
    { key: 'amount', header: 'Amount', render: (v) => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'description', header: 'Description', render: (v) => String(v).length > 30 ? String(v).substring(0, 30) + '...' : String(v) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'submitted_at', header: 'Submitted', render: (v) => v ? formatDate(String(v)) : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); navigate(`/expenses/${row.id}`); }}>👁️</button>
        {row.status === 'Draft' && (
          <>
            <button className="icon-btn" onClick={(e) => { e.stopPropagation(); navigate(`/expenses/${row.id}`); }}>✏️</button>
            <button className="icon-btn icon-btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
          </>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">My Expenses</h1>
        <button className="btn btn-primary" onClick={() => navigate('/expenses/new')}>+ New Expense</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-item">
            <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as Status || undefined })}>
              <option value="">All Status</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-item">
            <select className="form-select" value={filters.category_id || ''} onChange={e => setFilters({ ...filters, category_id: e.target.value || undefined })}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="filter-item">
            <input type="date" className="form-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} placeholder="From" />
          </div>
          <div className="filter-item">
            <input type="date" className="form-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} placeholder="To" />
          </div>
        </div>
        <DataTable data={expenses} columns={columns} loading={loading} emptyMessage="No expenses found" />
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