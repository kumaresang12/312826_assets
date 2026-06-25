import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student, list_classes } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, ClassResponse } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', student_number: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_classes({ page_size: 100 });
        setClasses(res.items);
      } catch (e) { console.error(e); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    loadStudents();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await list_students(filters);
      setStudents(res.items);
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
    setEditingStudent(null);
    setForm({ first_name: '', last_name: '', student_number: '', status: 'active' });
    setShowModal(true);
  };
  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      student_number: student.student_number,
      email: student.email || undefined,
      grade_level: student.grade_level || undefined,
      status: student.status
    });
    setShowModal(true);
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      setToast({ message: 'Student deleted', type: 'success' });
      loadStudents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          grade_level: form.grade_level,
          status: form.status
        };
        await update_student(editingStudent.id, updateData);
        setToast({ message: 'Student updated', type: 'success' });
      } else {
        await create_student(form);
        setToast({ message: 'Student created', type: 'success' });
      }
      setShowModal(false);
      loadStudents();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'grade_level', header: 'Grade', render: v => v || '-' },
    { key: 'email', header: 'Email', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
          <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Student</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or number..."
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={e => setFilters({ ...filters, class_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as StudentListParams['status'] || undefined, page: 1 })}
          >
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          emptyMessage="No students found."
          onRowClick={(row) => navigate(`/students/${row.id}`)}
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
              <h3 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={e => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={e => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                {!editingStudent && (
                  <div className="form-group">
                    <label className="form-label required">Student Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.student_number}
                      onChange={e => setForm({ ...form, student_number: e.target.value })}
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email || ''}
                    onChange={e => setForm({ ...form, email: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.grade_level || ''}
                    onChange={e => setForm({ ...form, grade_level: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'active'}
                    onChange={e => setForm({ ...form, status: e.target.value as StudentCreate['status'] })}
                  >
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : (editingStudent ? 'Update' : 'Create')}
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
export default StudentsPage;