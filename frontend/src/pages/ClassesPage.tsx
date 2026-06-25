import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_classes, create_class, update_class, delete_class, list_students, enroll_student } from '../api-client';
import type { ClassResponse, ClassCreate, ClassUpdate, ClassListParams, StudentResponse } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';
function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ClassListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [enrollingClass, setEnrollingClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreate>({ name: '', class_code: '', status: 'active' });
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadClasses();
  }, [filters]);
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const res = await list_students({ status: 'active', page_size: 100 });
        setStudents(res.items);
      } catch (e) { console.error(e); }
    };
    loadStudents();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadClasses = async () => {
    setLoading(true);
    try {
      const res = await list_classes(filters);
      setClasses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined, page: 1 });
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = () => {
    setEditingClass(null);
    setForm({ name: '', class_code: '', status: 'active' });
    setShowModal(true);
  };
  const handleEdit = (cls: ClassResponse) => {
    setEditingClass(cls);
    setForm({
      name: cls.name,
      class_code: cls.class_code,
      description: cls.description || undefined,
      room_number: cls.room_number || undefined,
      schedule: cls.schedule || undefined,
      status: cls.status
    });
    setShowModal(true);
  };
  const handleDelete = async (cls: ClassResponse) => {
    if (!window.confirm(`Delete class ${cls.name}?`)) return;
    try {
      await delete_class(cls.id);
      setToast({ message: 'Class deleted', type: 'success' });
      loadClasses();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingClass) {
        const updateData: ClassUpdate = {
          name: form.name,
          description: form.description,
          room_number: form.room_number,
          schedule: form.schedule,
          status: form.status
        };
        await update_class(editingClass.id, updateData);
        setToast({ message: 'Class updated', type: 'success' });
      } else {
        await create_class(form);
        setToast({ message: 'Class created', type: 'success' });
      }
      setShowModal(false);
      loadClasses();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  const handleEnroll = (cls: ClassResponse) => {
    setEnrollingClass(cls);
    setEnrollStudentId('');
    setShowEnrollModal(true);
  };
  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollingClass || !enrollStudentId) return;
    setSaving(true);
    try {
      await enroll_student(enrollingClass.id, { student_id: enrollStudentId });
      setToast({ message: 'Student enrolled', type: 'success' });
      setShowEnrollModal(false);
      loadClasses();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  const columns: Column<ClassResponse>[] = [
    { key: 'class_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'room_number', header: 'Room', render: v => v || '-' },
    { key: 'schedule', header: 'Schedule', render: v => v || '-' },
    { key: 'student_count', header: 'Students' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/roster?class_id=${row.id}`); }}>Roster</button>
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEnroll(row); }}>➕</button>
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
          <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Class</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or code..."
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as ClassListParams['status'] || undefined, page: 1 })}
          >
            <option value="">All Status</option>
            {CLASS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={classes}
          columns={columns}
          loading={loading}
          emptyMessage="No classes found."
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={filters.page === 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button
              className="pagination-btn"
              disabled={filters.page === totalPages}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingClass ? 'Edit Class' : 'Add Class'}</h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                {!editingClass && (
                  <div className="form-group">
                    <label className="form-label required">Class Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.class_code}
                      onChange={e => setForm({ ...form, class_code: e.target.value })}
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={e => setForm({ ...form, description: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.room_number || ''}
                    onChange={e => setForm({ ...form, room_number: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.schedule || ''}
                    onChange={e => setForm({ ...form, schedule: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'active'}
                    onChange={e => setForm({ ...form, status: e.target.value as ClassCreate['status'] })}
                  >
                    {CLASS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : (editingClass ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Student in {enrollingClass?.name}</h3>
              <button className="icon-btn" onClick={() => setShowEnrollModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEnrollSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select
                    className="form-select"
                    value={enrollStudentId}
                    onChange={e => setEnrollStudentId(e.target.value)}
                    required
                  >
                    <option value="">Select a student...</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_number})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !enrollStudentId}>
                  {saving ? 'Enrolling...' : 'Enroll'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default ClassesPage;