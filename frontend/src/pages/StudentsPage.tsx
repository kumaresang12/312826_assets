import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';

function getStatusPill(status: StudentStatus) {
  const colors: Record<StudentStatus, string> = { active: 'green', inactive: 'gray', graduated: 'blue', withdrawn: 'red' };
  return <span className={`pill pill-${colors[status]}`}>{status}</span>;
}

function getAttendanceBadge(pct: number | null) {
  if (pct === null) return '-';
  const color = pct >= 90 ? 'green' : pct >= 75 ? 'yellow' : 'red';
  return <span className={`pill pill-${color}`}>{pct.toFixed(1)}%</span>;
}

export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentCreateRequest>({ student_id_number: '', first_name: '', last_name: '', email: '', date_of_birth: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(filters); }, [filters, loadData]);

  const showToast = (msg: string, type: string) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (v: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    setSearchTimeout(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300));
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_student(form);
      showToast('Student created', 'success');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!editStudent) return;
    setSaving(true);
    try {
      const updateData: StudentUpdateRequest = {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        date_of_birth: form.date_of_birth,
        status: form.status,
        program: form.program,
        major: form.major,
        emergency_contact_name: form.emergency_contact_name,
        emergency_contact_phone: form.emergency_contact_phone
      };
      await update_student(editStudent.id, updateData);
      showToast('Student updated', 'success');
      setShowModal(false);
      setEditStudent(null);
      resetForm();
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id);
      showToast('Student deleted', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };

  const openEdit = (s: StudentResponse) => {
    setEditStudent(s);
    setForm({
      student_id_number: s.student_id_number,
      first_name: s.first_name,
      last_name: s.last_name,
      email: s.email,
      phone: s.phone,
      date_of_birth: s.date_of_birth,
      status: s.status,
      program: s.program,
      major: s.major,
      emergency_contact_name: s.emergency_contact_name,
      emergency_contact_phone: s.emergency_contact_phone
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({ student_id_number: '', first_name: '', last_name: '', email: '', date_of_birth: '', status: 'active' });
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id_number', header: 'ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (_, r) => getStatusPill(r.status) },
    { key: 'attendance_percentage', header: 'Attendance', render: (_, r) => getAttendanceBadge(r.attendance_percentage) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn btn-secondary btn-icon" onClick={e => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="btn btn-danger btn-icon" onClick={e => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Students</h2>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditStudent(null); setShowModal(true); }}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name, email, ID..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as StudentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <input className="input" placeholder="Filter by program" value={filters.program || ''} onChange={e => setFilters(f => ({ ...f, program: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable data={students} columns={columns} loading={loading} onRowClick={r => navigate(`/students/${r.id}`)} keyExtractor={r => r.id} />
        {!loading && students.length > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {students.length} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span style={{ padding: '0 12px', color: 'var(--text-muted)' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Student ID <span className="required">*</span></label>
                  <input className="input" value={form.student_id_number} onChange={e => setForm(f => ({ ...f, student_id_number: e.target.value }))} disabled={!!editStudent} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="input" type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <input className="input" value={form.program || ''} onChange={e => setForm(f => ({ ...f, program: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Major</label>
                  <input className="input" value={form.major || ''} onChange={e => setForm(f => ({ ...f, major: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact</label>
                  <input className="input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} placeholder="Name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Phone</label>
                  <input className="input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} placeholder="Phone" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editStudent ? handleUpdate : handleCreate} disabled={saving || !form.student_id_number || !form.first_name || !form.last_name || !form.email || !form.date_of_birth}>
                {saving ? 'Saving...' : editStudent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}