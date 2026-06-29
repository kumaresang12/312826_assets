import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_quality_checks, create_quality_check, update_quality_check, delete_quality_check, list_projects } from '../api-client';
import type { QualityCheckResponse, QualityCheckCreate, QualityCheckUpdate, QualityCheckListParams, CheckType, CheckResult, ProjectResponse } from '../types';
import { CHECK_TYPE_OPTIONS, CHECK_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const resultPillClass: Record<CheckResult, string> = {
  passed: 'pill-green',
  failed: 'pill-red',
  pending: 'pill-gray',
  in_progress: 'pill-blue',
};
export default function QualityChecksPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<QualityCheckResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<QualityCheckListParams>({
    project_id: searchParams.get('project_id') || undefined,
    check_type: (searchParams.get('check_type') as CheckType) || undefined,
    result: (searchParams.get('result') as CheckResult) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<QualityCheckResponse | null>(null);
  const [form, setForm] = useState<QualityCheckCreate>({ project_id: '', check_type: 'code_review', title: '' });
  const [editForm, setEditForm] = useState<QualityCheckUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: QualityCheckListParams) => {
    setLoading(true);
    try {
      const res = await list_quality_checks(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadProjects = async () => {
    try {
      const res = await list_projects({ page_size: 100 });
      setProjects(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadProjects();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_quality_check(form);
      setShowCreate(false);
      setForm({ project_id: '', check_type: 'code_review', title: '' });
      loadData(filters);
      setToast('Quality check created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_quality_check(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Quality check updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this quality check?')) return;
    try {
      await delete_quality_check(id);
      loadData(filters);
      setToast('Quality check deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: QualityCheckResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      result: item.result,
      findings: item.findings,
      score: item.score,
    });
  };
  const columns: Column<QualityCheckResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'project_name', header: 'Project' },
    { key: 'check_type', header: 'Type', render: (val) => String(val).replace('_', ' ') },
    {
      key: 'result',
      header: 'Result',
      render: (val) => <span className={`pill ${resultPillClass[val as CheckResult]}`}>{String(val).replace('_', ' ')}</span>,
    },
    { key: 'score', header: 'Score', render: (val) => (val !== undefined && val !== null ? `${val}%` : '-') },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Checks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Quality Check</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.check_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, check_type: (e.target.value || undefined) as CheckType | undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {CHECK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={(e) => setFilters((f) => ({ ...f, result: (e.target.value || undefined) as CheckResult | undefined, page: 1 }))}
        >
          <option value="">All Results</option>
          {CHECK_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" />Loading...</div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {!loading && total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Quality Check</span>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Project <span className="required">*</span></label>
                <select className="form-select" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">Select project</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Check Type <span className="required">*</span></label>
                <select className="form-select" value={form.check_type} onChange={(e) => setForm({ ...form, check_type: e.target.value as CheckType })}>
                  {CHECK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Findings</label>
                <textarea className="form-textarea" value={form.findings || ''} onChange={(e) => setForm({ ...form, findings: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.project_id || !form.title}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Quality Check</span>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-select" value={editForm.result || ''} onChange={(e) => setEditForm({ ...editForm, result: e.target.value as CheckResult })}>
                  {CHECK_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Findings</label>
                <textarea className="form-textarea" value={editForm.findings || ''} onChange={(e) => setEditForm({ ...editForm, findings: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Score (0-100)</label>
                <input type="number" min={0} max={100} className="form-input" value={editForm.score ?? ''} onChange={(e) => setEditForm({ ...editForm, score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}