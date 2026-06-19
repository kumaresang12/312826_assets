import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migrations, create_migration, update_migration, delete_migration, execute_migration, rollback_migration, list_resources } from '../api-client';
import type { MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams, MigrationStatus, Priority, ResourceResponse } from '../types';
import { MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<MigrationStatus, string> = {
  pending: 'pill-yellow',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  failed: 'pill-red',
  rolled_back: 'pill-orange'
};
const priorityColors: Record<Priority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red'
};
export default function MigrationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationListParams>({
    search: '',
    status: (searchParams.get('status') as MigrationStatus) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MigrationResponse | null>(null);
  const [formData, setFormData] = useState<MigrationCreate>({
    name: '',
    source_component: '',
    target_resource_id: '',
    priority: 'medium',
    scheduled_at: null,
    data_size_gb: null,
    notes: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const fetchData = async (params: MigrationListParams) => {
    setLoading(true);
    try {
      const data = await list_migrations(params);
      setMigrations(data.items);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const fetchResources = async () => {
    try {
      const data = await list_resources({ status: 'active', page_size: 100 });
      setResources(data.items);
    } catch (e) {
      console.error('Failed to load resources', e);
    }
  };
  useEffect(() => {
    fetchData(filters);
    fetchResources();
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
    setFormData({ name: '', source_component: '', target_resource_id: '', priority: 'medium', scheduled_at: null, data_size_gb: null, notes: null });
    setShowModal(true);
  };
  const openEdit = (item: MigrationResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      source_component: item.source_component,
      target_resource_id: item.target_resource_id,
      priority: item.priority,
      scheduled_at: item.scheduled_at,
      data_size_gb: item.data_size_gb,
      notes: item.notes
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: MigrationUpdate = {
          name: formData.name,
          priority: formData.priority,
          scheduled_at: formData.scheduled_at,
          notes: formData.notes
        };
        await update_migration(editItem.id, updateData);
        setToast('Migration updated');
      } else {
        await create_migration(formData);
        setToast('Migration created');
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
    if (!window.confirm('Delete this migration?')) return;
    try {
      await delete_migration(id);
      setToast('Migration deleted');
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleExecute = async (id: string) => {
    if (!window.confirm('Start migration?')) return;
    setActionPending(id);
    try {
      await execute_migration(id);
      setToast('Migration started');
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleRollback = async (id: string) => {
    if (!window.confirm('Rollback migration?')) return;
    setActionPending(id);
    try {
      await rollback_migration(id);
      setToast('Migration rolled back');
      fetchData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const columns: Column<MigrationResponse>[] = [
    { key: 'migration_number', header: 'Number' },
    { key: 'name', header: 'Name' },
    { key: 'source_component', header: 'Source' },
    { key: 'target_resource_name', header: 'Target' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as MigrationStatus]}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColors[v as Priority]}`}>{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: v => (
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${v}%` }}></div>
        <span className="progress-text">{v}%</span>
      </div>
    )},
    { key: 'scheduled_at', header: 'Scheduled', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="icon-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn execute" onClick={() => handleExecute(row.id)} disabled={actionPending === row.id} title="Execute">▶️</button>
          <button className="icon-btn rollback" onClick={() => handleRollback(row.id)} disabled={actionPending === row.id} title="Rollback">↩️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migrations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Migration</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as MigrationStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={migrations} columns={columns} keyField="id" onRowClick={row => navigate(`/migrations/${row.id}`)} />
          <div className="pagination">
            <span className="pagination-info">Showing {migrations.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={migrations.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Migration' : 'Create Migration'}</h2>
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
                    <label className="form-label required">Source Component</label>
                    <input className="form-control" value={formData.source_component} onChange={e => setFormData(f => ({ ...f, source_component: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Target Resource</label>
                    <select className="form-control" value={formData.target_resource_id} onChange={e => setFormData(f => ({ ...f, target_resource_id: e.target.value }))}>
                      <option value="">Select resource...</option>
                      {resources.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-control" value={formData.priority} onChange={e => setFormData(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At</label>
                <input type="datetime-local" className="form-control" value={formData.scheduled_at?.slice(0, 16) || ''} onChange={e => setFormData(f => ({ ...f, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : null }))} />
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Data Size (GB)</label>
                  <input type="number" className="form-control" value={formData.data_size_gb || ''} onChange={e => setFormData(f => ({ ...f, data_size_gb: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-control" value={formData.notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value || null }))} />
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