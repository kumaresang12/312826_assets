import { useState, useEffect } from 'react';
import { list_leave_balances, list_employees, update_leave_balance } from '../api-client';
import type { LeaveBalanceResponse, LeaveBalanceListParams, LeaveBalanceUpdate, EmployeeResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function LeaveBalancesPage() {
  const [items, setItems] = useState<LeaveBalanceResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LeaveBalanceListParams>({ year: new Date().getFullYear() });
  const [editItem, setEditItem] = useState<LeaveBalanceResponse | null>(null);
  const [editForm, setEditForm] = useState<LeaveBalanceUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const loadData = async (p: LeaveBalanceListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_leave_balances({ ...p, page: pg, page_size: 20 });
      setItems(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const res = await list_employees({ page_size: 100 });
      setEmployees(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadEmployees(); }, []);
  useEffect(() => { loadData(filters, 1); }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_leave_balance(editItem.employee_id, editForm);
      showToast('Leave balance updated', 'success');
      setEditItem(null);
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (item: LeaveBalanceResponse) => {
    setEditItem(item);
    setEditForm({ year: item.year, annual_total: item.annual_total, sick_total: item.sick_total, personal_total: item.personal_total });
  };

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  const columns: Column<LeaveBalanceResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'year', header: 'Year' },
    { key: 'annual_remaining', header: 'Annual', render: (v, row) => `${row.annual_used}/${row.annual_total} (${v} left)` },
    { key: 'sick_remaining', header: 'Sick', render: (v, row) => `${row.sick_used}/${row.sick_total} (${v} left)` },
    { key: 'personal_remaining', header: 'Personal', render: (v, row) => `${row.personal_used}/${row.personal_total} (${v} left)` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Balances</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Employee</label>
          <select className="filter-select" value={filters.employee_id || ''} onChange={e => setFilters(f => ({ ...f, employee_id: e.target.value || undefined }))}>
            <option value="">All</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Year</label>
          <select className="filter-select" value={filters.year || ''} onChange={e => setFilters(f => ({ ...f, year: e.target.value ? Number(e.target.value) : undefined }))}>
            <option value="">All</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => setFilters({ year: new Date().getFullYear() })}>Reset</button>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => loadData(filters, page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(Math.max(0, page - 3), Math.min(totalPages, page + 2)).map(p => (
              <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => loadData(filters, p)}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => loadData(filters, page + 1)}>Next</button>
          </div>
        )}
      </div>
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Leave Balance</span><button className="modal-close" onClick={() => setEditItem(null)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Editing balance for: <strong>{editItem.employee_name}</strong></p>
              <div className="form-group"><label className="form-label">Year</label><input className="form-input" type="number" value={editForm.year || ''} onChange={e => setEditForm(f => ({ ...f, year: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Annual Total</label><input className="form-input" type="number" step="0.5" min="0" value={editForm.annual_total ?? ''} onChange={e => setEditForm(f => ({ ...f, annual_total: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Sick Total</label><input className="form-input" type="number" step="0.5" min="0" value={editForm.sick_total ?? ''} onChange={e => setEditForm(f => ({ ...f, sick_total: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Personal Total</label><input className="form-input" type="number" step="0.5" min="0" value={editForm.personal_total ?? ''} onChange={e => setEditForm(f => ({ ...f, personal_total: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleEdit}>{submitting ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}