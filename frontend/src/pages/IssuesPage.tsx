import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_issues, create_issue, update_issue, delete_issue, list_tasks } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { IssueResponse, IssueCreate, IssueUpdate, IssueListParams, TaskResponse } from '../types';
import { ISSUE_SEVERITY_OPTIONS, ISSUE_STATUS_OPTIONS } from '../types';

export default function IssuesPage() {
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<IssueListParams>(() => {
    const status = searchParams.get('status');
    return status ? { status: status as IssueListParams['status'] } : {};
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editIssue, setEditIssue] = useState<IssueResponse | null>(null);
  const [form, setForm] = useState<IssueCreate>({ title: '', severity: 'medium', status: 'open' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadIssues = async (p: IssueListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_issues({ ...p, page: pg, page_size: 20 });
      setIssues(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTasks = async () => {
    try {
      const res = await list_tasks({ page_size: 100 });
      setTasks(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadIssues(filters, page);
    loadTasks();
  }, []);

  useEffect(() => {
    loadIssues(filters, page);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_issue(form);
      setToast('Issue created');
      setModalOpen(false);
      setForm({ title: '', severity: 'medium', status: 'open' });
      loadIssues(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editIssue) return;
    setSubmitting(true);
    try {
      const updateData: IssueUpdate = {
        title: form.title,
        description: form.description,
        severity: form.severity,
        status: form.status,
        task_id: form.task_id,
        resolution_notes: form.resolution_notes,
      };
      await update_issue(editIssue.id, updateData);
      setToast('Issue updated');
      setEditIssue(null);
      setModalOpen(false);
      loadIssues(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this issue?')) return;
    try {
      await delete_issue(id);
      setToast('Issue deleted');
      loadIssues(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSeverityChange = async (issue: IssueResponse, severity: string) => {
    try {
      await update_issue(issue.id, { severity: severity as IssueResponse['severity'] });
      loadIssues(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCreate = () => {
    setEditIssue(null);
    setForm({ title: '', severity: 'medium', status: 'open' });
    setModalOpen(true);
  };

  const openEdit = (issue: IssueResponse) => {
    setEditIssue(issue);
    setForm({
      title: issue.title,
      description: issue.description,
      severity: issue.severity,
      status: issue.status,
      task_id: issue.task_id,
      resolution_notes: issue.resolution_notes,
    });
    setModalOpen(true);
  };

  const columns: Column<IssueResponse>[] = [
    { key: 'issue_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v, row) => (
      <div className="inline-dropdown">
        <select
          className={`pill pill-severity-${v}`}
          value={String(v)}
          onChange={(e) => handleSeverityChange(row, e.target.value)}
        >
          {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
    )},
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-issue-${v}`}>{String(v)}</span> },
    { key: 'task_title', header: 'Related Task', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Issues</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Issue</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search issues..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => { setFilters((f) => ({ ...f, severity: e.target.value as IssueListParams['severity'] || undefined })); setPage(1); }}>
          <option value="">All Severity</option>
          {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as IssueListParams['status'] || undefined })); setPage(1); }}>
          <option value="">All Status</option>
          {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.task_id || ''} onChange={(e) => { setFilters((f) => ({ ...f, task_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Tasks</option>
          {tasks.map((t) => <option key={t.id} value={t.id}>{t.task_number}: {t.title}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading issues...</div> : (
        <DataTable<IssueResponse>
          data={issues}
          columns={columns}
          keyField="id"
          actions={(row) => (
            <>
              <button className="btn btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )}
        />
      )}
      <div className="pagination">
        <span className="pagination-info">Page {page} of {totalPages}</span>
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editIssue ? 'Edit Issue' : 'Create Issue'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IssueCreate['severity'] })}>
                  {ISSUE_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as IssueCreate['status'] })}>
                  {ISSUE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Related Task</label>
                <select className="form-select" value={form.task_id || ''} onChange={(e) => setForm({ ...form, task_id: e.target.value || null })}>
                  <option value="">None</option>
                  {tasks.map((t) => <option key={t.id} value={t.id}>{t.task_number}: {t.title}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.title} onClick={editIssue ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : (editIssue ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}