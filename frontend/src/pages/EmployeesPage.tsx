import { useState, useEffect } from 'react';
import { get_employees, get_departments, create_employee, update_employee, delete_employee } from '../api-client';
import type { Employee, Department, EmployeeListParams, EmployeeCreateRequest, EmployeeUpdateRequest, EmployeeRole, EmployeeStatus } from '../types';
import { EMPLOYEE_ROLE_OPTIONS, EMPLOYEE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeCreateRequest>({ email: '', password: '', first_name: '', last_name: '', department_id: '', role: 'employee' });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
    loadDepartments();
  }, [filters]);
  const loadData = async () => {
    try {
      const res = await get_employees(filters);
      setEmployees(res.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDepartments = async () => {
    try {
      const res = await get_departments({ page_size: 100 });
      setDepartments(res.items);
    } catch {
      // ignore
    }
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300));
  };
  const handleCreate = () => {
    setEditingEmployee(null);
    setForm({ email: '', password: '', first_name: '', last_name: '', department_id: departments[0]?.id || '', role: 'employee' });
    setShowModal(true);
  };
  const handleEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({ email: emp.email, password: '', first_name: emp.first_name, last_name: emp.last_name, department_id: emp.department_id, role: emp.role, hire_date: emp.hire_date });
    setShowModal(true);
  };
  const handleDelete = async (emp: Employee) => {
    if (!window.confirm(`Delete ${emp.first_name} ${emp.last_name}?`)) return;
    try {
      await delete_employee(emp.id);
      setToast('Employee deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingEmployee) {
        const updateData: EmployeeUpdateRequest = {
          first_name: form.first_name,
          last_name: form.last_name,
          department_id: form.department_id,
          role: form.role,
          hire_date: form.hire_date
        };
        await update_employee(editingEmployee.id, updateData);
        setToast('Employee updated');
      } else {
        await create_employee(form);
        setToast('Employee created');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<Employee>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'department_name', header: 'Department' },
    { key: 'role', header: 'Role', render: (v) => {
      const colors: Record<string, string> = { employee: 'gray', manager: 'blue', hr_admin: 'purple', system_admin: 'red' };
      return <span className={`pill pill-${colors[String(v)] || 'gray'}`}>{String(v)}</span>;
    }},
    { key: 'status', header: 'Status', render: (v) => (
      <span className={`pill ${v === 'active' ? 'pill-green' : 'pill-gray'}`}>{String(v)}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); handleEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>Delete</button>
      </div>
    )}
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Employee</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input type="text" placeholder="Search employees..." onChange={(e) => handleSearchChange(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Department</label>
            <select value={filters.department_id || ''} onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Role</label>
            <select value={filters.role || ''} onChange={(e) => setFilters({ ...filters, role: (e.target.value as EmployeeRole) || undefined })}>
              <option value="">All Roles</option>
              {EMPLOYEE_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as EmployeeStatus) || undefined })}>
              <option value="">All Status</option>
              {EMPLOYEE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <DataTable data={employees} columns={columns} keyField="id" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingEmployee ? 'Edit Employee' : 'Add Employee'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required disabled={!!editingEmployee} />
                </div>
                {!editingEmployee && (
                  <div className="form-group">
                    <label className="form-label required">Password</label>
                    <input type="password" className="form-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Department</label>
                  <select className="form-input" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} required>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select className="form-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as EmployeeRole })} required>
                    {EMPLOYEE_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input type="date" className="form-input" value={form.hire_date || ''} onChange={(e) => setForm({ ...form, hire_date: e.target.value || undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}