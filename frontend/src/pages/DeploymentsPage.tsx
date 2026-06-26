import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_deployments, list_components, create_deployment, update_deployment, delete_deployment } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, Environment, DeploymentStatus, ComponentResponse } from '../types';
import { ENVIRONMENT_OPTIONS, DEPLOYMENT_STATUS_OPTIONS } from '../types';

function getStatusPill(status: DeploymentStatus) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', canary: 'pill-yellow', rolling_out: 'pill-orange', completed: 'pill-green', rolled_back: 'pill-red', failed: 'pill-dark-red' };
  return map[status] || 'pill-gray';
}

function getEnvBadge(env: Environment) {
  const map: Record<string, string> = { development: 'pill-gray', staging: 'pill-yellow', production: 'pill-green' };
  return map[env] || 'pill-gray';
}

export default function DeploymentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<DeploymentResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DeploymentResponse | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({ page: 1, page_size: 20 });
  const [form, setForm] = useState<DeploymentCreate>({ version: '', environment: 'development', component_ids: [], release_notes: '' });
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async (params: DeploymentListParams) => {
    setLoading(true);
    try {
      const [res, comps] = await Promise.all([list_deployments(params), list_components({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setComponents(comps.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_deployment(form);
      setToast('Deployment created');
      setModalOpen(false);
      setForm({ version: '', environment: 'development', component_ids: [], release_notes: '' });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_deployment(editItem.id, editForm);
      setToast('Deployment updated');
      setEditItem(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this deployment?')) return;
    try { await delete_deployment(id); setToast('Deployment deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: DeploymentResponse) => {
    setEditForm({ status: item.status, rollout_percentage: item.rollout_percentage, release_notes: item.release_notes || '' });
    setEditItem(item);
  };

  const toggleComponentId = (id: string) => {
    setForm((f) => ({
      ...f,
      component_ids: f.component_ids?.includes(id) ? f.component_ids.filter((c) => c !== id) : [...(f.component_ids || []), id]
    }));
  };

  const columns: Column<DeploymentResponse>[] = [
    { key: 'version', header: 'Version' },
    { key: 'environment', header: 'Environment', render: (v) => <span className={`pill ${getEnvBadge(v as Environment)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as DeploymentStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'rollout_percentage', header: 'Rollout', render: (v) => <span>{String(v)}%</span> },
    { key: 'deployed_at', header: 'Deployed', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments ({total})</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ version: '', environment: 'development', component_ids: [], release_notes: '' }); setModalOpen(true); }}>+ New Deployment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.environment || ''} onChange={(e) => setFilters((f) => ({ ...f, environment: (e.target.value as Environment) || undefined, page: 1 }))}>
          <option value="">All Environments</option>
          {ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as DeploymentStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEPLOYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : items.length === 0 ? (
          <div className="empty-state"><p className="empty-state-title">No deployments found</p><button className="btn btn-primary" onClick={() => setModalOpen(true)}>Create your first deployment</button></div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/deployments/${row.id}`)} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Deployment</span><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Version</label><input className="form-input" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Environment</label><select className="form-select" value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value as Environment })}>{ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Components</label><div style={{ maxHeight: '150px', overflow: 'auto', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: '0.5rem' }}>
                {components.map((c) => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.component_ids?.includes(c.id)} onChange={() => toggleComponentId(c.id)} />
                    {c.name}
                  </label>
                ))}
              </div></div>
              <div className="form-group"><label className="form-label">Release Notes</label><textarea className="form-textarea" value={form.release_notes} onChange={(e) => setForm({ ...form, release_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.version} onClick={handleCreate}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Deployment</span><button className="modal-close" onClick={() => setEditItem(null)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DeploymentStatus })}>{DEPLOYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Rollout %</label><input type="number" min={0} max={100} className="form-input" value={editForm.rollout_percentage || 0} onChange={(e) => setEditForm({ ...editForm, rollout_percentage: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Release Notes</label><textarea className="form-textarea" value={editForm.release_notes || ''} onChange={(e) => setEditForm({ ...editForm, release_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}