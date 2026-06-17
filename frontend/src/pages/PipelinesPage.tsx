import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_pipelines, create_pipeline, delete_pipeline, cancel_pipeline, retry_pipeline, list_projects } from '../api-client';
import type { Pipeline, PipelineCreate, PipelineListParams, PipelineListResponse, Project } from '../types';
import { PIPELINE_STATUS_OPTIONS, TRIGGER_TYPE_OPTIONS } from '../types';

function getStatusPillClass(status: string): string {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'running': return 'pill pill-blue';
    case 'success': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    case 'cancelled': return 'pill pill-orange';
    default: return 'pill';
  }
}

export default function PipelinesPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PipelineListResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PipelineListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PipelineCreate>({
    project_id: '', branch: 'main', commit_sha: '', commit_message: '', trigger_type: 'manual'
  });
  const [saving, setSaving] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: PipelineListParams) => {
    setLoading(true);
    try {
      const result = await list_pipelines(params);
      setData(result);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const result = await list_projects({ page_size: 100 });
      setProjects(result.items);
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

  const openCreateModal = () => {
    setForm({ project_id: projects[0]?.id || '', branch: 'main', commit_sha: '', commit_message: '', trigger_type: 'manual' });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_pipeline(form);
      setToast('Pipeline created successfully');
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      setToast('Pipeline deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this pipeline?')) return;
    setActionPending(id);
    try {
      await cancel_pipeline(id);
      setToast('Pipeline cancelled');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };

  const handleRetry = async (id: string) => {
    setActionPending(id);
    try {
      await retry_pipeline(id);
      setToast('Pipeline retried');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };

  const formatDuration = (seconds: number | null): string => {
    if (seconds === null) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  const columns: Column<Pipeline>[] = [
    { key: 'pipeline_number', header: '#', render: v => <strong>{String(v)}</strong> },
    { key: 'project_name', header: 'Project' },
    { key: 'branch', header: 'Branch', render: v => <code>{String(v)}</code> },
    { key: 'commit_sha', header: 'Commit', render: v => <code>{String(v).slice(0, 7)}</code> },
    { key: 'status', header: 'Status', render: v => <span className={getStatusPillClass(String(v))}>{String(v)}</span> },
    { key: 'trigger_type', header: 'Trigger' },
    { key: 'duration_seconds', header: 'Duration', render: v => formatDuration(v as number | null) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Pipeline</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
            value={filters.project_id || ''}
            onChange={e => setFilters(prev => ({ ...prev, project_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as PipelineListParams['status'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Trigger</label>
          <select
            className="filter-select"
            value={filters.trigger_type || ''}
            onChange={e => setFilters(prev => ({ ...prev, trigger_type: e.target.value as PipelineListParams['trigger_type'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={data?.items || []}
          columns={columns}
          loading={loading}
          emptyMessage="No pipelines found"
          onRowClick={row => navigate(`/pipelines/${row.id}`)}
          actions={row => (
            <>
              {(row.status === 'pending' || row.status === 'running') && (
                <button className="action-btn" title="Cancel" disabled={actionPending === row.id} onClick={() => handleCancel(row.id)}>⏹️</button>
              )}
              {(row.status === 'failed' || row.status === 'cancelled') && (
                <button className="action-btn" title="Retry" disabled={actionPending === row.id} onClick={() => handleRetry(row.id)}>🔄</button>
              )}
              <button className="action-btn" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )}
        />
        {data && data.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {data.page} of {data.total_pages} ({data.total} items)</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={data.page <= 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={data.page >= data.total_pages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Pipeline</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project <span className="required">*</span></label>
                  <select className="form-select" required value={form.project_id} onChange={e => setForm(prev => ({ ...prev, project_id: e.target.value }))}>
                    <option value="">Select a project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Branch <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.branch} onChange={e => setForm(prev => ({ ...prev, branch: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Commit SHA <span className="required">*</span></label>
                  <input type="text" className="form-input" required minLength={7} maxLength={40} value={form.commit_sha} onChange={e => setForm(prev => ({ ...prev, commit_sha: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Commit Message</label>
                  <input type="text" className="form-input" value={form.commit_message || ''} onChange={e => setForm(prev => ({ ...prev, commit_message: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Trigger Type</label>
                  <select className="form-select" value={form.trigger_type || 'manual'} onChange={e => setForm(prev => ({ ...prev, trigger_type: e.target.value as PipelineCreate['trigger_type'] }))}>
                    {TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}