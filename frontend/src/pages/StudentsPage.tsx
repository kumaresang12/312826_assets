import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: undefined,
    program: '',
    attendance_below: searchParams.get('attendance_below') ? Number(searchParams.get('attendance_below')) : undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreateRequest>({
    student_number: '',
    first_name: '',
    last_name: '',
    email: '',
    date_of_birth: '',
    status: 'active'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadStudents = useCallback(async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadStudents(filters);
  }, [filters, loadStudents]);
  const handleFilterChange = (key: keyof StudentListParams, value: string | number | undefined) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const openCreateModal = () => {
    setEditStudent(null);
    setForm({
      student_number: '',
      first_name: '',
      last_name: '',
      email: '',
      date_of_birth: '',
      status: 'active'
    });
    setShowModal(true);
  };
  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({
      student_number: student.student_number,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth,
      address: student.address || '',
      city: student.city || '',
      state: student.state || '',
      zip_code: student.zip_code || '',
      program: student.program || '',
      major: student.major || '',
      enrollment_date: student.enrollment_date || '',
      expected_graduation: student.expected_graduation || '',
      status: student.status,
      emergency_contact_name: student.emergency_contact_name || '',
      emergency_contact_phone: student.emergency_contact_phone || '',
      emergency_contact_relationship: student.emergency_contact_relationship || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editStudent) {
        const updateData: StudentUpdateRequest = { ...form };
        await update_student(editStudent.id, updateData);
        setToast({ message: 'Student updated successfully', type: 'success' });
      } else {
        await create_student(form);
        setToast({ message: 'Student created successfully', type: 'success' });
      }
      setShowModal(false);
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      setToast({ message: 'Student deleted successfully', type: 'success' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v}`}>{v}</span> },
    { key: 'attendance_percentage', header: 'Attendance', render: v => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn view" onClick={() => navigate(`/students/${row.id}`)} title="View">👁️</button>
          <button className="action-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student records and enrollment</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Name, ID, or email..."
            defaultValue={filters.search}
            onChange={e => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value as StudentStatus || undefined)}
          >
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <input
            type="text"
            className="input"
            placeholder="Filter by program..."
            defaultValue={filters.program}
            onChange={e => handleFilterChange('program', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Attendance Below</label>
          <input
            type="number"
            className="input"
            placeholder="e.g. 75"
            min="0"
            max="100"
            defaultValue={filters.attendance_below}
            onChange={e => handleFilterChange('attendance_below', e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>
      <DataTable
        data={students}
        columns={columns}
        onRowClick={row => navigate(`/students/${row.id}`)}
        loading={loading}
        emptyMessage="No students found"
      />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {students.length} of {total} students</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Student Number <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.student_number} onChange={e => setForm({ ...form, student_number: e.target.value })} disabled={!!editStudent} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input type="email" className="form-input" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Program</label>
                    <input type="text" className="form-input" value={form.program || ''} onChange={e => setForm({ ...form, program: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Major</label>
                    <input type="text" className="form-input" value={form.major || ''} onChange={e => setForm({ ...form, major: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Date</label>
                    <input type="date" className="form-input" value={form.enrollment_date || ''} onChange={e => setForm({ ...form, enrollment_date: e.target.value })} />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <input type="text" className="form-input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input type="text" className="form-input" value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input type="text" className="form-input" value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Zip Code</label>
                    <input type="text" className="form-input" value={form.zip_code || ''} onChange={e => setForm({ ...form, zip_code: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Graduation</label>
                    <input type="date" className="form-input" value={form.expected_graduation || ''} onChange={e => setForm({ ...form, expected_graduation: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input type="text" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Relationship</label>
                    <input type="text" className="form-input" value={form.emergency_contact_relationship || ''} onChange={e => setForm({ ...form, emergency_contact_relationship: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editStudent ? 'Update' : 'Create'}</button>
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