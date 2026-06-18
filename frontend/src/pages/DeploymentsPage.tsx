import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_deployments, create_deployment, update_deployment, delete_deployment, list_environments } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { DeploymentResponse, DeploymentCreateRequest, DeploymentUpdateRequest, DeploymentListParams, EnvironmentResponse } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS } from '../types';
export default function DeploymentsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') || '';
  const [filters, setFilters] = useState<DeploymentListParams>({
    search: '',
    status: initialStatus as DeploymentListParams['status'],
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<DeploymentResponse | null>(null);
  const [createForm, setCreateForm] = useState<DeploymentCreateRequest>({
    name: '',
    description: '',
    environment_id: '',
    branch: '',
    commit_sha: '',
    traffic_percentage: 10
  });
  const [editForm, setEditForm] = useState<DeploymentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const loadEnvs = async () => {
      try {
        const res = await list_environments({ page_size: 100 });
        setEnvironments(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadEnvs();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_deployments(filters);
        setDeployments(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    if (!createForm.name || !createForm.environment_id || !createForm.branch || !createForm.commit_sha) {
      setToast('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      const newDep = await create_deployment(createForm);
      setDeployments(d => [newDep, ...d]);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', environment_id: '', branch: '', commit_sha: '', traffic_percentage: 10 });
      setToast('Deployment created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const updated = await update_deployment(editItem.id, editForm);
      setDeployments(d => d.map(x => x.id === updated.id ? updated : x));
      setShowEditModal(false);
      setEditItem(null);
      setToast('Deployment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this deployment?')) return;
    try {
      await delete_deployment(id);
      setDeployments(d => d.filter(x => x.id !== id));
      setToast('Deployment deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleTrafficChange = async (item: DeploymentResponse, delta: number) => {
    const newVal = Math.max(0, Math.min(100, item.traffic_percentage + delta));
    if (newVal === item.traffic_percentage) return;
    try {
      const updated = await update_deployment(item.id, { traffic_percentage: newVal });
      setDeployments(d => d.map(x => x.id === updated.id ? updated : x));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: DeploymentResponse) => {
    setEditItem(item);
    setEditForm({
      description: item.description,
      status: item.status,
      traffic_percentage: item.traffic_percentage
    });
    setShowEditModal(true);
  };
  const columns: Column<DeploymentResponse>[] = [
    { key: 'deployment_number', header: 'Number' },
    { key: 'name', header: 'Name' },
    { key: 'environment_name', header: 'Environment' },
    { key: 'branch', header: 'Branch' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    {
      key: 'traffic_percentage',
      header: 'Traffic',
      render: (v, row) => (
        <div className="traffic-control">
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleTrafficChange(row, -10); }}>−</button>
          <div className="progress-bar" style={{ width: 60 }}>
            <div className="progress-fill" style={{ width: `${Number(v)}%` }} />
          </div>
          <span className="traffic-value">{String(v)}%</span>
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleTrafficChange(row, 10); }}>+</button>
        </div>
      )
    },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  if (loading && deployments.length === 0) return <div className="loading">Loading deployments...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Deployment</button>
      </div>
      {error && <div className="empty-state">Error: {error}</div>}
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as DeploymentListParams['status'], page: 1 }))}
        >
          <option value="">All Statuses</option>
          {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.environment || ''}
          onChange={e => setFilters(f => ({ ...f, environment: e.target.value as DeploymentListParams['environment'], page: 1 }))}
        >
          <option value="">All Environments</option>
          {environments.map(env => <option key={env.id} value={env.type}>{env.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<DeploymentResponse>
          data={deployments}
          columns={columns}
          onRowClick={(row) => navigate(`/deployments/${row.id}`)}
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => navigate(`/deployments/${row.id}`)}>👁</button>
              <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
              <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)}>🗑</button>
            </>
          )}
        />
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="page-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Deployment</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-select" value={createForm.environment_id} onChange={e => setCreateForm(f => ({ ...f, environment_id: e.target.value }))}>
                  <option value="">Select environment</option>
                  {environments.map(env => <option key={env.id} value={env.id}>{env.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Branch</label>
                <input className="form-input" value={createForm.branch} onChange={e => setCreateForm(f => ({ ...f, branch: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Commit SHA</label>
                <input className="form-input" value={createForm.commit_sha} onChange={e => setCreateForm(f => ({ ...f, commit_sha: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Traffic Percentage</label>
                <input className="form-input" type="number" min={0} max={100} value={createForm.traffic_percentage ?? 10} onChange={e => setCreateForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Deployment</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DeploymentUpdateRequest['status'] }))}>
                  {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Traffic Percentage</label>
                <input className="form-input" type="number" min={0} max={100} value={editForm.traffic_percentage ?? 0} onChange={e => setEditForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}