import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '', last_name: '', email: '', date_of_birth: '', program: '', status: 'active'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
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
    loadData(filters);
  }, [filters, loadData]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (val: string) => {
    setSearch(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleStatusFilter = (val: string) => {
    setStatusFilter(val);
    setFilters(f => ({ ...f, status: val as StudentStatus || undefined, page: 1 }));
  };
  const handleProgramFilter = (val: string) => {
    setProgramFilter(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, program: val || undefined, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', program: '', status: 'active' });
    setShowModal(true);
  };
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      address: student.address,
      program: student.program,
      enrollment_date: student.enrollment_date,
      status: student.status,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingStudent) {
        await update_student(editingStudent.id, form as StudentUpdate);
        showToast('Student updated successfully', 'success');
      } else {
        await create_student(form);
        showToast('Student created successfully', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      showToast('Student deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (student: StudentResponse, newStatus: StudentStatus) => {
    try {
      await update_student(student.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    {
      key: 'status', header: 'Status',
      render: (_, row) => (
        <select
          className="select"
          style={{ minWidth: '100px', padding: '4px 8px' }}
          value={row.status}
          onChange={e => handleStatusChange(row, e.target.value as StudentStatus)}
        >
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    {
      key: 'attendance_percentage', header: 'Attendance',
      render: (val) => (
        <span style={{ color: Number(val) < 75 ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>
          {Number(val).toFixed(1)}%
          {Number(val) < 75 && <span className="warning-icon">⚠️</span>}
        </span>
      )
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => navigate(`/students/${row.id}`)}>👁️</button>
          <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or ID..." value={search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <input className="input" placeholder="Program..." value={programFilter} onChange={e => handleProgramFilter(e.target.value)} />
        </div>
      </div>
      <DataTable
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students found"
        emptyAction={<button className="btn btn-primary" onClick={openCreateModal}>+ Add Student</button>}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {students.length} of {total} students</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>
              Previous
            </button>
            <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>
              Next
            </button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address</label>
                  <input className="input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Program <span className="required">*</span></label>
                  <input className="input" value={form.program} onChange={e => setForm({ ...form, program: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Date</label>
                  <input className="input" type="date" value={form.enrollment_date || ''} onChange={e => setForm({ ...form, enrollment_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingStudent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}