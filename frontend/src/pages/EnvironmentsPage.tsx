import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_environments, create_environment, update_environment, delete_environment } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { EnvironmentResponse, EnvironmentCreateRequest, EnvironmentUpdateRequest, EnvironmentListParams } from '../types';
import { ENVIRONMENT_STATUS_OPTIONS, ENVIRONMENT_TYPE_OPTIONS } from '../types';
export default function EnvironmentsPage() {
  const navigate = useNavigate();
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<EnvironmentListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<EnvironmentResponse | null>(null);
  const [createForm, setCreateForm] = useState<EnvironmentCreateRequest>({
    name: '',
    type: 'development',
    description: '',
    amplify_app_id: '',
    amplify_branch: '',
    cloudfront_distribution_id: '',
    domain_url: ''
  });
  const [editForm, setEditForm] = useState<EnvironmentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_environments(filters);
        setEnvironments(res.items);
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
  const handleCreate = async () => {
    if (!createForm.name || !createForm.type || !createForm.amplify_app_id || !createForm.amplify_branch) {
      setToast('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      const newEnv = await create_environment(createForm);
      setEnvironments(e => [newEnv, ...e]);
      setShowCreateModal(false);
      setCreateForm({ name: '', type: 'development', description: '', amplify_app_id: '', amplify_branch: '', cloudfront_distribution_id: '', domain_url: '' });
      setToast('Environment created');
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
      const updated = await update_environment(editItem.id, editForm);
      setEnvironments(e => e.map(x => x.id === updated.id ? updated : x));
      setShowEditModal(false);
      setEditItem(null);
      setToast('Environment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this environment?')) return;
    try {
      await delete_environment(id);
      setEnvironments(e => e.filter(x => x.id !== id));
      setToast('Environment deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: EnvironmentResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      status: item.status,
      cloudfront_distribution_id: item.cloudfront_distribution_id || '',
      domain_url: item.domain_url || ''
    });
    setShowEditModal(true);
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '-';
  const columns: Column<EnvironmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'domain_url', header: 'Domain', render: (v) => v ? <a href={String(v)} target="_blank" rel="noopener noreferrer">{String(v)}</a> : '-' },
    { key: 'uptime_percentage', header: 'Uptime', render: (v) => v !== null ? `${Number(v).toFixed(2)}%` : '-' },
    { key: 'last_deployment_at', header: 'Last Deploy', render: (v) => formatDate(v as string | null) }
  ];
  if (loading && environments.length === 0) return <div className="loading">Loading environments...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Environments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Environment</button>
      </div>
      {error && <div className="empty-state">Error: {error}</div>}
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as EnvironmentListParams['status'], page: 1 }))}
        >
          <option value="">All Statuses</option>
          {ENVIRONMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<EnvironmentResponse>
          data={environments}
          columns={columns}
          onRowClick={(row) => navigate(`/environments/${row.id}`)}
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => navigate(`/environments/${row.id}`)}>👁</button>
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
              <span className="modal-title">New Environment</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={createForm.type} onChange={e => setCreateForm(f => ({ ...f, type: e.target.value as EnvironmentCreateRequest['type'] }))}>
                  {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Amplify App ID</label>
                <input className="form-input" value={createForm.amplify_app_id} onChange={e => setCreateForm(f => ({ ...f, amplify_app_id: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Amplify Branch</label>
                <input className="form-input" value={createForm.amplify_branch} onChange={e => setCreateForm(f => ({ ...f, amplify_branch: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">CloudFront Distribution ID</label>
                <input className="form-input" value={createForm.cloudfront_distribution_id || ''} onChange={e => setCreateForm(f => ({ ...f, cloudfront_distribution_id: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Domain URL</label>
                <input className="form-input" value={createForm.domain_url || ''} onChange={e => setCreateForm(f => ({ ...f, domain_url: e.target.value }))} />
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
              <span className="modal-title">Edit Environment</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as EnvironmentUpdateRequest['status'] }))}>
                  {ENVIRONMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">CloudFront Distribution ID</label>
                <input className="form-input" value={editForm.cloudfront_distribution_id || ''} onChange={e => setEditForm(f => ({ ...f, cloudfront_distribution_id: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Domain URL</label>
                <input className="form-input" value={editForm.domain_url || ''} onChange={e => setEditForm(f => ({ ...f, domain_url: e.target.value }))} />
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