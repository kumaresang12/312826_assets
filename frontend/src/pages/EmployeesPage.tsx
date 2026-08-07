import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_employees, create_employee, update_employee, delete_employee } from '../api-client';
import type { Employee, EmployeeCreate, EmployeeUpdate, EmployeeListParams, EmployeeStatus } from '../types';
import { EMPLOYEE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: EmployeeStatus): string {
  const map: Record<EmployeeStatus, string> = { active: 'pill-green', on_leave: 'pill-yellow', terminated: 'pill-red' };
  return map[status] || 'pill-gray';
}
export default function EmployeesPage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeCreate>({ employee_number: '', first_name: '', last_name: '', email: '', department: '', job_title: '', hire_date: '', status: 'active' });
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p: EmployeeListParams) => {
    setLoading(true);
    try {
      const res = await list_employees(p);
      setEmployees(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ employee_number: '', first_name: '', last_name: '', email: '', department: '', job_title: '', hire_date: '', status: 'active' });
    setShowModal(true);
  };
  const handleEdit = (emp: Employee) => {
    setEditItem(emp);
    setForm({ employee_number: emp.employee_number, first_name: emp.first_name, last_name: emp.last_name, email: emp.email, department: emp.department, job_title: emp.job_title, hire_date: emp.hire_date, manager_id: emp.manager_id, status: emp.status });
    setShowModal(true);
  };
  const handleDelete = async (emp: Employee) => {
    if (!window.confirm(`Delete employee ${emp.first_name} ${emp.last_name}?`)) return;
    try { await delete_employee(emp.id); showToast('Employee deleted'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const upd: EmployeeUpdate = { first_name: form.first_name, last_name: form.last_name, email: form.email, department: form.department, job_title: form.job_title, manager_id: form.manager_id, status: form.status };
        await update_employee(editItem.id, upd);
        showToast('Employee updated');
      } else {
        await create_employee(form);
        showToast('Employee created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<Employee>[] = [
    { key: 'employee_number', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'job_title', header: 'Job Title' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as EmployeeStatus)}`}>{v}</span> },
    { key: 'hire_date', header: 'Hire Date', render: (v) => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Employee</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or email..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input className="filter-input" placeholder="Department..." onChange={e => setFilters(f => ({ ...f, department: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as EmployeeStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {EMPLOYEE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<Employee>
          data={employees}
          columns={columns}
          loading={loading}
          emptyMessage="No employees found"
          onRowClick={emp => navigate(`/employees/${emp.id}`)}
          actions={emp => (
            <>
              <button className="btn btn-icon" onClick={() => navigate(`/employees/${emp.id}`)}>👁️</button>
              <button className="btn btn-icon" onClick={() => handleEdit(emp)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(emp)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Employee' : 'Add Employee'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Employee Number <span className="required">*</span></label>
                <input className="form-input" value={form.employee_number} onChange={e => setForm({ ...form, employee_number: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department <span className="required">*</span></label>
                <input className="form-input" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title <span className="required">*</span></label>
                <input className="form-input" value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Hire Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={form.hire_date} onChange={e => setForm({ ...form, hire_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as EmployeeStatus })}>
                  {EMPLOYEE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}