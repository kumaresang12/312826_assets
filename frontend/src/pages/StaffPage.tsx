import { useState, useEffect } from 'react';
import { get_staff, get_departments, create_staff, update_staff, delete_staff } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { STAFF_ROLE_OPTIONS } from '../types';
import type { StaffResponse, StaffListParams, StaffCreate, StaffUpdate, DepartmentResponse, StaffRole } from '../types';
export default function StaffPage() {
  const [staffList, setStaffList] = useState<StaffResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StaffListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffResponse | null>(null);
  const [form, setForm] = useState<StaffCreate>({ first_name: '', last_name: '', email: '', role: 'nurse', department_id: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadDepts = async () => { try { const res = await get_departments({ page_size: 100 }); setDepartments(res.items); } catch (e) { setError((e as Error).message); } };
    loadDepts();
  }, []);
  useEffect(() => { loadStaff(); }, [filters, page]);
  const loadStaff = async () => {
    setLoading(true);
    try { const res = await get_staff({ ...filters, page, page_size: 20 }); setStaffList(res.items); setTotal(res.total); setTotalPages(res.total_pages); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleCreate = () => { setEditingStaff(null); setForm({ first_name: '', last_name: '', email: '', role: 'nurse', department_id: departments[0]?.id || '' }); setShowModal(true); };
  const handleEdit = (staff: StaffResponse) => {
    setEditingStaff(staff);
    setForm({ first_name: staff.first_name, last_name: staff.last_name, email: staff.email, phone: staff.phone, role: staff.role, department_id: staff.department_id, specialty: staff.specialty, license_number: staff.license_number });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this staff member?')) return;
    try { await delete_staff(id); setToast('Staff deleted'); loadStaff(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingStaff) { await update_staff(editingStaff.id, form as StaffUpdate); setToast('Staff updated'); }
      else { await create_staff(form); setToast('Staff created'); }
      setShowModal(false); loadStaff();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const rolePillClass = (role: StaffRole) => role === 'doctor' ? 'pill pill-blue' : role === 'nurse' ? 'pill pill-green' : role === 'admin' ? 'pill pill-purple' : 'pill pill-gray';
  const columns: Column<StaffResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'role', header: 'Role', render: (_, row) => <span className={rolePillClass(row.role)}>{row.role}</span> },
    { key: 'department_name', header: 'Department' },
    { key: 'email', header: 'Email' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Staff</h1><button className="btn btn-primary" onClick={handleCreate}>+ Add Staff</button></div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => { setFilters(f => ({ ...f, role: e.target.value as StaffRole || undefined })); setPage(1); }}>
          <option value="">All Roles</option>{STAFF_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.department_id || ''} onChange={e => { setFilters(f => ({ ...f, department_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Departments</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => { setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
          <option value="">All Status</option><option value="true">Active</option><option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={staffList} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {staffList.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingStaff ? 'Edit Staff' : 'Add Staff'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as StaffRole }))}>{STAFF_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Department</label><select className="form-select" value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}><option value="">Select...</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Specialty</label><input className="form-input" value={form.specialty || ''} onChange={e => setForm(f => ({ ...f, specialty: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">License Number</label><input className="form-input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}