import { useState, useEffect } from 'react';
import { list_assignments, list_learners, list_courses, create_assignment, update_assignment, delete_assignment, complete_assignment } from '../api-client';
import type { Assignment, AssignmentCreate, AssignmentUpdate, AssignmentListParams, Learner, Course } from '../types';
import { ASSIGNMENT_STATUS_OPTIONS, TRIGGER_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AssignmentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [editItem, setEditItem] = useState<Assignment | null>(null);
  const [completeItem, setCompleteItem] = useState<Assignment | null>(null);
  const [form, setForm] = useState<AssignmentCreate>({ learner_id: '', course_id: '', due_date: '', trigger_type: 'manual' });
  const [editForm, setEditForm] = useState<AssignmentUpdate>({});
  const [score, setScore] = useState<number>(100);
  const loadData = async (p: AssignmentListParams) => {
    setLoading(true);
    try { const res = await list_assignments(p); setAssignments(res.items); setTotal(res.total); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { const load = async () => { try { const [l, c] = await Promise.all([list_learners({ page_size: 100 }), list_courses({ page_size: 100 })]); setLearners(l.items); setCourses(c.items); } catch {} }; load(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditItem(null); setForm({ learner_id: '', course_id: '', due_date: '', trigger_type: 'manual' }); setShowModal(true); };
  const openEdit = (item: Assignment) => { setEditItem(item); setEditForm({ status: item.status, due_date: item.due_date, progress_percent: item.progress_percent, reminder_stage: item.reminder_stage }); setShowModal(true); };
  const openComplete = (item: Assignment) => { setCompleteItem(item); setScore(100); setShowCompleteModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) { await update_assignment(editItem.id, editForm); setToast('Assignment updated'); }
      else { await create_assignment(form); setToast('Assignment created'); }
      setShowModal(false);
      loadData(filters);
    } catch (err) { setToast((err as Error).message); }
  };
  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeItem) return;
    try { await complete_assignment(completeItem.id, { score }); setToast('Assignment completed'); setShowCompleteModal(false); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this assignment?')) return;
    try { await delete_assignment(id); setToast('Assignment deleted'); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleStatusChange = async (item: Assignment, status: string) => {
    try { await update_assignment(item.id, { status: status as Assignment['status'] }); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const statusPillClass = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-blue', in_progress: 'pill-orange', completed: 'pill-green', overdue: 'pill-red', exempted: 'pill-purple' };
    return `pill ${map[s] || 'pill-gray'}`;
  };
  const columns: Column<Assignment>[] = [
    { key: 'learner_name', header: 'Learner' },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={statusPillClass(String(v))} value={String(v)} onChange={e => handleStatusChange(row, e.target.value)} style={{ border: 'none', cursor: 'pointer' }}>
        {ASSIGNMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'due_date', header: 'Due Date' },
    { key: 'progress_percent', header: 'Progress', render: v => `${v}%` },
    { key: 'days_overdue', header: 'Days Overdue', render: v => Number(v) > 0 ? <span className="text-danger">{v}</span> : '-' },
    { key: 'trigger_type', header: 'Trigger', render: v => <span className="chip">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'reminder_stage', header: 'Reminder' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assignments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Assignment</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <select className="filter-select" value={filters.learner_id || ''} onChange={e => setFilters(f => ({ ...f, learner_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Learners</option>
            {learners.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.course_id || ''} onChange={e => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Assignment['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {ASSIGNMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <label className="checkbox-label">
            <input type="checkbox" checked={filters.is_overdue || false} onChange={e => setFilters(f => ({ ...f, is_overdue: e.target.checked || undefined, page: 1 }))} />
            Overdue Only
          </label>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <p className="text-danger">{error}</p> : assignments.length === 0 ? (
          <div className="empty-state"><p>No assignments found.</p><button className="btn btn-primary" onClick={openCreate}>Add First Assignment</button></div>
        ) : (
          <>
            <DataTable data={assignments} columns={columns} keyField="id" actions={row => (
              <>
                {row.status !== 'completed' && row.status !== 'exempted' && <button className="btn btn-sm btn-success" onClick={() => openComplete(row)}>Complete</button>}
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {assignments.length} of {total}</div>
              <div className="pagination-controls">
                <select className="filter-select" value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map(n => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span>Page {filters.page}</span>
                <button className="btn btn-sm btn-secondary" disabled={assignments.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Assignment' : 'Add Assignment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              {!editItem ? (
                <>
                  <div className="form-group">
                    <label className="form-label required">Learner</label>
                    <select className="form-select" value={form.learner_id} onChange={e => setForm(f => ({ ...f, learner_id: e.target.value }))} required>
                      <option value="">Select learner...</option>
                      {learners.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Course</label>
                    <select className="form-select" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))} required>
                      <option value="">Select course...</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Due Date</label>
                    <input className="form-input" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Trigger Type</label>
                    <select className="form-select" value={form.trigger_type} onChange={e => setForm(f => ({ ...f, trigger_type: e.target.value as Assignment['trigger_type'] }))} required>
                      {TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Assignment['status'] }))}>
                      {ASSIGNMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input className="form-input" type="date" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Progress (%)</label>
                    <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent ?? ''} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reminder Stage</label>
                    <input className="form-input" type="number" min="0" max="7" value={editForm.reminder_stage ?? ''} onChange={e => setEditForm(f => ({ ...f, reminder_stage: Number(e.target.value) }))} />
                  </div>
                </>
              )}
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showCompleteModal && completeItem && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Complete Assignment</h2>
              <button className="modal-close" onClick={() => setShowCompleteModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleComplete}>
              <p>Mark "{completeItem.course_name}" for {completeItem.learner_name} as completed.</p>
              <div className="form-group">
                <label className="form-label required">Score (0-100)</label>
                <input className="form-input" type="number" min="0" max="100" value={score} onChange={e => setScore(Number(e.target.value))} required />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCompleteModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success">Complete</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}