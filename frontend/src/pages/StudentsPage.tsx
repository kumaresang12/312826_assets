import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as StudentStatus | null;
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    status: initialStatus || undefined,
    program: '',
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', program: '',
    address: '', emergency_contact_name: '', emergency_contact_phone: ''
  });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const data = await list_students(params);
      setStudents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    if (debounce) clearTimeout(debounce);
    if (key === 'search' || key === 'program') {
      const t = setTimeout(() => {
        setFilters(f => ({ ...f, [key]: value, page: 1 }));
      }, 300);
      setDebounce(t);
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    }
  };
  const openCreate = () => {
    setEditingStudent(null);
    setForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', program: '',
      address: '', emergency_contact_name: '', emergency_contact_phone: '' });
    setShowModal(true);
  };
  const openEdit = (s: StudentResponse) => {
    setEditingStudent(s);
    setForm({
      first_name: s.first_name, last_name: s.last_name, email: s.email, phone: s.phone || '',
      date_of_birth: s.date_of_birth, program: s.program, address: s.address || '',
      emergency_contact_name: s.emergency_contact_name || '', emergency_contact_phone: s.emergency_contact_phone || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          first_name: form.first_name, last_name: form.last_name, phone: form.phone || undefined,
          program: form.program, address: form.address || undefined,
          emergency_contact_name: form.emergency_contact_name || undefined,
          emergency_contact_phone: form.emergency_contact_phone || undefined
        };
        await update_student(editingStudent.id, updateData);
        setToast('Student updated');
      } else {
        await create_student(form);
        setToast('Student created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search name/email..." onChange={e => handleFilterChange('search', e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <input className="filter-input" placeholder="Program..." onChange={e => handleFilterChange('program', e.target.value)} />
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Error: {error}</div>}
      <div className="card">
        <DataTable data={students} columns={columns} loading={loading} onRowClick={row => navigate(`/students/${row.id}`)} emptyMessage="No students found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={!!editingStudent} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} disabled={!!editingStudent} />
              </div>
              <div className="form-group">
                <label className="form-label required">Program</label>
                <input className="form-input" value={form.program} onChange={e => setForm({ ...form, program: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input className="form-input" value={form.emergency_contact_name} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input className="form-input" value={form.emergency_contact_phone} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.first_name || !form.last_name || !form.email || !form.date_of_birth || !form.program}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}