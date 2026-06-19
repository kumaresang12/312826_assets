import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, trigger_pipeline } from '../api-client';
import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineStatus, IacTool, Environment } from '../types';
import { PIPELINE_STATUS_OPTIONS, IAC_TOOL_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<PipelineStatus, string> = {
  idle: 'pill-gray',
  running: 'pill-blue',
  succeeded: 'pill-green',
  failed: 'pill-red'
};
const envColors: Record<Environment, string> = {
  development: 'pill-gray',
  staging: 'pill-yellow',
  production: 'pill-green'
};
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({
    search: '',
    status: (searchParams.get('status') as PipelineStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PipelineResponse | null>(null);
  const [formData, setFormData] = useState<PipelineCreate>({
    name: '',
    repository_url: '',
    branch: 'main',
    iac_tool: 'terraform',
    auto_trigger: false,
    environment: 'development',
    description: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const fetchData = async (params: PipelineListParams) => {
    setLoading(true);
    try {
      const data = await list_pipelines(params);
      setPipelines(data.items);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setFormData({ name: '', repository_url: '', branch: 'main', iac_tool: 'terraform', auto_trigger: false, environment: 'development', description: null });
    setShowModal(true);
  };
  const openEdit = (item: PipelineResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      repository_url: item.repository_url,
      branch: item.branch,
      iac_tool: item.iac_tool,
      auto_trigger: item.auto_trigger,
      environment: item.environment,
      description: item.description
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: PipelineUpdate = {
          name: formData.name,
          branch: formData.branch,
          auto_trigger: formData.auto_trigger,
          environment: formData.environment,
          description: formData.description
        };
        await update_pipeline(editItem.id, updateData);
        setToast('Pipeline updated');
      } else {
        await create_pipeline(formData);
        setToast('Pipeline created');
      }
      setShowModal(false);
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      setToast('Pipeline deleted');
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleTrigger = async (id: string) => {
    if (!window.confirm('Trigger pipeline?')) return;
    setActionPending(id);
    try {
      await trigger_pipeline(id);
      setToast('Pipeline triggered');
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'iac_tool', header: 'IaC Tool', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'branch', header: 'Branch' },
    { key: 'environment', header: 'Environment', render: v => <span className={`pill ${envColors[v as Environment]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as PipelineStatus]}`}>{String(v)}</span> },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'run_count', header: 'Runs' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="icon-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn trigger" onClick={() => handleTrigger(row.id)} disabled={actionPending === row.id} title="Trigger">🚀</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Pipeline</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PipelineStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={pipelines} columns={columns} keyField="id" onRowClick={row => navigate(`/pipelines/${row.id}`)} />
          <div className="pagination">
            <span className="pagination-info">Showing {pipelines.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={pipelines.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Pipeline' : 'Create Pipeline'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Repository URL</label>
                    <input className="form-control" value={formData.repository_url} onChange={e => setFormData(f => ({ ...f, repository_url: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">IaC Tool</label>
                    <select className="form-control" value={formData.iac_tool} onChange={e => setFormData(f => ({ ...f, iac_tool: e.target.value as IacTool }))}>
                      {IAC_TOOL_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label required">Branch</label>
                <input className="form-control" value={formData.branch} onChange={e => setFormData(f => ({ ...f, branch: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-control" value={formData.environment} onChange={e => setFormData(f => ({ ...f, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-group">
                  <input type="checkbox" checked={formData.auto_trigger || false} onChange={e => setFormData(f => ({ ...f, auto_trigger: e.target.checked }))} />
                  Auto Trigger
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value || null }))} />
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