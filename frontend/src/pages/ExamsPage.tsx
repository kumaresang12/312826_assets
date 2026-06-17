import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_exams, create_exam, update_exam, delete_exam } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { EXAM_STATUS_OPTIONS } from '../types';
import type { ExamResponse, ExamCreateRequest, ExamUpdateRequest, ExamListParams } from '../types';
export default function ExamsPage() {
  const [searchParams] = useSearchParams();
  const [exams, setExams] = useState<ExamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ExamListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ExamResponse | null>(null);
  const [form, setForm] = useState<ExamCreateRequest>({ title: '', exam_code: '', exam_date: '', duration_minutes: 60, max_score: 100 });
  const [editForm, setEditForm] = useState<ExamUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ExamListParams) => {
    setLoading(true);
    try {
      const res = await list_exams(params);
      setExams(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ExamListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val, page: 1 }));
  };
  const handlePageChange = (p: number) => setFilters(f => ({ ...f, page: p }));
  const handleCreate = async () => {
    try {
      const data: ExamCreateRequest = {
        ...form,
        eligible_programs: form.eligible_programs && typeof form.eligible_programs === 'string'
          ? (form.eligible_programs as string).split(',').map(s => s.trim()).filter(Boolean)
          : form.eligible_programs,
      };
      await create_exam(data);
      setToast('Exam created successfully');
      setShowModal(false);
      setForm({ title: '', exam_code: '', exam_date: '', duration_minutes: 60, max_score: 100 });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleEdit = (item: ExamResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description || '',
      exam_date: item.exam_date.slice(0, 16),
      duration_minutes: item.duration_minutes,
      max_score: item.max_score,
      passing_score: item.passing_score || undefined,
      location: item.location || '',
      eligible_programs: item.eligible_programs,
      status: item.status,
    });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const data: ExamUpdateRequest = {
        ...editForm,
        eligible_programs: editForm.eligible_programs && typeof editForm.eligible_programs === 'string'
          ? (editForm.eligible_programs as string).split(',').map(s => s.trim()).filter(Boolean)
          : editForm.eligible_programs,
      };
      await update_exam(editItem.id, data);
      setToast('Exam updated successfully');
      setEditItem(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this exam?')) return;
    try {
      await delete_exam(id);
      setToast('Exam deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<ExamResponse>[] = [
    { key: 'exam_code', header: 'Code' },
    { key: 'title', header: 'Title' },
    { key: 'exam_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'duration_minutes', header: 'Duration', render: (v) => `${v} min` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'registered_count', header: 'Registered' },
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
        <h1 className="page-title">Exams</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Exam</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by title or code..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {EXAM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<ExamResponse> data={exams} columns={columns} keyField="id" loading={loading} emptyMessage="No exams found" />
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
              <h2 className="modal-title">Add Exam</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Exam Code <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.exam_code} onChange={e => setForm({ ...form, exam_code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Exam Date <span className="required">*</span></label>
                <input type="datetime-local" className="form-input" value={form.exam_date} onChange={e => setForm({ ...form, exam_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Score <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.max_score} onChange={e => setForm({ ...form, max_score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Passing Score</label>
                <input type="number" className="form-input" value={form.passing_score || ''} onChange={e => setForm({ ...form, passing_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input type="text" className="form-input" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Eligible Programs (comma-separated)</label>
                <input type="text" className="form-input" value={Array.isArray(form.eligible_programs) ? form.eligible_programs.join(', ') : ''} onChange={e => setForm({ ...form, eligible_programs: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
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
              <h2 className="modal-title">Edit Exam</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Exam Date <span className="required">*</span></label>
                <input type="datetime-local" className="form-input" value={editForm.exam_date || ''} onChange={e => setEditForm({ ...editForm, exam_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) <span className="required">*</span></label>
                <input type="number" className="form-input" value={editForm.duration_minutes || ''} onChange={e => setEditForm({ ...editForm, duration_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Score <span className="required">*</span></label>
                <input type="number" className="form-input" value={editForm.max_score || ''} onChange={e => setEditForm({ ...editForm, max_score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Passing Score</label>
                <input type="number" className="form-input" value={editForm.passing_score || ''} onChange={e => setEditForm({ ...editForm, passing_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input type="text" className="form-input" value={editForm.location || ''} onChange={e => setEditForm({ ...editForm, location: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Eligible Programs (comma-separated)</label>
                <input type="text" className="form-input" value={Array.isArray(editForm.eligible_programs) ? editForm.eligible_programs.join(', ') : ''} onChange={e => setEditForm({ ...editForm, eligible_programs: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>
                  {EXAM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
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