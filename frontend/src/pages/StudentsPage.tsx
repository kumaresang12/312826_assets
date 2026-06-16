import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, list_departments, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, DepartmentResponse } from '../types';
import { STUDENT_STATUS_OPTIONS, ACADEMIC_STANDING_OPTIONS } from '../types';
const StudentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', email: '', date_of_birth: '', department_id: '', status: 'active', academic_standing: 'good' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [studentsRes, deptRes] = await Promise.all([
        list_students(filters),
        list_departments({ page_size: 100 })
      ]);
      setStudents(studentsRes.items);
      setTotal(studentsRes.total);
      setTotalPages(studentsRes.total_pages);
      setDepartments(deptRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditingStudent(null);
    setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', department_id: departments[0]?.id || '', status: 'active', academic_standing: 'good' });
    setModalOpen(true);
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
      department_id: student.department_id,
      status: student.status,
      academic_standing: student.academic_standing
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingStudent) {
        const updateData: StudentUpdate = { ...form };
        await update_student(editingStudent.id, updateData);
        showToast('Student updated successfully', 'success');
      } else {
        await create_student(form);
        showToast('Student created successfully', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student ${student.full_name}?`)) return;
    try {
      await delete_student(student.id);
      showToast('Student deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'green', inactive: 'gray', graduated: 'blue', suspended: 'red' };
    return <span className={`pill ${colors[status] || 'gray'}`}>{status}</span>;
  };
  const getStandingPill = (standing: string) => {
    const colors: Record<string, string> = { good: 'green', probation: 'yellow', warning: 'orange', dismissed: 'red' };
    return <span className={`pill ${colors[standing] || 'gray'}`}>{standing}</span>;
  };
  const getAttendanceClass = (rate: number) => rate >= 0.9 ? 'high' : rate >= 0.75 ? 'medium' : 'low';
  const getGpaClass = (gpa: number) => gpa >= 3.5 ? 'high' : gpa >= 2.5 ? 'medium' : 'low';
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'department_name', header: 'Department' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'academic_standing', header: 'Standing', render: (v) => getStandingPill(String(v)) },
    { key: 'gpa', header: 'GPA', render: (v) => <span className={`gpa-value ${getGpaClass(Number(v) || 0)}`}>{(Number(v) || 0).toFixed(2)}</span> },
    { key: 'attendance_rate', header: 'Attendance', render: (v) => <span className={`attendance-rate ${getAttendanceClass(Number(v) || 0)}`}>{((Number(v) || 0) * 100).toFixed(1)}%</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }} title="View">👁</button>
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑</button>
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
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input search-input" placeholder="Search by name, email, ID..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as StudentListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select className="input" value={filters.department_id || ''} onChange={e => setFilters(f => ({ ...f, department_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Standing</label>
          <select className="input" value={filters.academic_standing || ''} onChange={e => setFilters(f => ({ ...f, academic_standing: e.target.value as StudentListParams['academic_standing'] || undefined, page: 1 }))}>
            <option value="">All Standings</option>
            {ACADEMIC_STANDING_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable<StudentResponse> data={students} columns={columns} loading={loading} emptyMessage="No students found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {students.length} of {total} students</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const pageNum = i + 1;
              return <button key={pageNum} className={`pagination-btn ${filters.page === pageNum ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: pageNum }))}>{pageNum}</button>;
            })}
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department <span className="required">*</span></label>
                  <select className="form-input" required value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || 'active'} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentCreate['status'] }))}>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Academic Standing</label>
                    <select className="form-input" value={form.academic_standing || 'good'} onChange={e => setForm(f => ({ ...f, academic_standing: e.target.value as StudentCreate['academic_standing'] }))}>
                      {ACADEMIC_STANDING_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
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