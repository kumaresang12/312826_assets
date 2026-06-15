import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course, list_departments, list_users } from '../api-client';
import type { Course, CourseCreate, CourseUpdate, Department, User } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [faculty, setFaculty] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState(searchParams.get('department_id') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [termFilter, setTermFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseCreate>({ course_code: '', name: '', department_id: '', faculty_id: '', term: '', start_date: '', end_date: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{type:'success'|'error',msg:string}|null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [c, d, f] = await Promise.all([
        list_courses({ search: search || undefined, department_id: deptFilter || undefined, status: statusFilter as CourseCreate['status'] || undefined, term: termFilter || undefined, page, page_size: 20 }),
        list_departments({ page_size: 100 }),
        list_users({ role: 'faculty', page_size: 100 })
      ]);
      setCourses(c.items);
      setTotal(c.total);
      setDepartments(d.items);
      setFaculty(f.items);
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setLoading(false);
  };
  useEffect(() => { loadData(); }, [search, deptFilter, statusFilter, termFilter, page]);
  const openCreate = () => { setEditCourse(null); setForm({ course_code: '', name: '', department_id: '', faculty_id: '', term: '', start_date: '', end_date: '', status: 'active' }); setModalOpen(true); };
  const openEdit = (c: Course) => { setEditCourse(c); setForm({ course_code: c.course_code, name: c.name, department_id: c.department_id, faculty_id: c.faculty_id, term: c.term, start_date: c.start_date, end_date: c.end_date, status: c.status, description: c.description, schedule: c.schedule, location: c.location, max_enrollment: c.max_enrollment, attendance_policy: c.attendance_policy }); setModalOpen(true); };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editCourse) { await update_course(editCourse.id, form as CourseUpdate); setToast({type:'success',msg:'Course updated'}); }
      else { await create_course(form); setToast({type:'success',msg:'Course created'}); }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setSaving(false);
  };
  const handleDelete = async (c: Course) => {
    if (!window.confirm(`Delete course ${c.name}?`)) return;
    try { await delete_course(c.id); setToast({type:'success',msg:'Course deleted'}); loadData(); }
    catch (e) { setToast({type:'error',msg:(e as Error).message}); }
  };
  const columns = [
    { key: 'course_code' as keyof Course, header: 'Code' },
    { key: 'name' as keyof Course, header: 'Name', render: (v: unknown) => <span className="table-cell-primary">{String(v)}</span> },
    { key: 'department_id' as keyof Course, header: 'Department', render: (v: unknown) => departments.find(d => d.id === v)?.name || '-' },
    { key: 'faculty_id' as keyof Course, header: 'Faculty', render: (v: unknown) => { const f = faculty.find(x => x.id === v); return f ? `${f.first_name} ${f.last_name}` : '-'; } },
    { key: 'term' as keyof Course, header: 'Term' },
    { key: 'status' as keyof Course, header: 'Status', render: (v: unknown) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'current_enrollment' as keyof Course, header: 'Enrolled' },
    { key: 'id' as keyof Course, header: 'Actions', render: (_: unknown, r: Course) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Courses</h1><p className="page-subtitle">Manage courses and sections</p></div>
        <button className="btn btn-primary" onClick={openCreate}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search courses..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Department</label><select className="input" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}><option value="">All Departments</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">All Statuses</option>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Term</label><input className="input" placeholder="e.g. Fall 2024" value={termFilter} onChange={e => setTermFilter(e.target.value)} /></div>
      </div>
      <div className="card">
        <DataTable data={courses} columns={columns} loading={loading} onRowClick={r => navigate(`/courses/${r.id}`)} emptyMessage="No courses found." />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {(page-1)*20+1}-{Math.min(page*20,total)} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>&lt;</button>
              <button className="pagination-btn active">{page}</button>
              <button className="pagination-btn" disabled={page*20>=total} onClick={() => setPage(p=>p+1)}>&gt;</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editCourse ? 'Edit Course' : 'Add Course'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Course Code <span className="required">*</span></label><input className="form-input" value={form.course_code} onChange={e => setForm({...form, course_code: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value || null})} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Department <span className="required">*</span></label><select className="form-input" value={form.department_id} onChange={e => setForm({...form, department_id: e.target.value})}><option value="">Select Department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Faculty <span className="required">*</span></label><select className="form-input" value={form.faculty_id} onChange={e => setForm({...form, faculty_id: e.target.value})}><option value="">Select Faculty</option>{faculty.map(f => <option key={f.id} value={f.id}>{f.first_name} {f.last_name}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Term <span className="required">*</span></label><input className="form-input" value={form.term} onChange={e => setForm({...form, term: e.target.value})} placeholder="e.g. Fall 2024" /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value as CourseCreate['status']})}>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date <span className="required">*</span></label><input type="date" className="form-input" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">End Date <span className="required">*</span></label><input type="date" className="form-input" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Schedule</label><input className="form-input" value={form.schedule || ''} onChange={e => setForm({...form, schedule: e.target.value || null})} placeholder="e.g. MWF 9:00-10:00" /></div>
                <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={form.location || ''} onChange={e => setForm({...form, location: e.target.value || null})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Max Enrollment</label><input type="number" className="form-input" value={form.max_enrollment || ''} onChange={e => setForm({...form, max_enrollment: e.target.value ? Number(e.target.value) : null})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}><span className="toast-message">{toast.msg}</span></div>}
    </div>
  );
}