import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, trigger_pipeline } from '../api-client';
import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineStatus, Environment, IacFramework } from '../types';
import { PIPELINE_STATUS_OPTIONS, ENVIRONMENT_OPTIONS, IAC_FRAMEWORK_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({
    search: '',
    status: (searchParams.get('status') as PipelineStatus) || undefined,
    environment: undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PipelineResponse | null>(null);
  const [form, setForm] = useState<PipelineCreate>({
    name: '',
    description: '',
    target_environment: 'development',
    iac_framework: 'terraform',
    repository_url: '',
    auto_deploy: false
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_pipelines(filters);
      setPipelines(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', description: '', target_environment: 'development', iac_framework: 'terraform', repository_url: '', auto_deploy: false });
    setModalOpen(true);
  };
  const openEditModal = (item: PipelineResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      target_environment: item.target_environment,
      iac_framework: item.iac_framework,
      repository_url: item.repository_url || '',
      auto_deploy: item.auto_deploy
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: PipelineUpdate = {
          name: form.name,
          description: form.description,
          target_environment: form.target_environment,
          repository_url: form.repository_url,
          auto_deploy: form.auto_deploy
        };
        await update_pipeline(editItem.id, updateData);
        showToast('Pipeline updated');
      } else {
        await create_pipeline(form);
        showToast('Pipeline created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      showToast('Pipeline deleted');
      loadData();
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleTrigger = async (id: string) => {
    setTriggering(id);
    try {
      await trigger_pipeline(id);
      showToast('Pipeline triggered');
      loadData();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setTriggering(null);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'iac_framework', header: 'Framework', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'target_environment', header: 'Environment', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusClass(String(v))}>{String(v)}</span> },
    { key: 'last_run_at', header: 'Last Run', render: (v) => formatDate(v as string | null) },
    { key: 'auto_deploy', header: 'Auto Deploy', render: (v) => v ? '✓' : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-row" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={() => navigate(`/pipelines/${row.id}`)} title="View">👁️</button>
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleTrigger(row.id)} disabled={triggering === row.id} title="Trigger">
            {triggering === row.id ? '...' : '▶️'}
          </button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Pipeline</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          value={filters.search || ''}
          onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: (e.target.value as PipelineStatus) || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.environment || ''}
          onChange={e => setFilters({ ...filters, environment: (e.target.value as Environment) || undefined, page: 1 })}
        >
          <option value="">All Environments</option>
          {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading pipelines...</div>
        ) : (
          <>
            <DataTable data={pipelines} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {pipelines.length} of {total} pipelines</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={pipelines.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Pipeline' : 'Create Pipeline'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Environment</label>
                <select className="form-select" value={form.target_environment} onChange={e => setForm({ ...form, target_environment: e.target.value as Environment })}>
                  {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                </select>
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">IaC Framework</label>
                  <select className="form-select" value={form.iac_framework} onChange={e => setForm({ ...form, iac_framework: e.target.value as IacFramework })}>
                    {IAC_FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={form.repository_url || ''} onChange={e => setForm({ ...form, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.auto_deploy || false} onChange={e => setForm({ ...form, auto_deploy: e.target.checked })} />
                  <span>Auto Deploy</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}