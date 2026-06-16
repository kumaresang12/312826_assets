import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import type { Class, ClassCreate, ClassUpdate, ClassListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({ academic_year: '', grade_level: '', page: 1, page_size: 20 });
  const [isActiveFilter, setIsActiveFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [form, setForm] = useState<ClassCreate>({
    name: '', grade_level: '', academic_year: '', teacher_name: '', room_number: '', capacity: null, is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const fetchClasses = async (p: ClassListParams, active: string) => {
    setLoading(true);
    try {
      const params = { ...p };
      if (active === 'true') params.is_active = true;
      else if (active === 'false') params.is_active = false;
      const res = await list_classes(params);
      setClasses(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchClasses(filters, isActiveFilter); }, [filters, isActiveFilter]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditingClass(null);
    setForm({ name: '', grade_level: '', academic_year: '', teacher_name: '', room_number: '', capacity: null, is_active: true });
    setShowModal(true);
  };
  const openEdit = (c: Class) => {
    setEditingClass(c);
    setForm({
      name: c.name, grade_level: c.grade_level, academic_year: c.academic_year,
      teacher_name: c.teacher_name || '', room_number: c.room_number || '',
      capacity: c.capacity, is_active: c.is_active
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingClass) {
        const updateData: ClassUpdate = { ...form };
        await update_class(editingClass.id, updateData);
        setToast({ message: 'Class updated', type: 'success' });
      } else {
        await create_class(form);
        setToast({ message: 'Class created', type: 'success' });
      }
      setShowModal(false);
      fetchClasses(filters, isActiveFilter);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this class?')) return;
    try {
      await delete_class(id);
      setToast({ message: 'Class deleted', type: 'success' });
      fetchClasses(filters, isActiveFilter);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const toggleActive = async (c: Class) => {
    try {
      await update_class(c.id, { is_active: !c.is_active });
      fetchClasses(filters, isActiveFilter);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const columns: Column<Class>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'academic_year', header: 'Year' },
    { key: 'teacher_name', header: 'Teacher', render: v => v || '—' },
    { key: 'room_number', header: 'Room', render: v => v || '—' },
    { key: 'enrolled_count', header: 'Enrolled' },
    {
      key: 'is_active', header: 'Status',
      render: (v, row) => (
        <span className={`badge ${v ? 'badge-green' : 'badge-gray'}`} style={{ cursor: 'pointer' }} onClick={() => toggleActive(row)}>
          {v ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" title="View" onClick={() => navigate(`/classes/${row.id}`)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      )
    }
  ];
  if (loading && classes.length === 0) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">{total} classes total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Class
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Academic Year</label>
          <input type="text" className="input" placeholder="e.g. 2024-2025" value={filters.academic_year || ''} onChange={e => setFilters(f => ({ ...f, academic_year: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <input type="text" className="input" placeholder="e.g. Grade 10" value={filters.grade_level || ''} onChange={e => setFilters(f => ({ ...f, grade_level: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={isActiveFilter} onChange={e => { setIsActiveFilter(e.target.value); setFilters(f => ({ ...f, page: 1 })); }}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {classes.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📚</div>
            <div className="empty-state-title">No classes found</div>
            <p className="empty-state-text">Get started by adding your first class</p>
            <button className="btn btn-primary" onClick={openCreate}>Add Class</button>
          </div>
        </div>
      ) : (
        <>
          <DataTable data={classes} columns={columns} keyExtractor={c => c.id} />
          <div className="pagination">
            <div className="pagination-info">Showing {classes.length} of {total} classes</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = page <= 3 ? i + 1 : page + i - 2;
                if (p < 1 || p > totalPages) return null;
                return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>;
              })}
              <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingClass ? 'Edit Class' : 'Add Class'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Class Name</label>
                <input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Grade Level</label>
                  <input type="text" className="form-input" placeholder="e.g. Grade 10" value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Academic Year</label>
                  <input type="text" className="form-input" placeholder="e.g. 2024-2025" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Teacher Name</label>
                  <input type="text" className="form-input" value={form.teacher_name || ''} onChange={e => setForm(f => ({ ...f, teacher_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input type="text" className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" className="form-input" min="1" value={form.capacity || ''} onChange={e => setForm(f => ({ ...f, capacity: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <div className="checkbox-group">
                    <input type="checkbox" className="checkbox" id="is_active" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                    <label className="checkbox-label" htmlFor="is_active">Active</label>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}