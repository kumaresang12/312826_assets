import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import type { Class, ClassCreate, ClassUpdate, ClassListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editClass, setEditClass] = useState<Class | null>(null);
  const [form, setForm] = useState<ClassCreate>({ name: '', code: '', grade_level: '', academic_year: '', capacity: 30, is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const res = await list_classes({ ...f, page: p, page_size: 20 });
      setClasses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(1, filters); }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: v || undefined })); setPage(1); }, 300));
  };
  const handleFilter = (key: keyof ClassListParams, v: string) => {
    setFilters(f => ({ ...f, [key]: v || undefined }));
    setPage(1);
  };
  const openCreate = () => { setForm({ name: '', code: '', grade_level: '', academic_year: new Date().getFullYear().toString(), capacity: 30, is_active: true }); setModal('create'); };
  const openEdit = (c: Class) => { setEditClass(c); setForm({ name: c.name, code: c.code, grade_level: c.grade_level, academic_year: c.academic_year, teacher_name: c.teacher_name, room: c.room, capacity: c.capacity, is_active: c.is_active }); setModal('edit'); };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (modal === 'create') { await create_class(form); showToast('Class created', 'success'); }
      else if (editClass) { await update_class(editClass.id, form as ClassUpdate); showToast('Class updated', 'success'); }
      setModal(null);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (c: Class) => {
    if (!window.confirm(`Delete ${c.name}?`)) return;
    try { await delete_class(c.id); showToast('Class deleted', 'success'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleToggleActive = async (c: Class) => {
    try { await update_class(c.id, { is_active: !c.is_active }); showToast(`Class ${!c.is_active ? 'activated' : 'deactivated'}`, 'success'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<Class>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'academic_year', header: 'Year' },
    { key: 'teacher_name', header: 'Teacher', render: (v) => v || '-' },
    { key: 'enrolled_count', header: 'Capacity', render: (_, row) => `${row.enrolled_count}/${row.capacity}` },
    { key: 'is_active', header: 'Status', render: (v, row) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`} style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}`); }} title="View">👁️</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )},
  ];
  const gradeOptions = [...new Set(classes.map(c => c.grade_level))];
  const yearOptions = [...new Set(classes.map(c => c.academic_year))];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Classes</h1><p className="page-subtitle">{total} classes total</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Class</button>
      </div>
      <div className="filter-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Name or code..." onChange={(e) => handleSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Academic Year</label><select className="input" value={filters.academic_year || ''} onChange={(e) => handleFilter('academic_year', e.target.value)}><option value="">All</option>{yearOptions.map(y => <option key={y} value={y}>{y}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Grade</label><select className="input" value={filters.grade_level || ''} onChange={(e) => handleFilter('grade_level', e.target.value)}><option value="">All</option>{gradeOptions.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner" /></div> : classes.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">🏫</div><div className="empty-state-text">No classes found</div><button className="btn btn-primary" onClick={openCreate}>Add Class</button></div>
        ) : (
          <>
            <DataTable data={classes} columns={columns} keyField="id" onRowClick={(row) => navigate(`/classes/${row.id}`)} />
            <div className="pagination">
              <div className="pagination-info">Showing {classes.length} of {total}</div>
              <div className="pagination-controls">
                <button className="pagination-btn" disabled={page <= 1} onClick={() => { setPage(p => p - 1); loadData(page - 1); }}>Prev</button>
                {[...Array(Math.min(5, totalPages))].map((_, i) => {
                  const p = i + 1;
                  return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => { setPage(p); loadData(p); }}>{p}</button>;
                })}
                <button className="pagination-btn" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); loadData(page + 1); }}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{modal === 'create' ? 'Add Class' : 'Edit Class'}</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Code</label><input className="form-input" value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} disabled={modal === 'edit'} /></div>
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Grade Level</label><input className="form-input" value={form.grade_level} onChange={(e) => setForm(f => ({ ...f, grade_level: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Academic Year</label><input className="form-input" value={form.academic_year} onChange={(e) => setForm(f => ({ ...f, academic_year: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Teacher Name</label><input className="form-input" value={form.teacher_name || ''} onChange={(e) => setForm(f => ({ ...f, teacher_name: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Room</label><input className="form-input" value={form.room || ''} onChange={(e) => setForm(f => ({ ...f, room: e.target.value || null }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Capacity</label><input type="number" min="1" className="form-input" value={form.capacity} onChange={(e) => setForm(f => ({ ...f, capacity: parseInt(e.target.value) || 1 }))} /></div>
                <div className="form-group"><div className="checkbox-group" style={{ marginTop: 24 }}><input type="checkbox" id="is_active" checked={form.is_active} onChange={(e) => setForm(f => ({ ...f, is_active: e.target.checked }))} /><label htmlFor="is_active">Active</label></div></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}