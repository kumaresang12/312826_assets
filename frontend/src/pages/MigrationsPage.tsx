import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_migrations, create_migration, update_migration, delete_migration } from '../api-client';
import type { MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams, MigrationStatus } from '../types';
import { MIGRATION_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getMigrationStatusPill(status: MigrationStatus) {
  const colors: Record<MigrationStatus, string> = {
    planning: 'pill-gray',
    in_progress: 'pill-blue',
    testing: 'pill-yellow',
    completed: 'pill-green',
    failed: 'pill-red',
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
export default function MigrationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MigrationResponse | null>(null);
  const [createForm, setCreateForm] = useState<MigrationCreate>({ name: '', source_database: '', target_database: '' });
  const [editForm, setEditForm] = useState<MigrationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: MigrationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_migrations(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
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
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleStatusFilter = (status: string) => {
    setFilters((prev) => ({ ...prev, status: status || undefined }));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newItem = await create_migration(createForm);
      setItems((prev) => [newItem, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', source_database: '', target_database: '' });
      setToast('Migration created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      const updated = await update_migration(selectedItem.id, editForm);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setShowEditModal(false);
      setSelectedItem(null);
      setToast('Migration updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: MigrationResponse) => {
    if (!window.confirm(`Delete migration "${item.name}"?`)) return;
    try {
      await delete_migration(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Migration deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (item: MigrationResponse) => {
    setSelectedItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      status: item.status,
      target_go_live: item.target_go_live || '',
      owner: item.owner || '',
    });
    setShowEditModal(true);
  };
  const columns: Column<MigrationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_database', header: 'Source DB' },
    { key: 'target_database', header: 'Target DB' },
    { key: 'status', header: 'Status', render: (val) => getMigrationStatusPill(val as MigrationStatus) },
    { key: 'target_go_live', header: 'Go Live', render: (val) => val ? new Date(val as string).toLocaleDateString() : '-' },
    { key: 'owner', header: 'Owner', render: (val) => val || '-' },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/migrations/${row.id}`); }}>View</button>
          <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migrations</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Migration</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" type="text" placeholder="Search by name..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => handleStatusFilter(e.target.value)}>
            <option value="">All</option>
            {MIGRATION_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="card-body"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
        ) : (
          <DataTable data={items} columns={columns} />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Migration</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Database <span className="required">*</span></label>
                <input className="form-input" value={createForm.source_database} onChange={(e) => setCreateForm({ ...createForm, source_database: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Database <span className="required">*</span></label>
                <input className="form-input" value={createForm.target_database} onChange={(e) => setCreateForm({ ...createForm, target_database: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Go Live</label>
                <input className="form-input" type="date" value={createForm.target_go_live || ''} onChange={(e) => setCreateForm({ ...createForm, target_go_live: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={createForm.owner || ''} onChange={(e) => setCreateForm({ ...createForm, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !createForm.source_database || !createForm.target_database}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Migration</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as MigrationStatus })}>
                  {MIGRATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Go Live</label>
                <input className="form-input" type="date" value={editForm.target_go_live || ''} onChange={(e) => setEditForm({ ...editForm, target_go_live: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}