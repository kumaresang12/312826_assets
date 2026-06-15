import { useState, useEffect } from 'react';
import { list_students, create_student, update_student, delete_student, list_departments, list_programs } from '../api-client';
import type { StudentResponse, StudentCreateRequest, StudentListParams, DepartmentResponse, ProgramResponse } from '../types';
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreateRequest>({ first_name: '', last_name: '', email: '', date_of_birth: '', gender: 'male' });
  const [toast, setToast] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, depts, progs] = await Promise.all([
        list_students(filters),
        list_departments({ page_size: 100 }),
        list_programs({ page_size: 100 })
      ]);
      setStudents(res.items);
      setMeta(res.meta);
      setDepartments(depts.items);
      setPrograms(progs.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_student(form);
      setModalOpen(false);
      setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', gender: 'male' });
      setToast('Student created successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editStudent) return;
    try {
      await update_student(editStudent.id, form);
      setEditStudent(null);
      setModalOpen(false);
      setToast('Student updated successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      date_of_birth: student.date_of_birth,
      gender: student.gender,
      phone: student.phone || '',
      middle_name: student.middle_name || '',
      program_id: student.program_id || '',
      department_id: student.department_id || ''
    });
    setModalOpen(true);
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'program_name', header: 'Program', render: (v) => v || '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student profiles and records</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditStudent(null); setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', gender: 'male' }); setModalOpen(true); }}>
          + Add Student
        </button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as StudentListParams['status'], page: 1 })}>
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="form-select" value={filters.department_id || ''} onChange={e => setFilters({ ...filters, department_id: e.target.value, page: 1 })}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="form-select" value={filters.program_id || ''} onChange={e => setFilters({ ...filters, program_id: e.target.value, page: 1 })}>
            <option value="">All Programs</option>
            {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <DataTable data={students} columns={columns} loading={loading} emptyMessage="No students found." />
        <div className="pagination">
          <div className="pagination-info">Showing {students.length} of {meta.total_items} students</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={meta.page <= 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
            <span className="pagination-btn active">{meta.page}</span>
            <button className="pagination-btn" disabled={meta.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender *</label>
                  <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as StudentCreateRequest['gender'] })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select className="form-select" value={form.department_id || ''} onChange={e => setForm({ ...form, department_id: e.target.value })}>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <select className="form-select" value={form.program_id || ''} onChange={e => setForm({ ...form, program_id: e.target.value })}>
                    <option value="">Select Program</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editStudent ? handleUpdate : handleCreate}>
                {editStudent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}