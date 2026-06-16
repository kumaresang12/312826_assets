import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { Student, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '', last_name: '', email: '', phone: null, date_of_birth: '',
    status: 'active', program: '', enrollment_date: '',
    emergency_contact_name: null, emergency_contact_phone: null, address: null
  });
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const data = await list_students(params);
      setStudents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStudents(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleStatusFilter = (value: string) => {
    setFilters(f => ({ ...f, status: value as StudentStatus || undefined, page: 1 }));
  };
  const handleProgramFilter = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, program: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({
      first_name: '', last_name: '', email: '', phone: null, date_of_birth: '',
      status: 'active', program: '', enrollment_date: '',
      emergency_contact_name: null, emergency_contact_phone: null, address: null
    });
    setShowModal(true);
  };
  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name, last_name: student.last_name, email: student.email,
      phone: student.phone, date_of_birth: student.date_of_birth, status: student.status,
      program: student.program, enrollment_date: student.enrollment_date,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone, address: student.address
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingStudent) {
        const updateData: StudentUpdate = { ...form };
        await update_student(editingStudent.id, updateData);
        showToast('Student updated successfully', 'success');
      } else {
        await create_student(form);
        showToast('Student created successfully', 'success');
      }
      setShowModal(false);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      showToast('Student deleted successfully', 'success');
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleInlineStatusChange = async (student: Student, newStatus: StudentStatus) => {
    try {
      await update_student(student.id, { status: newStatus });
      setStudents(prev => prev.map(s => s.id === student.id ? { ...s, status: newStatus } : s));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusColor = (status: StudentStatus): string => {
    const colors: Record<StudentStatus, string> = {
      active: 'green', inactive: 'gray', graduated: 'blue', suspended: 'red'
    };
    return colors[status];
  };
  const columns: Column<Student>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select
        className="inline-select"
        value={String(v)}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => handleInlineStatusChange(row, e.target.value as StudentStatus)}
      >
        {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'attendance_percentage', header: 'Attendance', render: (v) => (
      <span className={`pill ${Number(v) >= 75 ? 'green' : 'red'}`}>
        {v !== null ? `${Number(v).toFixed(1)}%` : '-'}
      </span>
    )},
    { key: 'enrollment_date', header: 'Enrolled' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">{total} students total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, ID, or email..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select className="filter-select" onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Filter by program..."
          onChange={(e) => handleProgramFilter(e.target.value)}
        />
      </div>
      <div className="card">
        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
          emptyMessage="No students found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">
              Page {page} of {totalPages} ({total} total)
            </span>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}
              >Previous</button>
              <button
                className="pagination-btn"
                disabled={page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}
              >Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Program</label>
                  <input type="text" className="form-input" value={form.program}
                    onChange={(e) => setForm({ ...form, program: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Enrollment Date</label>
                <input type="date" className="form-input" value={form.enrollment_date}
                  onChange={(e) => setForm({ ...form, enrollment_date: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input type="text" className="form-input" value={form.emergency_contact_name || ''}
                    onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="text" className="form-input" value={form.emergency_contact_phone || ''}
                    onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address || ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editingStudent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}