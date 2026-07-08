import { useState, useEffect } from 'react';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, EnrollmentStatus } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total_items: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreate>({ first_name: '', last_name: '', grade_level: '' });
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [gradeLevels, setGradeLevels] = useState<string[]>([]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_students(filters);
      setStudents(res.items);
      setMeta({ page: res.page, total_pages: res.total_pages, total_items: res.total });
      const levels = [...new Set(res.items.map((s) => s.grade_level))];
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
  const setFilter = (key: keyof StudentListParams, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilter('search', val), 300));
  };
  const handleCreate = async () => {
    try {
      await create_student(createForm);
      showToast('Student created!', 'success');
      setCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', grade_level: '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (student: StudentResponse) => {
    setEditModal(student);
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      grade_level: student.grade_level,
      enrollment_status: student.enrollment_status,
    });
  };
  const handleEdit = async () => {
    if (!editModal) return;
    try {
      await update_student(editModal.id, editForm);
      showToast('Student updated!', 'success');
      setEditModal(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      showToast('Student deleted!', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'grade_level', header: 'Grade Level' },
    { key: 'enrollment_status', header: 'Enrollment Status', render: (val) => {
      const cls = val === 'enrolled' ? 'pill-success' : val === 'withdrawn' ? 'pill-danger' : 'pill-info';
      return <span className={`pill ${cls}`}>{String(val)}</span>;
    }},
    { key: 'enrollment_date', header: 'Enrollment Date' },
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
        <h2 className="page-title">Students</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Student</button>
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
          <label>Enrollment Status</label>
          <select className="form-select filter-input" value={filters.enrollment_status || ''} onChange={(e) => setFilter('enrollment_status', e.target.value as EnrollmentStatus | '')}>
            <option value="">All</option>
            {ENROLLMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="empty-state"><div className="loading-spinner"></div><p>Loading...</p></div>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No students found</p>
              <p className="empty-state-text">Add your first student to get started.</p>
              <button className="btn btn-primary" onClick={() => setCreateModal(true)}>Add Student</button>
            </div>
          ) : (
            <>
              <DataTable data={students} columns={columns} keyField="id" />
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={meta.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: prev.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total_items} students)</span>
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
              <h3 className="modal-title">Add Student</h3>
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
                <label className="form-label">Grade Level *</label>
                <input className="form-input" value={createForm.grade_level} onChange={(e) => setCreateForm({ ...createForm, grade_level: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Enrollment Date</label>
                <input type="date" className="form-input" value={createForm.enrollment_date || ''} onChange={(e) => setCreateForm({ ...createForm, enrollment_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.first_name || !createForm.last_name || !createForm.grade_level}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-backdrop" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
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
                <label className="form-label">Grade Level *</label>
                <input className="form-input" value={editForm.grade_level || ''} onChange={(e) => setEditForm({ ...editForm, grade_level: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Enrollment Status</label>
                <select className="form-select" value={editForm.enrollment_status || ''} onChange={(e) => setEditForm({ ...editForm, enrollment_status: e.target.value as EnrollmentStatus })}>
                  {ENROLLMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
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