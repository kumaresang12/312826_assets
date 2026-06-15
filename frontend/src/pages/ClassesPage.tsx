import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import type { Class, ClassCreate, ClassUpdate, ClassListParams, ClassStatus } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';
const ClassesPage: React.FC = () => {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editClass, setEditClass] = useState<Class | null>(null);
  const [form, setForm] = useState<ClassCreate>({
    name: '', academic_year: '', capacity: 30, status: 'active'
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadClasses();
  }, [filters]);
  const loadClasses = async () => {
    setLoading(true);
    try {
      const res = await list_classes(filters);
      setClasses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleFilterChange = (key: keyof ClassListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditClass(null);
    setForm({ name: '', academic_year: '', capacity: 30, status: 'active', description: null, room_number: null, schedule: null });
    setModalOpen(true);
  };
  const openEditModal = (cls: Class) => {
    setEditClass(cls);
    setForm({
      name: cls.name, academic_year: cls.academic_year, capacity: cls.capacity, status: cls.status,
      description: cls.description, room_number: cls.room_number, schedule: cls.schedule
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editClass) {
        const updateData: ClassUpdate = { ...form };
        await update_class(editClass.id, updateData);
        showToast('Class updated successfully', 'success');
      } else {
        await create_class(form);
        showToast('Class created successfully', 'success');
      }
      setModalOpen(false);
      loadClasses();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (cls: Class) => {
    if (!window.confirm(`Are you sure you want to delete ${cls.name}?`)) return;
    try {
      await delete_class(cls.id);
      showToast('Class deleted successfully', 'success');
      loadClasses();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<Class>[] = [
    { key: 'class_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'academic_year', header: 'Year' },
    { key: 'room_number', header: 'Room', render: (v) => v || '—' },
    { key: 'student_count', header: 'Students', render: (v, row) => `${v}/${row.capacity}` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v}`}>{String(v)}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-ghost btn-icon sm" onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}`); }} title="View">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button className="btn btn-ghost btn-icon sm" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="btn btn-ghost btn-icon sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      )
    }
  ];
  const academicYears = [...new Set(classes.map(c => c.academic_year))];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">Manage class sections and schedules</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Class
        </button>
      </div>
      <div className="filters-bar">
        <div className="input-group search-input">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input type="text" className="input" placeholder="Search classes..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="input-group">
          <select className="input" value={filters.academic_year || ''} onChange={(e) => handleFilterChange('academic_year', e.target.value)}>
            <option value="">All Years</option>
            {academicYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="input-group">
          <select className="input" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Status</option>
            {CLASS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={classes} columns={columns} loading={loading} emptyMessage="No classes found" onRowClick={(row) => navigate(`/classes/${row.id}`)} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {classes.length} of {total} classes</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const page = i + 1;
              return <button key={page} className={`pagination-btn ${filters.page === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page }))}>{page}</button>;
            })}
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editClass ? 'Edit Class' : 'Add New Class'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="input-group full-width">
                    <label className="input-label">Class Name <span className="required">*</span></label>
                    <input type="text" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Academic Year <span className="required">*</span></label>
                    <input type="text" className="input" placeholder="2024-2025" value={form.academic_year} onChange={(e) => setForm({ ...form, academic_year: e.target.value })} required pattern="^\d{4}-\d{4}$" />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Capacity <span className="required">*</span></label>
                    <input type="number" className="input" min="1" max="500" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Room Number</label>
                    <input type="text" className="input" value={form.room_number || ''} onChange={(e) => setForm({ ...form, room_number: e.target.value || null })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Schedule</label>
                    <input type="text" className="input" placeholder="MWF 9:00-10:00" value={form.schedule || ''} onChange={(e) => setForm({ ...form, schedule: e.target.value || null })} />
                  </div>
                  <div className="input-group full-width">
                    <label className="input-label">Status <span className="required">*</span></label>
                    <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ClassStatus })} required>
                      {CLASS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="input-group full-width">
                    <label className="input-label">Description</label>
                    <textarea className="input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner" /> : (editClass ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default ClassesPage;