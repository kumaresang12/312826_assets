import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Class, ClassCreate, ClassUpdate, ClassListParams } from '../types';
export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({ search: '', academic_year: '', grade_level: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editClass, setEditClass] = useState<Class | null>(null);
  const [form, setForm] = useState<ClassCreate>({ name: '', grade_level: '', academic_year: '', capacity: 30 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadClasses = useCallback(async (params: ClassListParams) => {
    setLoading(true);
    try {
      const res = await list_classes(params);
      setClasses(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadClasses(filters);
  }, [filters, loadClasses]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ClassListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditClass(null);
    setForm({ name: '', grade_level: '', academic_year: new Date().getFullYear().toString(), capacity: 30, is_active: true });
    setShowModal(true);
  };
  const openEditModal = (cls: Class) => {
    setEditClass(cls);
    setForm({
      name: cls.name,
      grade_level: cls.grade_level,
      academic_year: cls.academic_year,
      teacher_name: cls.teacher_name || undefined,
      room_number: cls.room_number || undefined,
      capacity: cls.capacity,
      is_active: cls.is_active
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editClass) {
        const updateData: ClassUpdate = { ...form };
        await update_class(editClass.id, updateData);
        showToast('Class updated', 'success');
      } else {
        await create_class(form);
        showToast('Class created', 'success');
      }
      setShowModal(false);
      loadClasses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (cls: Class) => {
    if (!window.confirm(`Delete class "${cls.name}"?`)) return;
    try {
      await delete_class(cls.id);
      showToast('Class deleted', 'success');
      loadClasses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleActive = async (cls: Class) => {
    try {
      await update_class(cls.id, { is_active: !cls.is_active });
      loadClasses(filters);
      showToast(`Class ${!cls.is_active ? 'activated' : 'deactivated'}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<Class>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'academic_year', header: 'Year' },
    { key: 'teacher_name', header: 'Teacher', render: v => v || '-' },
    { key: 'room_number', header: 'Room', render: v => v || '-' },
    {
      key: 'enrolled_count', header: 'Enrollment', render: (v, row) => {
        const count = v as number;
        const atCapacity = count >= row.capacity;
        return <span style={{ color: atCapacity ? 'var(--danger)' : 'inherit' }}>{count}/{row.capacity}</span>;
      }
    },
    {
      key: 'is_active', header: 'Status', render: v => (
        <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="table-actions" onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => handleToggleActive(row)} title={row.is_active ? 'Deactivate' : 'Activate'}>
            {row.is_active ? '⏸' : '▶'}
          </button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✎</button>
          <button className="btn-icon danger" onClick={() => handleDelete(row)} title="Delete">×</button>
        </div>
      )
    }
  ];
  const yearOptions = [...new Set(classes.map(c => c.academic_year).filter(Boolean))];
  const gradeOptions = [...new Set(classes.map(c => c.grade_level).filter(Boolean))];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Class</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input type="text" className="input" placeholder="Class name..." onChange={e => handleSearch(e.target.value)} />
            </div>
            <div className="filter-group">
              <label className="filter-label">Academic Year</label>
              <select className="select" value={filters.academic_year || ''} onChange={e => handleFilterChange('academic_year', e.target.value)}>
                <option value="">All Years</option>
                {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Grade Level</label>
              <select className="select" value={filters.grade_level || ''} onChange={e => handleFilterChange('grade_level', e.target.value)}>
                <option value="">All Grades</option>
                {gradeOptions.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <DataTable data={classes} columns={columns} loading={loading} onRowClick={(row) => navigate(`/classes/${row.id}`)} emptyMessage="No classes found" emptyIcon="📚" />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {classes.length} of {total} classes</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editClass ? 'Edit Class' : 'Add Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Class Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.grade_level} onChange={e => setForm({ ...form, grade_level: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Academic Year <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teacher Name</label>
                    <input type="text" className="form-input" value={form.teacher_name || ''} onChange={e => setForm({ ...form, teacher_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room Number</label>
                    <input type="text" className="form-input" value={form.room_number || ''} onChange={e => setForm({ ...form, room_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={1} value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <div className="form-checkbox-group">
                      <input type="checkbox" className="form-checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                      <label className="form-label">Active</label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}