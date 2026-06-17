import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreateRequest>({ first_name: '', last_name: '', date_of_birth: '', grade_level: 'K' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  useEffect(() => {
    loadStudents();
  }, [filters, page]);
  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await list_students({ ...filters, page });
      setStudents(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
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
      await create_student(form);
      setModalOpen(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', grade_level: 'K' });
      setToast('Student created successfully');
      loadStudents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingStudent) return;
    try {
      const updateData: StudentUpdateRequest = { ...form };
      await update_student(editingStudent.id, updateData);
      setEditingStudent(null);
      setModalOpen(false);
      setToast('Student updated successfully');
      loadStudents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      setToast('Student deleted');
      loadStudents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openCreate = () => {
    setEditingStudent(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', grade_level: 'K' });
    setModalOpen(true);
  };
  const openEdit = (student: StudentResponse) => {
    setEditingStudent(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      medical_notes: student.medical_notes,
      allergies: student.allergies,
    });
    setModalOpen(true);
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'status', header: 'Status', render: (v) => {
      const statusColors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', transferred: 'pill-blue', graduated: 'pill-purple' };
      return <span className={`pill ${statusColors[v as string] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'emergency_contact_phone', header: 'Emergency Contact' },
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
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search by name or ID" onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <select value={filters.grade_level || ''} onChange={e => { setFilters(f => ({ ...f, grade_level: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Grades</option>
            {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as StudentListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable<StudentResponse> data={students} columns={columns} onRowClick={(student) => navigate(`/students/${student.id}`)} actions={(student) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(student)} title="Edit">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </button>
                <button className="icon-btn danger" onClick={() => handleDelete(student)} title="Delete">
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
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>First Name *</label>
                <input type="text" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input type="text" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Date of Birth *</label>
                <input type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Grade Level *</label>
                <select value={form.grade_level} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Emergency Contact Name</label>
                <input type="text" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label>Emergency Contact Phone</label>
                <input type="text" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Medical Notes</label>
              <textarea rows={2} value={form.medical_notes || ''} onChange={e => setForm(f => ({ ...f, medical_notes: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label>Allergies</label>
              <input type="text" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingStudent ? handleUpdate : handleCreate}>{editingStudent ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}