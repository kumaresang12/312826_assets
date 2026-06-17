import { useState, useEffect } from 'react';
import { list_registrations, create_registration, update_registration, delete_registration, list_students, list_exams } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { REGISTRATION_STATUS_OPTIONS } from '../types';
import type { RegistrationResponse, RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationListParams, StudentResponse, ExamResponse } from '../types';
export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [exams, setExams] = useState<ExamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<RegistrationListParams>({ status: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<RegistrationResponse | null>(null);
  const [form, setForm] = useState<RegistrationCreateRequest>({ student_id: '', exam_id: '' });
  const [editForm, setEditForm] = useState<RegistrationUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: RegistrationListParams) => {
    setLoading(true);
    try {
      const res = await list_registrations(params);
      setRegistrations(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDropdowns = async () => {
    try {
      const [studentsRes, examsRes] = await Promise.all([
        list_students({ page_size: 100 }),
        list_exams({ status: 'published', page_size: 100 }),
      ]);
      setStudents(studentsRes.items);
      setExams(examsRes.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof RegistrationListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val, page: 1 }));
  };
  const handlePageChange = (p: number) => setFilters(f => ({ ...f, page: p }));
  const handleCreate = async () => {
    try {
      await create_registration(form);
      setToast('Registration created successfully');
      setShowModal(false);
      setForm({ student_id: '', exam_id: '' });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleEdit = (item: RegistrationResponse) => {
    setEditItem(item);
    setEditForm({ status: item.status, notes: item.notes || '' });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_registration(editItem.id, editForm);
      setToast('Registration updated successfully');
      setEditItem(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this registration?')) return;
    try {
      await delete_registration(id);
      setToast('Registration cancelled successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<RegistrationResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'student_name', header: 'Student' },
    { key: 'exam_code', header: 'Exam Code' },
    { key: 'exam_title', header: 'Exam' },
    { key: 'exam_date', header: 'Exam Date', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'registration_date', header: 'Registered', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registrations</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Registration</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {REGISTRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<RegistrationResponse> data={registrations} columns={columns} keyField="id" loading={loading} emptyMessage="No registrations found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (p > totalPages) return null;
              return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
            })}
            <button className="page-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Registration</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student <span className="required">*</span></label>
                <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.student_number} - {s.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Exam <span className="required">*</span></label>
                <select className="form-select" value={form.exam_id} onChange={e => setForm({ ...form, exam_id: e.target.value })}>
                  <option value="">Select exam...</option>
                  {exams.map(e => <option key={e.id} value={e.id}>{e.exam_code} - {e.title}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Registration</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>
                  {REGISTRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}