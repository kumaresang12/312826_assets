import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student, export_students, list_classes } from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentListParams, Class, StudentStatus, GradeLevel } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS } from '../types';
const StudentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '', last_name: '', email: '', grade_level: 'freshman', status: 'active', enrollment_date: new Date().toISOString().split('T')[0]
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadClasses();
  }, []);
  useEffect(() => {
    loadStudents();
  }, [filters]);
  const loadClasses = async () => {
    try {
      const res = await list_classes({ page_size: 100, status: 'active' });
      setClasses(res.items);
    } catch (e) { console.error(e); }
  };
  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await list_students(filters);
      setStudents(res.items);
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
  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditStudent(null);
    setForm({
      first_name: '', last_name: '', email: '', grade_level: 'freshman', status: 'active',
      enrollment_date: new Date().toISOString().split('T')[0], phone: null, date_of_birth: null,
      class_id: null, photo_url: null, emergency_contact_name: null, emergency_contact_phone: null, notes: null
    });
    setModalOpen(true);
  };
  const openEditModal = (student: Student) => {
    setEditStudent(student);
    setForm({
      first_name: student.first_name, last_name: student.last_name, email: student.email,
      grade_level: student.grade_level, status: student.status, enrollment_date: student.enrollment_date,
      phone: student.phone, date_of_birth: student.date_of_birth, class_id: student.class_id,
      photo_url: student.photo_url, emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone, notes: student.notes
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editStudent) {
        const updateData: StudentUpdate = { ...form };
        await update_student(editStudent.id, updateData);
        showToast('Student updated successfully', 'success');
      } else {
        await create_student(form);
        showToast('Student created successfully', 'success');
      }
      setModalOpen(false);
      loadStudents();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (student: Student) => {
    if (!window.confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      showToast('Student deleted successfully', 'success');
      loadStudents();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleExport = async () => {
    try {
      const blob = await export_students({ class_id: filters.class_id, status: filters.status });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'students.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('Export started', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'grade_level', header: 'Grade', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'class_name', header: 'Class', render: (v) => v || '—' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v}`}>{String(v)}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-ghost btn-icon sm" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }} title="View">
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
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student records and enrollment</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={handleExport}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Student
          </button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="input-group search-input">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input type="text" className="input" placeholder="Search students..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="input-group">
          <select className="input" value={filters.class_id || ''} onChange={(e) => handleFilterChange('class_id', e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="input-group">
          <select className="input" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="input-group">
          <select className="input" value={filters.grade_level || ''} onChange={(e) => handleFilterChange('grade_level', e.target.value)}>
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={students} columns={columns} loading={loading} emptyMessage="No students found" onRowClick={(row) => navigate(`/students/${row.id}`)} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {students.length} of {total} students</div>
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
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add New Student'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="input-group">
                    <label className="input-label">First Name <span className="required">*</span></label>
                    <input type="text" className="input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Last Name <span className="required">*</span></label>
                    <input type="text" className="input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
                  </div>
                  <div className="input-group full-width">
                    <label className="input-label">Email <span className="required">*</span></label>
                    <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Phone</label>
                    <input type="text" className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value || null })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Date of Birth</label>
                    <input type="date" className="input" value={form.date_of_birth || ''} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value || null })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Grade Level <span className="required">*</span></label>
                    <select className="input" value={form.grade_level} onChange={(e) => setForm({ ...form, grade_level: e.target.value as GradeLevel })} required>
                      {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Class</label>
                    <select className="input" value={form.class_id || ''} onChange={(e) => setForm({ ...form, class_id: e.target.value || null })}>
                      <option value="">No Class</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Status <span className="required">*</span></label>
                    <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })} required>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Enrollment Date <span className="required">*</span></label>
                    <input type="date" className="input" value={form.enrollment_date} onChange={(e) => setForm({ ...form, enrollment_date: e.target.value })} required />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Emergency Contact Name</label>
                    <input type="text" className="input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Emergency Contact Phone</label>
                    <input type="text" className="input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                  </div>
                  <div className="input-group full-width">
                    <label className="input-label">Notes</label>
                    <textarea className="input" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner" /> : (editStudent ? 'Update' : 'Create')}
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
export default StudentsPage;