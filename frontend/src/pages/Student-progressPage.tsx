import { useEffect, useState } from 'react';
import { list_student_progress, create_student_progress, update_student_progress, delete_student_progress, list_students, list_orientation_modules } from '../api-client';
import type { StudentProgressResponse, StudentProgressCreate, StudentProgressUpdate, StudentProgressListParams, ProgressStatus, StudentResponse, OrientationModuleResponse } from '../types';
import { PROGRESS_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentProgressPage() {
  const [progress, setProgress] = useState<StudentProgressResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [modules, setModules] = useState<OrientationModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentProgressListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editProgress, setEditProgress] = useState<StudentProgressResponse | null>(null);
  const [form, setForm] = useState<StudentProgressCreate>({ student_id: '', module_id: '', status: 'not_started', video_watch_percentage: 0 });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [s, m] = await Promise.all([
          list_students({ page_size: 100 }),
          list_orientation_modules({ page_size: 100 })
        ]);
        setStudents(s.items);
        setModules(m.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadRefs();
  }, []);

  const loadData = async (params: StudentProgressListParams) => {
    setLoading(true);
    try {
      const res = await list_student_progress(params);
      setProgress(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const getStudentName = (id: string) => {
    const s = students.find(st => st.id === id);
    return s ? `${s.first_name} ${s.last_name}` : id.slice(0, 8) + '...';
  };

  const getModuleTitle = (id: string) => {
    const m = modules.find(mod => mod.id === id);
    return m ? m.title : id.slice(0, 8) + '...';
  };

  const openCreate = () => {
    setEditProgress(null);
    setForm({ student_id: '', module_id: '', status: 'not_started', video_watch_percentage: 0 });
    setShowModal(true);
  };

  const openEdit = (p: StudentProgressResponse) => {
    setEditProgress(p);
    setForm({
      student_id: p.student_id,
      module_id: p.module_id,
      status: p.status,
      quiz_score: p.quiz_score,
      video_watch_percentage: p.video_watch_percentage
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editProgress) {
        const updateData: StudentProgressUpdate = {
          status: form.status,
          quiz_score: form.quiz_score,
          video_watch_percentage: form.video_watch_percentage
        };
        await update_student_progress(editProgress.id, updateData);
        setToast('Progress updated');
      } else {
        await create_student_progress(form);
        setToast('Progress created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this progress record?')) return;
    try {
      await delete_student_progress(id);
      setToast('Progress deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<StudentProgressResponse>[] = [
    { key: 'module_id', header: 'Module', render: v => getModuleTitle(String(v)) },
    { key: 'student_id', header: 'Student', render: v => getStudentName(String(v)) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'quiz_score', header: 'Quiz Score', render: v => v !== null ? `${v}%` : '-' },
    { key: 'video_watch_percentage', header: 'Video Progress', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span style={{ fontSize: '0.75rem' }}>{v}%</span>
      </div>
    )},
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Progress</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Progress</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProgressStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {PROGRESS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<StudentProgressResponse> data={progress} columns={columns} keyField="id" />
            {total > 0 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= Math.ceil(total / 20)} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProgress ? 'Edit Progress' : 'Add Progress'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editProgress && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Student</label>
                    <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                      <option value="">Select Student</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Module</label>
                    <select className="form-select" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })}>
                      <option value="">Select Module</option>
                      {modules.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={e => setForm({ ...form, status: e.target.value as ProgressStatus })}>
                  {PROGRESS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quiz Score (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.quiz_score ?? ''} onChange={e => setForm({ ...form, quiz_score: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Video Watch Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.video_watch_percentage ?? 0} onChange={e => setForm({ ...form, video_watch_percentage: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}