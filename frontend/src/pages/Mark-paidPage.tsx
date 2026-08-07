import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_expenses, mark_expense_paid } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams } from '../types';
export default function MarkPaidPage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters] = useState<ExpenseListParams>({ status: 'Approved' });
  const [processing, setProcessing] = useState<string | null>(null);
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
  useEffect(() => { loadExpenses(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const handleMarkPaid = async (expense: ExpenseResponse) => {
    setProcessing(expense.id);
    try {
      await mark_expense_paid(expense.id);
      setToast({ type: 'success', message: 'Expense marked as paid' });
      loadExpenses(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setProcessing(null);
  };
  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'submitter_name', header: 'Submitter' },
    { key: 'expense_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'category_name', header: 'Category' },
    { key: 'amount', header: 'Amount', render: (v) => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'reviewed_at', header: 'Approved At', render: (v) => v ? formatDate(String(v)) : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); navigate(`/expenses/${row.id}`); }}>👁️</button>
        <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); handleMarkPaid(row); }} disabled={processing === row.id}>
          {processing === row.id ? 'Processing...' : '💰 Mark Paid'}
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Mark as Paid</h1>
      </div>
      <div className="card">
        <DataTable data={expenses} columns={columns} loading={loading} emptyMessage="No approved expenses pending payment" />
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