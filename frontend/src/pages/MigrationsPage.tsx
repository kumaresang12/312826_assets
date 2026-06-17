import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_migrations,
  create_migration,
  update_migration,
  delete_migration
} from '../api-client';
import type {
  MigrationResponse,
  MigrationCreate,
  MigrationUpdate,
  MigrationListParams
} from '../types';
import { MIGRATION_STATUS_OPTIONS } from '../types';

export default function MigrationsPage() {
  const navigate = useNavigate();
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MigrationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MigrationResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<MigrationCreate>({
    name: '',
    description: '',
    source_database: '',
    target_database: '',
    schema_conversion_rate: undefined,
    performance_variance_target: 10
  });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: MigrationListParams = {}) => {
    setLoading(true);
    try {
      const res = await list_migrations(params);
      setMigrations(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({
      name: '',
      description: '',
      source_database: '',
      target_database: '',
      schema_conversion_rate: undefined,
      performance_variance_target: 10
    });
    setShowModal(true);
  };

  const openEdit = (item: MigrationResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      source_database: item.source_database,
      target_database: item.target_database,
      schema_conversion_rate: item.schema_conversion_rate,
      performance_variance_target: item.performance_variance_target
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: MigrationUpdate = {
          name: form.name,
          description: form.description,
          schema_conversion_rate: form.schema_conversion_rate,
          performance_variance_target: form.performance_variance_target
        };
        await update_migration(editItem.id, updateData);
        showToast('Migration updated', 'success');
      } else {
        await create_migration(form);
        showToast('Migration created', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this migration?')) return;
    try {
      await delete_migration(id);
      showToast('Migration deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      completed: 'pill-green',
      failed: 'pill-red',
      rolled_back: 'pill-orange'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const columns: Column<MigrationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_database', header: 'Source DB' },
    { key: 'target_database', header: 'Target DB' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    {
      key: 'schema_conversion_rate',
      header: 'Conversion %',
      render: (v) => (v !== null && v !== undefined ? `${v}%` : '-')
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(String(v)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/migrations/${row.id}`)}>
            View
          </button>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migrations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Migration</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name..."
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as MigrationListParams['status'] || undefined }))}
          >
            <option value="">All</option>
            {MIGRATION_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <DataTable data={migrations} columns={columns} keyField="id" />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Migration' : 'New Migration'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="input form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="input form-input textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label">Source Database <span className="required">*</span></label>
                    <input
                      type="text"
                      className="input form-input"
                      value={form.source_database}
                      onChange={e => setForm(f => ({ ...f, source_database: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Database <span className="required">*</span></label>
                    <input
                      type="text"
                      className="input form-input"
                      value={form.target_database}
                      onChange={e => setForm(f => ({ ...f, target_database: e.target.value }))}
                    />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Schema Conversion Rate (%)</label>
                <input
                  type="number"
                  className="input form-input"
                  min="0"
                  max="100"
                  value={form.schema_conversion_rate ?? ''}
                  onChange={e => setForm(f => ({ ...f, schema_conversion_rate: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Performance Variance Target (%)</label>
                <input
                  type="number"
                  className="input form-input"
                  min="0"
                  max="100"
                  value={form.performance_variance_target ?? ''}
                  onChange={e => setForm(f => ({ ...f, performance_variance_target: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}