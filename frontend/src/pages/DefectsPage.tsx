import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_migrations } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, MigrationResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    status: searchParams.get('status') || '',
    severity: searchParams.get('severity') || '',
    migration_id: '',
    search: '',
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({
    migration_id: '',
    title: '',
    description: '',
    severity: 'medium',
    status: 'open',
    assignee: null,
    resolution_notes: null,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadMigrations = async () => {
    try {
      const res = await list_migrations({ page_size: 100 });
      setMigrations(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadMigrations();
  }, []);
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
      migration_id: '',
      title: '',
      description: '',
      severity: 'medium',
      status: 'open',
      assignee: null,
      resolution_notes: null,
    });
    setShowModal(true);
  };
  const openEditModal = (item: DefectResponse) => {
    setEditItem(item);
    setForm({
      migration_id: item.migration_id,
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      assignee: item.assignee,
      resolution_notes: item.resolution_notes,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: DefectUpdate = {
          title: form.title,
          description: form.description,
          severity: form.severity,
          status: form.status,
          assignee: form.assignee,
          resolution_notes: form.resolution_notes,
        };
        const updated = await update_defect(editItem.id, updateData);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setItems((prev) => [created, ...prev]);
        setToast('Defect created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    {
      key: 'severity',
      header: 'Severity',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span>,
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (v) => v || '-',
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(String(v)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Defect</button>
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
          value={filters.migration_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, migration_id: e.target.value }))}
        >
          <option value="">All Migrations</option>
          {migrations.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
        >
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map((s) => (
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
            <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Create Defect'}</h2>
            <div className="form-group">
              <label className="form-label required">Migration</label>
              <select className="form-select" value={form.migration_id} onChange={(e) => setForm({ ...form, migration_id: e.target.value })} disabled={!!editItem}>
                <option value="">Select migration</option>
                {migrations.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Description</label>
              <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as DefectCreate['severity'] })}>
                {DEFECT_SEVERITY_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as DefectCreate['status'] })}>
                {DEFECT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value || null })} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution Notes</label>
              <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value || null })} />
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