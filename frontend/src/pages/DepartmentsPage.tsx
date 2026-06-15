import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_departments, create_department, update_department, delete_department, list_users } from '../api-client';
import type { Department, DepartmentCreate, DepartmentUpdate, User } from '../types';
import DataTable from '../components/DataTable';
export default function DepartmentsPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);
  const [form, setForm] = useState<DepartmentCreate>({ name: '', code: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{type:'success'|'error',msg:string}|null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [d, u] = await Promise.all([
        list_departments({ search: search || undefined, is_active: activeFilter, page, page_size: 20 }),
        list_users({ role: 'department_head', page_size: 100 })
      ]);
      setDepartments(d.items);
      setTotal(d.total);
      setUsers(u.items);
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setLoading(false);
  };
  useEffect(() => { loadData(); }, [search, activeFilter, page]);
  const openCreate = () => { setEditDept(null); setForm({ name: '', code: '', is_active: true }); setModalOpen(true); };
  const openEdit = (d: Department) => { setEditDept(d); setForm({ name: d.name, code: d.code, description: d.description, head_user_id: d.head_user_id, is_active: d.is_active }); setModalOpen(true); };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editDept) { await update_department(editDept.id, form as DepartmentUpdate); setToast({type:'success',msg:'Department updated'}); }
      else { await create_department(form); setToast({type:'success',msg:'Department created'}); }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setSaving(false);
  };
  const handleDelete = async (d: Department) => {
    if (!window.confirm(`Delete department ${d.name}?`)) return;
    try { await delete_department(d.id); setToast({type:'success',msg:'Department deleted'}); loadData(); }
    catch (e) { setToast({type:'error',msg:(e as Error).message}); }
  };
  const columns = [
    { key: 'name' as keyof Department, header: 'Name', render: (v: unknown) => <span className="table-cell-primary">{String(v)}</span> },
    { key: 'code' as keyof Department, header: 'Code' },
    { key: 'head_user_id' as keyof Department, header: 'Head', render: (v: unknown) => { const u = users.find(x => x.id === v); return u ? `${u.first_name} ${u.last_name}` : '-'; } },
    { key: 'student_count' as keyof Department, header: 'Students' },
    { key: 'course_count' as keyof Department, header: 'Courses' },
    { key: 'is_active' as keyof Department, header: 'Status', render: (v: unknown) => <span className={`pill pill-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id' as keyof Department, header: 'Actions', render: (_: unknown, r: Department) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Departments</h1><p className="page-subtitle">Manage academic departments</p></div>
        <button className="btn btn-primary" onClick={openCreate}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add Department</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search departments..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="filter-group" style={{alignSelf:'flex-end'}}><label className="checkbox-wrapper"><input type="checkbox" checked={activeFilter === true} onChange={e => setActiveFilter(e.target.checked ? true : undefined)} /> Active Only</label></div>
      </div>
      <div className="card">
        <DataTable data={departments} columns={columns} loading={loading} onRowClick={r => navigate(`/departments/${r.id}`)} emptyMessage="No departments found." />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {(page-1)*20+1}-{Math.min(page*20,total)} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>&lt;</button>
              <button className="pagination-btn active">{page}</button>
              <button className="pagination-btn" disabled={page*20>=total} onClick={() => setPage(p=>p+1)}>&gt;</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editDept ? 'Edit Department' : 'Add Department'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Code <span className="required">*</span></label><input className="form-input" value={form.code} onChange={e => setForm({...form, code: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value || null})} /></div>
              <div className="form-group"><label className="form-label">Department Head</label><select className="form-input" value={form.head_user_id || ''} onChange={e => setForm({...form, head_user_id: e.target.value || null})}><option value="">None</option>{users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div>
              <div className="form-group"><label className="checkbox-wrapper"><input type="checkbox" checked={form.is_active !== false} onChange={e => setForm({...form, is_active: e.target.checked})} /> Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}><span className="toast-message">{toast.msg}</span></div>}
    </div>
  );
}