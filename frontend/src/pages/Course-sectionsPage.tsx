import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_course_sections, create_course_section, update_course_section, delete_course_section, list_courses, list_terms, list_instructors } from '../api-client';
import type { CourseSectionResponse, CourseSectionCreateRequest, CourseSectionListParams, CourseResponse, TermResponse, InstructorResponse, Schedule } from '../types';
import { SECTION_STATUS_OPTIONS, DELIVERY_MODE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CourseSectionsPage() {
  const navigate = useNavigate();
  const [sections, setSections] = useState<CourseSectionResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [terms, setTerms] = useState<TermResponse[]>([]);
  const [instructors, setInstructors] = useState<InstructorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseSectionListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CourseSectionResponse | null>(null);
  const [form, setForm] = useState<CourseSectionCreateRequest>({ course_id: '', term_id: '', section_number: '', capacity: 30 });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, c, t, i] = await Promise.all([
        list_course_sections(filters),
        list_courses({ page_size: 100 }),
        list_terms({ page_size: 50 }),
        list_instructors({ page_size: 100 })
      ]);
      setSections(res.items);
      setMeta(res.meta);
      setCourses(c.items);
      setTerms(t.items);
      setInstructors(i.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try { await create_course_section(form); setModalOpen(false); setToast('Section created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { await update_course_section(editItem.id, form); setModalOpen(false); setToast('Section updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this section?')) return;
    try { await delete_course_section(id); setToast('Section deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: CourseSectionResponse) => {
    setEditItem(item);
    setForm({ course_id: item.course_id, term_id: item.term_id, section_number: item.section_number, capacity: item.capacity, instructor_id: item.instructor_id || '', location: item.location || '', room_number: item.room_number || '', delivery_mode: item.delivery_mode, status: item.status });
    setModalOpen(true);
  };
  const formatSchedules = (schedules: Schedule[] | null): string => {
    if (!schedules || schedules.length === 0) return '—';
    return schedules.map(s => `${s.day_of_week} ${s.start_time}-${s.end_time}`).join(', ');
  };
  const columns: Column<CourseSectionResponse>[] = [
    { key: 'course_code', header: 'Course', render: (_, row) => `${row.course_code} - ${row.section_number}` },
    { key: 'course_title', header: 'Title' },
    { key: 'term_name', header: 'Term' },
    { key: 'instructor_name', header: 'Instructor', render: v => (v as string) || '—' },
    { key: 'enrolled_count', header: 'Enrolled', render: (_, row) => `${row.enrolled_count}/${row.capacity}` },
    { key: 'schedule', header: 'Schedule', render: (v) => formatSchedules(v as Schedule[] | null) },
    { key: 'status', header: 'Status', render: v => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); navigate(`/course-sections/${row.id}/roster`); }}>Roster</button>
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Course Sections</h1><p className="page-subtitle">Manage class sections</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ course_id: '', term_id: '', section_number: '', capacity: 30 }); setModalOpen(true); }}>+ Add Section</button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <select className="form-select" value={filters.term_id || ''} onChange={e => setFilters({ ...filters, term_id: e.target.value, page: 1 })}>
            <option value="">All Terms</option>
            {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as CourseSectionListParams['status'], page: 1 })}>
            <option value="">All Status</option>
            {SECTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={sections} columns={columns} loading={loading} emptyMessage="No sections found." />
        <div className="pagination">
          <div className="pagination-info">Showing {sections.length} of {meta.total_items}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={meta.page <= 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
            <span className="pagination-btn active">{meta.page}</span>
            <button className="pagination-btn" disabled={meta.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Add'} Section</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Course *</label>
                  <select className="form-select" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })} disabled={!!editItem}>
                    <option value="">Select Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.code} - {c.title}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Term *</label>
                  <select className="form-select" value={form.term_id} onChange={e => setForm({ ...form, term_id: e.target.value })} disabled={!!editItem}>
                    <option value="">Select Term</option>
                    {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Section # *</label><input className="form-input" value={form.section_number} onChange={e => setForm({ ...form, section_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Capacity *</label><input className="form-input" type="number" value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Instructor</label>
                  <select className="form-select" value={form.instructor_id || ''} onChange={e => setForm({ ...form, instructor_id: e.target.value })}>
                    <option value="">Select Instructor</option>
                    {instructors.map(i => <option key={i.id} value={i.id}>{i.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Delivery Mode</label>
                  <select className="form-select" value={form.delivery_mode || 'in_person'} onChange={e => setForm({ ...form, delivery_mode: e.target.value as CourseSectionCreateRequest['delivery_mode'] })}>
                    {DELIVERY_MODE_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Room</label><input className="form-input" value={form.room_number || ''} onChange={e => setForm({ ...form, room_number: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}