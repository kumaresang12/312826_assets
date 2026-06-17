import { useState, useEffect } from 'react';
import { list_classes, create_class, update_class, delete_class, list_users, list_students } from '../api-client';
import type { ClassResponse, ClassCreateRequest, ClassUpdateRequest, ClassListParams, UserResponse, StudentResponse } from '../types';
import { GRADE_LEVEL_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [allStudents, setAllStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreateRequest>({ name: '', grade_level: 'K', teacher_id: '' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  useEffect(() => {
    loadClasses();
    loadTeachers();
    loadAllStudents();
  }, []);
  useEffect(() => {
    loadClasses();
  }, [filters, page]);
  const loadClasses = async () => {
    setLoading(true);
    try {
      const res = await list_classes({ ...filters, page });
      setClasses(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeachers = async () => {
    try {
      const res = await list_users({ role: 'teacher', page_size: 100 });
      setTeachers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadAllStudents = async () => {
    try {
      const res = await list_students({ status: 'active', page_size: 100 });
      setAllStudents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_class(form);
      setModalOpen(false);
      setForm({ name: '', grade_level: 'K', teacher_id: '' });
      setToast('Class created successfully');
      loadClasses();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingClass) return;
    try {
      const updateData: ClassUpdateRequest = { ...form };
      await update_class(editingClass.id, updateData);
      setEditingClass(null);
      setModalOpen(false);
      setToast('Class updated successfully');
      loadClasses();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (cls: ClassResponse) => {
    if (!window.confirm(`Delete class ${cls.name}?`)) return;
    try {
      await delete_class(cls.id);
      setToast('Class deleted');
      loadClasses();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openCreate = () => {
    setEditingClass(null);
    setForm({ name: '', grade_level: 'K', teacher_id: teachers[0]?.id || '' });
    setModalOpen(true);
  };
  const openEdit = (cls: ClassResponse) => {
    setEditingClass(cls);
    setForm({
      name: cls.name,
      grade_level: cls.grade_level,
      teacher_id: cls.teacher_id,
      period: cls.period,
      room_number: cls.room_number,
    });
    setModalOpen(true);
  };
  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'period', header: 'Period', render: (v) => v !== null ? String(v) : '-' },
    { key: 'room_number', header: 'Room', render: (v) => v || '-' },
    { key: 'student_count', header: 'Students' },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Class</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search by name" onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <select value={filters.grade_level || ''} onChange={e => { setFilters(f => ({ ...f, grade_level: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Teacher</label>
          <select value={filters.teacher_id || ''} onChange={e => { setFilters(f => ({ ...f, teacher_id: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Teachers</option>
            {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable<ClassResponse> data={classes} columns={columns} actions={(cls) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(cls)} title="Edit">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </button>
                <button className="icon-btn danger" onClick={() => handleDelete(cls)} title="Delete">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingClass ? 'Edit Class' : 'Add Class'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label>Name *</label>
              <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Grade Level *</label>
                <select value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Teacher *</label>
                <select value={form.teacher_id} onChange={e => setForm(f => ({ ...f, teacher_id: e.target.value }))}>
                  <option value="">Select Teacher</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Period</label>
                <input type="number" min={1} max={10} value={form.period || ''} onChange={e => setForm(f => ({ ...f, period: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label>Room Number</label>
                <input type="text" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value || null }))} />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingClass ? handleUpdate : handleCreate}>{editingClass ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}