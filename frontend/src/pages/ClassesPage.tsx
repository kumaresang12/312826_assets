import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_classes, create_class, update_class, delete_class } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ClassResponse, ClassCreate, ClassUpdate, ClassListParams } from '../types';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ClassListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreate>({ class_name: '', course_code: '', teacher_name: '', academic_period: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadClasses = async (params: ClassListParams) => {
    setLoading(true);
    try {
      const res = await get_classes(params);
      setClasses(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadClasses(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setSearchDebounce(t);
  };
  const openCreate = () => { setEditing(null); setForm({ class_name: '', course_code: '', teacher_name: '', academic_period: '' }); setShowModal(true); };
  const openEdit = (c: ClassResponse) => { setEditing(c); setForm({ class_name: c.class_name, course_code: c.course_code, teacher_name: c.teacher_name, schedule: c.schedule || '', academic_period: c.academic_period, room_number: c.room_number || '' }); setShowModal(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editing) {
        const updated = await update_class(editing.id, form as ClassUpdate);
        setClasses(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Class updated successfully');
      } else {
        await create_class(form);
        loadClasses(filters);
        setToast('Class created successfully');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return;
    try {
      await delete_class(id);
      setClasses(prev => prev.filter(c => c.id !== id));
      setToast('Class deleted successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<ClassResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'class_name', header: 'Class Name' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'schedule', header: 'Schedule', render: v => v || '—' },
    { key: 'room_number', header: 'Room', render: v => v || '—' },
    { key: 'enrollment_count', header: 'Students' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn view" onClick={() => navigate(`/classes/${row.id}`)}>👁</button>
        <button className="icon-btn edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn delete" onClick={() => handleDelete(row.id)}>🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Class</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name or code..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Academic Period</label>
          <input type="text" className="filter-input" placeholder="e.g. Fall 2024" onChange={e => setFilters(f => ({ ...f, academic_period: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="table-container">
        <DataTable<ClassResponse> data={classes} columns={columns} loading={loading} emptyMessage="No classes found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next →</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Class' : 'Add Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Class Name</label>
                <input type="text" className="form-input" value={form.class_name} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Course Code</label>
                <input type="text" className="form-input" value={form.course_code} onChange={e => setForm(f => ({ ...f, course_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Teacher Name</label>
                <input type="text" className="form-input" value={form.teacher_name} onChange={e => setForm(f => ({ ...f, teacher_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Academic Period</label>
                <input type="text" className="form-input" value={form.academic_period} onChange={e => setForm(f => ({ ...f, academic_period: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Schedule</label>
                <input type="text" className="form-input" value={form.schedule || ''} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Room Number</label>
                <input type="text" className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}