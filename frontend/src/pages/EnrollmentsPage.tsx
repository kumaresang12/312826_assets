import { useState, useEffect } from 'react';
import { list_enrollments, create_enrollment, update_enrollment, delete_enrollment, update_enrollment_status, list_students, list_programs, list_terms } from '../api-client';
import type { EnrollmentResponse, EnrollmentCreateRequest, EnrollmentListParams, StudentResponse, ProgramResponse, TermResponse } from '../types';
import { ENROLLMENT_STATUS_OPTIONS, ENROLLMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [terms, setTerms] = useState<TermResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EnrollmentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<EnrollmentResponse | null>(null);
  const [form, setForm] = useState<EnrollmentCreateRequest>({ student_id: '', program_id: '', term_id: '', enrollment_type: 'full_time' });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, s, p, t] = await Promise.all([
        list_enrollments(filters),
        list_students({ page_size: 100 }),
        list_programs({ page_size: 100 }),
        list_terms({ page_size: 50 })
      ]);
      setEnrollments(res.items);
      setMeta(res.meta);
      setStudents(s.items);
      setPrograms(p.items);
      setTerms(t.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try { await create_enrollment(form); setModalOpen(false); setToast('Enrollment created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { await update_enrollment(editItem.id, form); setModalOpen(false); setToast('Enrollment updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this enrollment?')) return;
    try { await delete_enrollment(id); setToast('Enrollment deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: EnrollmentResponse['status']) => {
    try { await update_enrollment_status(id, { status }); setToast('Status updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: EnrollmentResponse) => {
    setEditItem(item);
    setForm({ student_id: item.student_id, program_id: item.program_id, term_id: item.term_id, enrollment_type: item.enrollment_type, expected_graduation: item.expected_graduation || '', notes: item.notes || '' });
    setModalOpen(true);
  };
  const columns: Column<EnrollmentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'student_name', header: 'Student' },
    { key: 'program_name', header: 'Program' },
    { key: 'term_name', header: 'Term' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="form-select" value={String(v)} onChange={e => handleStatusChange(row.id, e.target.value as EnrollmentResponse['status'])} style={{ minWidth: '140px' }}>
        {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'enrollment_type', header: 'Type', render: v => <span className="status-badge">{String(v)}</span> },
    { key: 'has_active_holds', header: 'Holds', render: v => v ? <span className="status-badge status-active">⚠️ Yes</span> : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Enrollments</h1><p className="page-subtitle">Manage student program enrollments</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ student_id: '', program_id: '', term_id: '', enrollment_type: 'full_time' }); setModalOpen(true); }}>+ Add Enrollment</button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as EnrollmentListParams['status'], page: 1 })}>
            <option value="">All Status</option>
            {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="form-select" value={filters.program_id || ''} onChange={e => setFilters({ ...filters, program_id: e.target.value, page: 1 })}>
            <option value="">All Programs</option>
            {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="form-select" value={filters.term_id || ''} onChange={e => setFilters({ ...filters, term_id: e.target.value, page: 1 })}>
            <option value="">All Terms</option>
            {terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <DataTable data={enrollments} columns={columns} loading={loading} emptyMessage="No enrollments found." />
        <div className="pagination">
          <div className="pagination-info">Showing {enrollments.length} of {meta.total_items}</div>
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
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Add'} Enrollment</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Student *</label>
                <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select Student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_number})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Program *</label>
                  <select className="form-select" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })} disabled={!!editItem}>
                    <option value="">Select Program</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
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
                <div className="form-group"><label className="form-label">Type *</label>
                  <select className="form-select" value={form.enrollment_type} onChange={e => setForm({ ...form, enrollment_type: e.target.value as EnrollmentCreateRequest['enrollment_type'] })}>
                    {ENROLLMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Expected Graduation</label><input className="form-input" type="date" value={form.expected_graduation || ''} onChange={e => setForm({ ...form, expected_graduation: e.target.value })} /></div>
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