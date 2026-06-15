import { useState, useEffect } from 'react';
import { list_courses, create_course, update_course, delete_course, list_programs, list_users } from '../api-client';
import type { CourseResponse, CourseCreate, CourseListParams, ProgramResponse, UserResponse } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const [data, setData] = useState<CourseResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [instructors, setInstructors] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreate>({ name: '', code: '', program_id: '', status: 'scheduled' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => { setLoading(true); try { const [res, p, i] = await Promise.all([list_courses(filters), list_programs({ page_size: 100 }), list_users({ role: 'instructor', page_size: 100 })]); setData(res.items); setTotal(res.total); setTotalPages(res.total_pages); setPrograms(p.items); setInstructors(i.items); } catch (e) { setToast((e as Error).message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ name: '', code: '', program_id: programs[0]?.id || '', status: 'scheduled' }); setModalOpen(true); };
  const handleEdit = (item: CourseResponse) => { setEditItem(item); setForm({ name: item.name, code: item.code, program_id: item.program_id, instructor_id: item.instructor_id || undefined, description: item.description || undefined, credits: item.credits || undefined, start_date: item.start_date || undefined, end_date: item.end_date || undefined, status: item.status }); setModalOpen(true); };
  const handleDelete = async (item: CourseResponse) => { if (window.confirm(`Delete ${item.name}?`)) { try { await delete_course(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_course(editItem.id, form); } else { await create_course(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<CourseResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'program_name', header: 'Program' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'in_progress' ? 'yellow' : v === 'completed' ? 'green' : v === 'cancelled' ? 'red' : 'blue'}`}>{String(v)}</span> },
    { key: 'session_count', header: 'Sessions' },
    { key: 'start_date', header: 'Start', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'end_date', header: 'End', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Courses</h1><p className="page-subtitle">Manage courses</p></div><button className="btn btn-primary" onClick={handleCreate}><svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add Course</button></div>
      <div className="filters-bar">
        <div className="filter-group search-input"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg><input className="input" placeholder="Search courses..." value={filters.search || ''} onChange={e => setFilters({...filters, search: e.target.value, page: 1})} /></div>
        <div className="filter-group"><label className="filter-label">Program</label><select className="select" value={filters.program_id || ''} onChange={e => setFilters({...filters, program_id: e.target.value || undefined, page: 1})}><option value="">All</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Instructor</label><select className="select" value={filters.instructor_id || ''} onChange={e => setFilters({...filters, instructor_id: e.target.value || undefined, page: 1})}><option value="">All</option>{instructors.map(i => <option key={i.id} value={i.id}>{i.full_name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="select" value={filters.status || ''} onChange={e => setFilters({...filters, status: e.target.value as CourseListParams['status'] || undefined, page: 1})}><option value="">All</option>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm btn-icon" onClick={() => handleEdit(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button><button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></>)} />
      <div className="pagination"><span className="pagination-info">Showing {data.length} of {total}</span><div className="pagination-btns"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({...filters, page: (filters.page || 1) - 1})}>Previous</button><button className="pagination-btn active">{filters.page}</button><button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({...filters, page: (filters.page || 1) + 1})}>Next</button></div></div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Course' : 'Add Course'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
          <div className="modal-body">
            <div className="form-row"><div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div><div className="form-group"><label className="form-label required">Code</label><input className="form-input" value={form.code} onChange={e => setForm({...form, code: e.target.value})} disabled={!!editItem} /></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label required">Program</label><select className="form-select" value={form.program_id} onChange={e => setForm({...form, program_id: e.target.value})}>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div><div className="form-group"><label className="form-label">Instructor</label><select className="form-select" value={form.instructor_id || ''} onChange={e => setForm({...form, instructor_id: e.target.value || undefined})}><option value="">None</option>{instructors.map(i => <option key={i.id} value={i.id}>{i.full_name}</option>)}</select></div></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} /></div>
            <div className="form-row"><div className="form-group"><label className="form-label">Credits</label><input className="form-input" type="number" value={form.credits || ''} onChange={e => setForm({...form, credits: Number(e.target.value) || undefined})} /></div><div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value as CourseCreate['status']})}>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label">Start Date</label><input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm({...form, start_date: e.target.value || undefined})} /></div><div className="form-group"><label className="form-label">End Date</label><input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm({...form, end_date: e.target.value || undefined})} /></div></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}