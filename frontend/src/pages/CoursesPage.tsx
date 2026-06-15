import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_courses, get_course, create_course, update_course, delete_course, get_terms, get_departments } from '../api-client';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, TermResponse, DepartmentResponse } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function CoursesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<CourseResponse[]>([]);
  const [terms, setTerms] = useState<TermResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [selected, setSelected] = useState<CourseResponse | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<CourseCreateRequest>({ course_code: '', course_name: '', term_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [res, termsRes, deptsRes] = await Promise.all([get_courses(filters), get_terms({}), get_departments({})]);
        setItems(res.items);
        setMeta(res.meta);
        setTerms(termsRes.items);
        setDepartments(deptsRes.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  useEffect(() => {
    if (id) {
      get_course(id).then(setSelected).catch(e => setToast((e as Error).message));
    } else { setSelected(null); }
  }, [id]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_course(form);
      setModal(null);
      setFilters({ ...filters });
      setToast('Course created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data: CourseUpdateRequest = { course_name: form.course_name, description: form.description, department_id: form.department_id, location: form.location, schedule: form.schedule };
      await update_course(selected.id, data);
      setModal(null);
      setFilters({ ...filters });
      setToast('Course updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (item: CourseResponse) => {
    if (!window.confirm(`Delete ${item.course_name}?`)) return;
    try {
      await delete_course(item.id);
      setFilters({ ...filters });
      setToast('Course deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: CourseResponse) => {
    setSelected(item);
    setForm({ course_code: item.course_code, course_name: item.course_name, term_id: item.term_id, description: item.description, department_id: item.department_id, location: item.location, schedule: item.schedule });
    setModal('edit');
  };
  const columns = [
    { key: 'course_code' as keyof CourseResponse, header: 'Code', render: (v: unknown) => <span className="badge badge-neutral">{String(v)}</span> },
    { key: 'course_name' as keyof CourseResponse, header: 'Name' },
    { key: 'term_name' as keyof CourseResponse, header: 'Term' },
    { key: 'instructor_name' as keyof CourseResponse, header: 'Instructor' },
    { key: 'current_enrollment' as keyof CourseResponse, header: 'Enrollment', render: (_: unknown, row: CourseResponse) => `${row.current_enrollment}${row.max_enrollment ? '/' + row.max_enrollment : ''}` },
    { key: 'attendance_rate' as keyof CourseResponse, header: 'Attendance', render: (v: unknown) => v !== null ? <span className="badge badge-info">{Number(v).toFixed(1)}%</span> : '-' },
    { key: 'status' as keyof CourseResponse, header: 'Status', render: (v: unknown) => <span className={`badge ${v === 'active' ? 'badge-success' : 'badge-neutral'}`}>{String(v)}</span> },
    { key: 'id' as keyof CourseResponse, header: 'Actions', render: (_: unknown, row: CourseResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/courses/${row.id}`); }}>View</button>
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
            <h1 className="page-title">{selected.course_name}</h1>
            <p className="page-subtitle">{selected.course_code} • {selected.term_name}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/courses')}>Back</button>
            <button className="btn btn-secondary" onClick={() => navigate(`/courses/${selected.id}/roster`)}>Roster</button>
            <button className="btn btn-secondary" onClick={() => navigate(`/courses/${selected.id}/sessions`)}>Sessions</button>
            <button className="btn btn-primary" onClick={() => openEdit(selected)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${selected.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>{selected.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Instructor</div><div className="detail-value">{selected.instructor_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{selected.department_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Credits</div><div className="detail-value">{selected.credits || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Enrollment</div><div className="detail-value">{selected.current_enrollment}{selected.max_enrollment ? '/' + selected.max_enrollment : ''}</div></div>
            <div className="detail-item"><div className="detail-label">Attendance Rate</div><div className="detail-value">{selected.attendance_rate !== null ? `${selected.attendance_rate.toFixed(1)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Location</div><div className="detail-value">{selected.location || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Schedule</div><div className="detail-value">{selected.schedule || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{selected.description || '-'}</div></div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">Manage courses and class schedules</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ course_code: '', course_name: '', term_id: terms[0]?.id || '' }); setModal('create'); }}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or code..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Term</label>
          <select className="select" value={filters.term_id || ''} onChange={e => setFilters({ ...filters, term_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Terms</option>
            {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as CourseListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : <DataTable data={items} columns={columns} emptyMessage="No courses found" />}
        {meta.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {meta.page} of {meta.total_pages}</div>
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
              <h2 className="modal-title">{modal === 'create' ? 'Add Course' : 'Edit Course'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Course Code</label>
              <input className="form-input" value={form.course_code} onChange={e => setForm({ ...form, course_code: e.target.value })} disabled={modal === 'edit'} />
            </div>
            <div className="form-group">
              <label className="form-label required">Course Name</label>
              <input className="form-input" value={form.course_name} onChange={e => setForm({ ...form, course_name: e.target.value })} />
            </div>
            {modal === 'create' && (
              <div className="form-group">
                <label className="form-label required">Term</label>
                <select className="form-select" value={form.term_id} onChange={e => setForm({ ...form, term_id: e.target.value })}>
                  <option value="">Select Term</option>
                  {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-select" value={form.department_id || ''} onChange={e => setForm({ ...form, department_id: e.target.value || null })}>
                <option value="">None</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-input" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value || null })} />
            </div>
            <div className="form-group">
              <label className="form-label">Schedule</label>
              <input className="form-input" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value || null })} placeholder="MWF 9:00-10:00" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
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