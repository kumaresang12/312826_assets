import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, start_pipeline, pause_pipeline } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { SOURCE_TYPE_OPTIONS, PIPELINE_STATUS_OPTIONS, TARGET_COLLECTION_OPTIONS } from '../types';
import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, SourceType, PipelineStatus, TargetCollection } from '../types';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PipelineListParams>({
    source_type: (searchParams.get('source_type') as SourceType) || undefined,
    status: (searchParams.get('status') as PipelineStatus) || undefined,
    collection_name: searchParams.get('collection_name') || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editPipeline, setEditPipeline] = useState<PipelineResponse | null>(null);
  const [form, setForm] = useState<PipelineCreate>({
    name: '',
    source_type: 'sql_server',
    source_connection_string: '',
    target_collection: 'customers',
    sync_interval_minutes: 60,
    batch_size: 1000,
    enable_dual_write: true,
  });
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: PipelineListParams) => {
    setLoading(true);
    try {
      const data = await list_pipelines(params);
      setPipelines(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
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
  const openCreate = () => {
    setEditPipeline(null);
    setForm({
      name: '',
      source_type: 'sql_server',
      source_connection_string: '',
      target_collection: 'customers',
      sync_interval_minutes: 60,
      batch_size: 1000,
      enable_dual_write: true,
    });
    setShowModal(true);
  };
  const openEdit = (p: PipelineResponse) => {
    setEditPipeline(p);
    setForm({
      name: p.name,
      description: p.description || undefined,
      source_type: p.source_type,
      source_connection_string: p.source_connection_string,
      source_table: p.source_table || undefined,
      target_collection: p.target_collection,
      sync_interval_minutes: p.sync_interval_minutes,
      batch_size: p.batch_size,
      enable_dual_write: p.enable_dual_write,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editPipeline) {
        const updateData: PipelineUpdate = {
          name: form.name,
          description: form.description,
          source_connection_string: form.source_connection_string,
          source_table: form.source_table,
          sync_interval_minutes: form.sync_interval_minutes,
          batch_size: form.batch_size,
          enable_dual_write: form.enable_dual_write,
        };
        const updated = await update_pipeline(editPipeline.id, updateData);
        setPipelines((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setToast('Pipeline updated');
      } else {
        const created = await create_pipeline(form);
        setPipelines((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Pipeline created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      setPipelines((prev) => prev.filter((p) => p.id !== id));
      setTotal((t) => t - 1);
      setToast('Pipeline deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStart = async (id: string) => {
    setActionLoading(id);
    try {
      const updated = await start_pipeline(id);
      setPipelines((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setToast('Pipeline started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const handlePause = async (id: string) => {
    setActionLoading(id);
    try {
      const updated = await pause_pipeline(id);
      setPipelines((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setToast('Pipeline paused');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-active';
      case 'paused': return 'pill-paused';
      case 'error': return 'pill-error';
      case 'completed': return 'pill-info';
      default: return 'pill-gray';
    }
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_type', header: 'Source', render: (v) => String(v).replace('_', ' ') },
    { key: 'target_collection', header: 'Target' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'sync_interval_minutes', header: 'Interval (min)' },
    { key: 'records_synced', header: 'Records', render: (v) => Number(v).toLocaleString() },
    { key: 'last_sync_at', header: 'Last Sync', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn-icon" onClick={() => navigate(`/pipelines/${row.id}`)} title="View">👁️</button>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          {row.status === 'paused' || row.status === 'error' ? (
            <button className="btn-icon" onClick={() => handleStart(row.id)} disabled={actionLoading === row.id} title="Start">
              {actionLoading === row.id ? '⏳' : '▶️'}
            </button>
          ) : row.status === 'active' ? (
            <button className="btn-icon" onClick={() => handlePause(row.id)} disabled={actionLoading === row.id} title="Pause">
              {actionLoading === row.id ? '⏳' : '⏸️'}
            </button>
          ) : null}
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Pipeline</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Source Type</label>
              <select className="filter-select" value={filters.source_type || ''} onChange={(e) => setFilters({ ...filters, source_type: e.target.value as SourceType || undefined, page: 1 })}>
                <option value="">All</option>
                {SOURCE_TYPE_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PipelineStatus || undefined, page: 1 })}>
                <option value="">All</option>
                {PIPELINE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Collection</label>
              <input className="filter-input" placeholder="Search collection..." value={filters.collection_name || ''} onChange={(e) => setFilters({ ...filters, collection_name: e.target.value || undefined, page: 1 })} />
            </div>
          </div>
          <DataTable data={pipelines} columns={columns} loading={loading} emptyMessage="No pipelines found" />
          {total > 0 && (
            <div className="pagination">
              <span className="pagination-info">Showing {pipelines.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editPipeline ? 'Edit Pipeline' : 'Create Pipeline'}</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Source Type</label>
                <select className="form-select" value={form.source_type} onChange={(e) => setForm({ ...form, source_type: e.target.value as SourceType })} disabled={!!editPipeline}>
                  {SOURCE_TYPE_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Connection String</label>
                <input className="form-input" value={form.source_connection_string} onChange={(e) => setForm({ ...form, source_connection_string: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Table</label>
                <input className="form-input" value={form.source_table || ''} onChange={(e) => setForm({ ...form, source_table: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Collection</label>
                <select className="form-select" value={form.target_collection} onChange={(e) => setForm({ ...form, target_collection: e.target.value as TargetCollection })} disabled={!!editPipeline}>
                  {TARGET_COLLECTION_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sync Interval (minutes)</label>
                <input className="form-input" type="number" min="1" max="1440" value={form.sync_interval_minutes || 60} onChange={(e) => setForm({ ...form, sync_interval_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Batch Size</label>
                <input className="form-input" type="number" min="100" max="10000" value={form.batch_size || 1000} onChange={(e) => setForm({ ...form, batch_size: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.enable_dual_write ?? true} onChange={(e) => setForm({ ...form, enable_dual_write: e.target.checked })} />
                  <span>Enable Dual Write</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.source_connection_string}>
                {saving ? 'Saving...' : editPipeline ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}