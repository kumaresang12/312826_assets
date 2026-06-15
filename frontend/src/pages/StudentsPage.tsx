import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', graduated: 'pill-blue', suspended: 'pill-red' };
function StudentsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [program, setProgram] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', email: '', date_of_birth: '', program: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: search || undefined, status: (status as StudentListParams['status']) || undefined, program: program || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [search, status, program]);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_students(filters);
        setData(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', email: '', date_of_birth: '', program: '', status: 'active' });
    setModalOpen(true);
  };
  const openEdit = (item: StudentResponse) => {
    setEditItem(item);
    setForm({ first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone, date_of_birth: item.date_of_birth, program: item.program, enrollment_date: item.enrollment_date, address: item.address, emergency_contact_name: item.emergency_contact_name, emergency_contact_phone: item.emergency_contact_phone, status: item.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_student(editItem.id, form as StudentUpdate);
        setData(d => d.map(x => x.id === updated.id ? updated : x));
        showToast('Student updated', 'success');
      } else {
        const created = await create_student(form);
        setData(d => [created, ...d]);
        showToast('Student created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id);
      setData(d => d.filter(x => x.id !== id));
      showToast('Student deleted', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass[v as string] || 'pill-gray'}`}>{String(v)}</span> },
    { key: 'enrollment_date', header: 'Enrolled', render: v => v ? String(v).slice(0, 10) : '-' },
    { key: 'attendance_rate', header: 'Attendance', render: v => v !== undefined ? `${((v as number) * 100).toFixed(1)}%` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => navigate(`/students/${row.id}`)} title="View">👁️</button>
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input className="form-input" placeholder="Name or ID..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Program</label>
          <input className="form-input" placeholder="Filter by program..." value={program} onChange={e => setProgram(e.target.value)} />
        </div>
      </div>
      <DataTable data={data} columns={columns} keyExtractor={r => r.id} loading={loading} emptyMessage="No students found" emptyAction={<button className="btn btn-primary" onClick={openCreate}>Add your first student</button>} />
      <div className="pagination">
        <span className="pagination-info">Showing {data.length} of {total}</span>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span style={{ padding: '8px 12px' }}>Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name *</label><input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name *</label><input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth *</label><input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Enrollment Date</label><input className="form-input" type="date" value={form.enrollment_date || ''} onChange={e => setForm({ ...form, enrollment_date: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Program *</label><input className="form-input" value={form.program} onChange={e => setForm({ ...form, program: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as StudentCreate['status'] })}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Address</label><textarea className="form-input form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} /></div></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Emergency Contact</label><input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Phone</label><input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default StudentsPage;