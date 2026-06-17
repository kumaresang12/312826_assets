import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_students, get_student, register_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentListParams, StudentRegistrationRequest, StudentUpdateRequest, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ status: searchParams.get('status') as StudentStatus || undefined });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentResponse | null>(null);
  const [detailStudent, setDetailStudent] = useState<StudentResponse | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<StudentRegistrationRequest>({ email: '', password: '', first_name: '', last_name: '', phone: '', program: '', department: '' });
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const data = await list_students({ ...params, page, page_size: 20 });
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          const data = await get_student(id);
          setDetailStudent(data);
        } catch (e) {
          setToast((e as Error).message);
        }
      };
      loadDetail();
    } else {
      setDetailStudent(null);
      loadStudents(filters);
    }
  }, [id, filters, page]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: value || undefined }); setPage(1); }, 300));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register_student(createForm);
      setShowModal(false);
      setCreateForm({ email: '', password: '', first_name: '', last_name: '', phone: '', program: '', department: '' });
      setToast('Student added successfully');
      loadStudents(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    try {
      await update_student(selectedStudent.id, editForm);
      setShowEditModal(false);
      setSelectedStudent(null);
      setToast('Student updated successfully');
      if (id) {
        const data = await get_student(id);
        setDetailStudent(data);
      } else {
        loadStudents(filters);
      }
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      setToast('Student deleted');
      loadStudents(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const openEdit = (student: StudentResponse) => {
    setSelectedStudent(student);
    setEditForm({ first_name: student.first_name, last_name: student.last_name, phone: student.phone || '', program: student.program || '', department: student.department || '', status: student.status });
    setShowEditModal(true);
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: (v) => v || '-' },
    { key: 'department', header: 'Department', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v === 'active' ? 'pill-green' : v === 'pending' ? 'pill-yellow' : 'pill-gray'}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  if (detailStudent) {
    return (
      <div>
        {toast && <div className="toast">{toast}</div>}
        <div className="detail-header">
          <div>
            <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
            <h1 className="detail-title" style={{ marginTop: '0.5rem' }}>{detailStudent.first_name} {detailStudent.last_name}</h1>
          </div>
          <button className="btn btn-primary" onClick={() => openEdit(detailStudent)}>Edit</button>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{detailStudent.email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{detailStudent.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{detailStudent.program || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{detailStudent.department || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${detailStudent.status === 'active' ? 'pill-green' : detailStudent.status === 'pending' ? 'pill-yellow' : 'pill-gray'}`}>{detailStudent.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value">{detailStudent.role}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailStudent.created_at).toLocaleString()}</div></div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <button className="btn btn-secondary" style={{ marginRight: '0.5rem' }} onClick={() => navigate(`/registrations?student_id=${detailStudent.id}`)}>View Registrations</button>
            <button className="btn btn-secondary" onClick={() => navigate(`/results?student_id=${detailStudent.id}`)}>View Results</button>
          </div>
        </div>
        {showEditModal && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Edit Student</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
              <form onSubmit={handleEdit}>
                <div className="modal-body">
                  <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} required /></div>
                  <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} required /></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={editForm.program || ''} onChange={(e) => setEditForm({ ...editForm, program: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}>{STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Student</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters({ ...filters, status: e.target.value as StudentStatus || undefined }); setPage(1); }}>
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="filter-input" placeholder="Program..." onChange={(e) => { setFilters({ ...filters, program: e.target.value || undefined }); setPage(1); }} />
        </div>
        <DataTable<StudentResponse>
          data={students}
          columns={columns}
          loading={loading}
          emptyMessage="No students found."
          actions={(row) => (
            <>
              <button className="icon-btn" title="View" onClick={() => navigate(`/students/${row.id}`)}>👁️</button>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {students.length} of {total}</div>
            <div className="pagination-btns">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Student</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Password</label><input type="password" className="form-input" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} required minLength={8} /></div>
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={createForm.phone || ''} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={createForm.program || ''} onChange={(e) => setCreateForm({ ...createForm, program: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={createForm.department || ''} onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding...' : 'Add Student'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Student</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={editForm.program || ''} onChange={(e) => setEditForm({ ...editForm, program: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}>{STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}