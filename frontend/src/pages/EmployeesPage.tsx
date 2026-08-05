import React, { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_employees, create_employee, update_employee, delete_employee } from '../api-client';
import type { EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams, ApprovalType } from '../types';
import { APPROVAL_TYPE_OPTIONS } from '../types';
export default function EmployeesPage() {
  const [data, setData] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<EmployeeResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<EmployeeCreate>({
    employee_code: '', first_name: '', last_name: '', email: '', phone: '', department: '', job_title: '', manager_id: null, cost_center: '', is_approver: false, approver_type: null
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = useCallback(async (params: EmployeeListParams) => {
    setLoading(true);
    try {
      const res = await list_employees(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: v, page: 1 })), 300);
    setDebounce(t);
  };
  const handleDeptFilter = (v: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, department: v, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ employee_code: '', first_name: '', last_name: '', email: '', phone: '', department: '', job_title: '', manager_id: null, cost_center: '', is_approver: false, approver_type: null });
    setShowModal(true);
  };
  const openEdit = (item: EmployeeResponse) => {
    setEditItem(item);
    setForm({ employee_code: item.employee_code, first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone || '', department: item.department, job_title: item.job_title || '', manager_id: item.manager_id, cost_center: item.cost_center || '', is_approver: item.is_approver, approver_type: item.approver_type });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: EmployeeUpdate = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone || null,
          department: form.department,
          job_title: form.job_title || null,
          manager_id: form.manager_id,
          cost_center: form.cost_center || null,
          is_approver: form.is_approver,
          approver_type: form.is_approver ? form.approver_type : null
        };
        const updated = await update_employee(editItem.id, updateData);
        setData(d => d.map(x => x.id === updated.id ? updated : x));
        setToast('Employee updated');
      } else {
        const created = await create_employee(form);
        setData(d => [created, ...d]);
        setToast('Employee created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (item: EmployeeResponse) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;
    try {
      await delete_employee(item.id);
      setData(d => d.filter(x => x.id !== item.id));
      setToast('Employee deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_code', header: 'Code' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'job_title', header: 'Title', render: v => String(v || '—') },
    { key: 'is_approver', header: 'Approver', render: v => v ? <span className="status-pill status-approved">Yes</span> : '—' },
    { key: 'violation_count', header: 'Violations', render: v => Number(v) > 0 ? <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{String(v)}</span> : '0' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Employee</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" className="filter-input" placeholder="Name or ID..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Department</label>
            <input type="text" className="filter-input" placeholder="Filter by department..." onChange={e => handleDeptFilter(e.target.value)} />
          </div>
        </div>
        <DataTable<EmployeeResponse>
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No employees found."
          actions={(row) => (
            <div className="actions">
              <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="action-btn" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
            </div>
          )}
        />
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Employee' : 'Add Employee'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Employee Code <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.employee_code} disabled={!!editItem} onChange={e => setForm(f => ({ ...f, employee_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input type="text" className="form-input" value={form.job_title || ''} onChange={e => setForm(f => ({ ...f, job_title: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Center</label>
                  <input type="text" className="form-input" value={form.cost_center || ''} onChange={e => setForm(f => ({ ...f, cost_center: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager</label>
                  <select className="form-select" value={form.manager_id || ''} onChange={e => setForm(f => ({ ...f, manager_id: e.target.value || null }))}>
                    <option value="">None</option>
                    {data.filter(emp => emp.id !== editItem?.id).map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.is_approver} onChange={e => setForm(f => ({ ...f, is_approver: e.target.checked, approver_type: e.target.checked ? f.approver_type : null }))} />
                    Is Approver
                  </label>
                </div>
                {form.is_approver && (
                  <div className="form-group">
                    <label className="form-label">Approver Type</label>
                    <select className="form-select" value={form.approver_type || ''} onChange={e => setForm(f => ({ ...f, approver_type: e.target.value as ApprovalType || null }))}>
                      <option value="">Select type...</option>
                      {APPROVAL_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}