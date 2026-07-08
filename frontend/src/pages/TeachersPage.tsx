import { useState, useEffect } from 'react';
import { list_teachers, create_teacher, update_teacher, delete_teacher } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeacherResponse, TeacherCreate, TeacherUpdate, TeacherListParams, TeacherStatus } from '../types';
import { TEACHER_STATUS_OPTIONS } from '../types';

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeacherListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total_items: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<TeacherResponse | null>(null);
  const [createForm, setCreateForm] = useState<TeacherCreate>({ first_name: '', last_name: '', email: '' });
  const [editForm, setEditForm] = useState<TeacherUpdate>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_teachers(filters);
      setTeachers(res.items);
      setMeta({ page: res.page, total_pages: res.total_pages, total_items: res.total });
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
  const setFilter = (key: keyof TeacherListParams, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilter('search', val), 300));
  };
  const handleCreate = async () => {
    try {
      await create_teacher(createForm);
      showToast('Teacher created!', 'success');
      setCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', email: '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (teacher: TeacherResponse) => {
    setEditModal(teacher);
    setEditForm({
      first_name: teacher.first_name,
      last_name: teacher.last_name,
      email: teacher.email,
      status: teacher.status,
    });
  };
  const handleEdit = async () => {
    if (!editModal) return;
    try {
      await update_teacher(editModal.id, editForm);
      showToast('Teacher updated!', 'success');
      setEditModal(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this teacher?')) return;
    try {
      await delete_teacher(id);
      showToast('Teacher deleted!', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<TeacherResponse>[] = [
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (val) => (
      <span className={`pill ${val === 'active' ? 'pill-success' : 'pill-gray'}`}>{String(val)}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Teachers</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Teacher</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="form-input filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="form-select filter-input" value={filters.status || ''} onChange={(e) => setFilter('status', e.target.value as TeacherStatus | '')}>
            <option value="">All</option>
            {TEACHER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="empty-state"><div className="loading-spinner"></div><p>Loading...</p></div>
          ) : teachers.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No teachers found</p>
              <p className="empty-state-text">Add your first teacher to get started.</p>
              <button className="btn btn-primary" onClick={() => setCreateModal(true)}>Add Teacher</button>
            </div>
          ) : (
            <>
              <DataTable data={teachers} columns={columns} keyField="id" />
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={meta.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: prev.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total_items} teachers)</span>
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
              <h3 className="modal-title">Add Teacher</h3>
              <button className="modal-close" onClick={() => setCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input className="form-input" value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input className="form-input" value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.first_name || !createForm.last_name || !createForm.email}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-backdrop" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Teacher</h3>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TeacherStatus })}>
                  {TEACHER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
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