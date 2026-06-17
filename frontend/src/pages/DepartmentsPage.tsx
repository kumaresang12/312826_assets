import { useState, useEffect } from 'react';
import { get_departments, get_employees, create_department, update_department, delete_department } from '../api-client';
import type { Department, Employee, DepartmentListParams, DepartmentCreateRequest, DepartmentUpdateRequest } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DepartmentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [form, setForm] = useState<DepartmentCreateRequest>({ name: '', code: '', manager_id: null });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
    loadManagers();
  }, [filters]);
  const loadData = async () => {
    try {
      const res = await get_departments(filters);
      setDepartments(res.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadManagers = async () => {
    try {
      const res = await get_employees({ role: 'manager', page_size: 100 });
      setManagers(res.items);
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
    setEditingDept(null);
    setForm({ name: '', code: '', manager_id: null });
    setShowModal(true);
  };
  const handleEdit = (dept: Department) => {
    setEditingDept(dept);
    setForm({ name: dept.name, code: dept.code, manager_id: dept.manager_id });
    setShowModal(true);
  };
  const handleDelete = async (dept: Department) => {
    if (!window.confirm(`Delete ${dept.name}?`)) return;
    try {
      await delete_department(dept.id);
      setToast('Department deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingDept) {
        const updateData: DepartmentUpdateRequest = { name: form.name, code: form.code, manager_id: form.manager_id };
        await update_department(editingDept.id, updateData);
        setToast('Department updated');
      } else {
        await create_department(form);
        setToast('Department created');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<Department>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'manager_name', header: 'Manager', render: (v) => v ? String(v) : '-' },
    { key: 'employee_count', header: 'Employees' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>Delete</button>
      </div>
    )}
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Departments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Department</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input type="text" placeholder="Search departments..." onChange={(e) => handleSearchChange(e.target.value)} />
          </div>
        </div>
        <DataTable data={departments} columns={columns} keyField="id" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingDept ? 'Edit Department' : 'Add Department'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Code</label>
                  <input type="text" className="form-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required maxLength={10} />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager</label>
                  <select className="form-input" value={form.manager_id || ''} onChange={(e) => setForm({ ...form, manager_id: e.target.value || null })}>
                    <option value="">No Manager</option>
                    {managers.map(m => <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>)}
                  </select>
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