import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migrations, create_migration, update_migration, delete_migration } from '../api-client';
import type { MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams } from '../types';
import { MIGRATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MigrationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationListParams>({
    status: searchParams.get('status') || '',
    search: '',
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MigrationResponse | null>(null);
  const [form, setForm] = useState<MigrationCreate>({
    name: '',
    description: '',
    start_date: '',
    target_date: '',
    status: 'planned',
    progress: 0,
    components_count: 0,
    components_migrated: 0,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: MigrationListParams) => {
    setLoading(true);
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
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
    }, 300);
    setDebounce(t);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      name: '',
      description: '',
      start_date: '',
      target_date: '',
      status: 'planned',
      progress: 0,
      components_count: 0,
      components_migrated: 0,
    });
    setShowModal(true);
  };
  const openEditModal = (item: MigrationResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      start_date: item.start_date,
      target_date: item.target_date,
      status: item.status,
      progress: item.progress,
      components_count: item.components_count,
      components_migrated: item.components_migrated,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_migration(editItem.id, form as MigrationUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Migration updated');
      } else {
        const created = await create_migration(form);
        setItems((prev) => [created, ...prev]);
        setToast('Migration created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this migration?')) return;
    try {
      await delete_migration(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Migration deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<MigrationResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span>,
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (v) => (
        <div className="progress-wrapper">
          <div className="progress-bar" style={{ width: '100px' }}>
            <div className="progress-fill" style={{ width: `${v}%` }} />
          </div>
          <span className="progress-text">{v}%</span>
        </div>
      ),
    },
    {
      key: 'components_migrated',
      header: 'Components',
      render: (_, row) => `${row.components_migrated}/${row.components_count}`,
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'target_date', header: 'Target Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => navigate(`/migrations/${row.id}`)} title="View">👁️</button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migrations</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Migration</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">All Status</option>
          {MIGRATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} keyField="id" />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{editItem ? 'Edit Migration' : 'Create Migration'}</h2>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Description</label>
              <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Start Date</label>
              <input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Target Date</label>
              <input type="date" className="form-input" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MigrationCreate['status'] })}>
                {MIGRATION_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Progress (%)</label>
              <input type="number" className="form-input" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Components Count</label>
              <input type="number" className="form-input" min="0" value={form.components_count} onChange={(e) => setForm({ ...form, components_count: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Components Migrated</label>
              <input type="number" className="form-input" min="0" value={form.components_migrated} onChange={(e) => setForm({ ...form, components_migrated: Number(e.target.value) })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}