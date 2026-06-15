import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreate, CourseUpdate, CourseListParams } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', archived: 'pill-orange' };
function CoursesPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<CourseResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreate>({ name: '', course_code: '', start_date: '', end_date: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: search || undefined, status: (status as CourseListParams['status']) || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [search, status]);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_courses(filters);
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
    setForm({ name: '', course_code: '', start_date: '', end_date: '', status: 'active' });
    setModalOpen(true);
  };
  const openEdit = (item: CourseResponse) => {
    setEditItem(item);
    setForm({ name: item.name, course_code: item.course_code, description: item.description, instructor_name: item.instructor_name, start_date: item.start_date, end_date: item.end_date, schedule: item.schedule, room: item.room, capacity: item.capacity, status: item.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_course(editItem.id, form as CourseUpdate);
        setData(d => d.map(x => x.id === updated.id ? updated : x));
        showToast('Course updated', 'success');
      } else {
        const created = await create_course(form);
        setData(d => [created, ...d]);
        showToast('Course created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await delete_course(id);
      setData(d => d.filter(x => x.id !== id));
      showToast('Course deleted', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'schedule', header: 'Schedule', render: v => v || '-' },
    { key: 'room', header: 'Room', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass[v as string] || 'pill-gray'}`}>{String(v)}</span> },
    { key: 'start_date', header: 'Start', render: v => String(v).slice(0, 10) },
    { key: 'end_date', header: 'End', render: v => String(v).slice(0, 10) },
    { key: 'enrolled_count', header: 'Enrolled', render: v => v ?? '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => navigate(`/courses/${row.id}`)} title="View">👁️</button>
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input className="form-input" placeholder="Name or code..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} keyExtractor={r => r.id} loading={loading} emptyMessage="No courses found" emptyAction={<button className="btn btn-primary" onClick={openCreate}>Add your first course</button>} />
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
              <h3 className="modal-title">{editItem ? 'Edit Course' : 'Add Course'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Code *</label><input className="form-input" value={form.course_code} onChange={e => setForm({ ...form, course_code: e.target.value })} disabled={!!editItem} /></div>
              </div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Instructor</label><input className="form-input" value={form.instructor_name || ''} onChange={e => setForm({ ...form, instructor_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Room</label><input className="form-input" value={form.room || ''} onChange={e => setForm({ ...form, room: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date *</label><input className="form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">End Date *</label><input className="form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Schedule</label><input className="form-input" placeholder="e.g. Mon/Wed 9-11am" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Capacity</label><input className="form-input" type="number" value={form.capacity || ''} onChange={e => setForm({ ...form, capacity: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as CourseCreate['status'] })}>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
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
export default CoursesPage;