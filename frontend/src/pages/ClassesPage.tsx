import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, ClassCreate, ClassUpdate, ClassListParams, ClassStatus } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';

export default function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClassListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total_items: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<ClassResponse | null>(null);
  const [createForm, setCreateForm] = useState<ClassCreate>({ name: '', grade_level: '', academic_year: '' });
  const [editForm, setEditForm] = useState<ClassUpdate>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [gradeLevels, setGradeLevels] = useState<string[]>([]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_classes(filters);
      setClasses(res.items);
      setMeta({ page: res.page, total_pages: res.total_pages, total_items: res.total });
      const levels = [...new Set(res.items.map((c) => c.grade_level))];
      setGradeLevels(levels);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const setFilter = (key: keyof ClassListParams, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilter('search', val), 300));
  };
  const handleCreate = async () => {
    try {
      await create_class(createForm);
      showToast('Class created!', 'success');
      setCreateModal(false);
      setCreateForm({ name: '', grade_level: '', academic_year: '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (cls: ClassResponse) => {
    setEditModal(cls);
    setEditForm({
      name: cls.name,
      grade_level: cls.grade_level,
      academic_year: cls.academic_year,
      status: cls.status,
    });
  };
  const handleEdit = async () => {
    if (!editModal) return;
    try {
      await update_class(editModal.id, editForm);
      showToast('Class updated!', 'success');
      setEditModal(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return;
    try {
      await delete_class(id);
      showToast('Class deleted!', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade Level' },
    { key: 'academic_year', header: 'Academic Year' },
    { key: 'student_count', header: 'Students' },
    { key: 'teacher_count', header: 'Teachers' },
    { key: 'status', header: 'Status', render: (val) => (
      <span className={`pill ${val === 'active' ? 'pill-success' : 'pill-gray'}`}>{String(val)}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/classes/${row.id}`)}>View</button>
        <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Classes</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Class</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="form-input filter-input" placeholder="Search by name..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Grade Level</label>
          <select className="form-select filter-input" value={filters.grade_level || ''} onChange={(e) => setFilter('grade_level', e.target.value)}>
            <option value="">All Grades</option>
            {gradeLevels.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="form-select filter-input" value={filters.status || ''} onChange={(e) => setFilter('status', e.target.value as ClassStatus | '')}>
            <option value="">All</option>
            {CLASS_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="empty-state"><div className="loading-spinner"></div><p>Loading...</p></div>
          ) : classes.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No classes found</p>
              <p className="empty-state-text">Add your first class to get started.</p>
              <button className="btn btn-primary" onClick={() => setCreateModal(true)}>Add Class</button>
            </div>
          ) : (
            <>
              <DataTable data={classes} columns={columns} keyField="id" />
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={meta.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: prev.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total_items} classes)</span>
                <button className="btn btn-secondary btn-sm" disabled={meta.page >= meta.total_pages} onClick={() => setFilters((prev) => ({ ...prev, page: prev.page! + 1 }))}>Next</button>
              </div>
            </>
          )}
        </div>
      </div>
      {createModal && (
        <div className="modal-backdrop" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Class</h3>
              <button className="modal-close" onClick={() => setCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level *</label>
                <input className="form-input" value={createForm.grade_level} onChange={(e) => setCreateForm({ ...createForm, grade_level: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <input className="form-input" value={createForm.academic_year} onChange={(e) => setCreateForm({ ...createForm, academic_year: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.grade_level || !createForm.academic_year}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-backdrop" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level *</label>
                <input className="form-input" value={editForm.grade_level || ''} onChange={(e) => setEditForm({ ...editForm, grade_level: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <input className="form-input" value={editForm.academic_year || ''} onChange={(e) => setEditForm({ ...editForm, academic_year: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ClassStatus })}>
                  {CLASS_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}