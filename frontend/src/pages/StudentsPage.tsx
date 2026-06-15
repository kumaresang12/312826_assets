import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_students, get_student, create_student, update_student, delete_student, get_departments } from '../api-client';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, DepartmentResponse } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function StudentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<StudentResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [selected, setSelected] = useState<StudentResponse | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<StudentCreateRequest>({ student_id_number: '', first_name: '', last_name: '', email: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [res, depts] = await Promise.all([get_students(filters), get_departments({})]);
        setItems(res.items);
        setMeta(res.meta);
        setDepartments(depts.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  useEffect(() => {
    if (id) {
      get_student(id).then(setSelected).catch(e => setToast((e as Error).message));
    } else { setSelected(null); }
  }, [id]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_student(form);
      setModal(null);
      setFilters({ ...filters });
      setToast('Student created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data: StudentUpdateRequest = { first_name: form.first_name, last_name: form.last_name, email: form.email, phone: form.phone, department_id: form.department_id, grade_level: form.grade_level };
      await update_student(selected.id, data);
      setModal(null);
      setFilters({ ...filters });
      setToast('Student updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (item: StudentResponse) => {
    if (!window.confirm(`Delete ${item.full_name}?`)) return;
    try {
      await delete_student(item.id);
      setFilters({ ...filters });
      setToast('Student deactivated');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: StudentResponse) => {
    setSelected(item);
    setForm({ student_id_number: item.student_id_number, first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone, department_id: item.department_id, grade_level: item.grade_level });
    setModal('edit');
  };
  const columns = [
    { key: 'full_name' as keyof StudentResponse, header: 'Name', render: (_: unknown, row: StudentResponse) => (
      <div className="user-cell">
        <div className="avatar">{row.first_name[0]}{row.last_name[0]}</div>
        <div className="user-info">
          <div className="user-name">{row.full_name}</div>
          <div className="user-email">{row.student_id_number}</div>
        </div>
      </div>
    )},
    { key: 'email' as keyof StudentResponse, header: 'Email' },
    { key: 'grade_level' as keyof StudentResponse, header: 'Grade' },
    { key: 'attendance_rate' as keyof StudentResponse, header: 'Attendance', render: (v: unknown) => v !== null ? <span className={`badge ${Number(v) >= 80 ? 'badge-success' : Number(v) >= 60 ? 'badge-warning' : 'badge-danger'}`}>{Number(v).toFixed(1)}%</span> : '-' },
    { key: 'at_risk' as keyof StudentResponse, header: 'At Risk', render: (v: unknown) => v ? <span className="badge badge-danger">Yes</span> : <span className="badge badge-neutral">No</span> },
    { key: 'status' as keyof StudentResponse, header: 'Status', render: (v: unknown) => <span className={`badge ${v === 'active' ? 'badge-success' : 'badge-neutral'}`}>{String(v)}</span> },
    { key: 'id' as keyof StudentResponse, header: 'Actions', render: (_: unknown, row: StudentResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>Delete</button>
      </div>
    )}
  ];
  if (selected && !modal) {
    return (
      <>
        <div className="topbar">
          <div>
            <h1 className="page-title">{selected.full_name}</h1>
            <p className="page-subtitle">{selected.student_id_number} • {selected.email}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/students')}>Back</button>
            <button className="btn btn-secondary" onClick={() => navigate(`/students/${selected.id}/attendance`)}>Attendance History</button>
            <button className="btn btn-primary" onClick={() => openEdit(selected)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${selected.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>{selected.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Grade Level</div><div className="detail-value">{selected.grade_level || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{selected.department_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Attendance Rate</div><div className="detail-value">{selected.attendance_rate !== null ? `${selected.attendance_rate.toFixed(1)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">At Risk</div><div className="detail-value">{selected.at_risk ? <span className="badge badge-danger">Yes</span> : 'No'}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{selected.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Guardian</div><div className="detail-value">{selected.guardian_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Guardian Phone</div><div className="detail-value">{selected.guardian_phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Enrollment Date</div><div className="detail-value">{selected.enrollment_date || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selected.created_at).toLocaleString()}</div></div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage student records</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ student_id_number: '', first_name: '', last_name: '', email: '' }); setModal('create'); }}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or ID..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as StudentListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">At Risk</label>
          <select className="select" value={filters.at_risk === undefined ? '' : String(filters.at_risk)} onChange={e => setFilters({ ...filters, at_risk: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
            <option value="">All</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : <DataTable data={items} columns={columns} emptyMessage="No students found" />}
        {meta.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total} total)</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>←</button>
              <button className="page-btn" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>→</button>
            </div>
          </div>
        )}
      </div>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modal === 'create' ? 'Add Student' : 'Edit Student'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Student ID</label>
              <input className="form-input" value={form.student_id_number} onChange={e => setForm({ ...form, student_id_number: e.target.value })} disabled={modal === 'edit'} />
            </div>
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
              <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-select" value={form.department_id || ''} onChange={e => setForm({ ...form, department_id: e.target.value || null })}>
                <option value="">None</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Grade Level</label>
              <input className="form-input" value={form.grade_level || ''} onChange={e => setForm({ ...form, grade_level: e.target.value || null })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === 'create' ? handleCreate : handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : modal === 'create' ? 'Create' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}