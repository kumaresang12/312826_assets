import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_sprints, create_sprint, update_sprint, delete_sprint } from '../api-client';
import type { SprintResponse, SprintCreate, SprintUpdate, SprintListParams } from '../types';
import { SPRINT_STATUS_OPTIONS } from '../types';

export default function SprintsPage() {
  const [sprints, setSprints] = useState<SprintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SprintListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SprintResponse | null>(null);
  const [formData, setFormData] = useState<SprintCreate>({ name: '', start_date: '', end_date: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: SprintListParams) => {
    setLoading(true);
    try {
      const res = await list_sprints(params);
      setSprints(res.items);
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

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: val || undefined })), 300));
  };

  const statusClass = (s: string) => {
    if (s === 'planned') return 'pill-gray';
    if (s === 'active') return 'pill-blue';
    return 'pill-green';
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const columns: Column<SprintResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'goal', header: 'Goal', render: (v) => v ?? '—' },
    { key: 'start_date', header: 'Start', render: (v) => formatDate(String(v)) },
    { key: 'end_date', header: 'End', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusClass(String(v))}`}>{String(v)}</span> },
    { key: 'velocity_target', header: 'Target Velocity' },
    { key: 'velocity_actual', header: 'Actual Velocity', render: (v) => v ?? '—' },
  ];

  const openCreate = () => {
    setEditing(null);
    setFormData({ name: '', start_date: '', end_date: '' });
    setShowModal(true);
  };

  const openEdit = (sprint: SprintResponse) => {
    setEditing(sprint);
    setFormData({
      name: sprint.name,
      goal: sprint.goal ?? undefined,
      start_date: sprint.start_date,
      end_date: sprint.end_date,
      velocity_target: sprint.velocity_target,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editing) {
        const updateData: SprintUpdate = { ...formData };
        await update_sprint(editing.id, updateData);
        setToast('Sprint updated');
      } else {
        await create_sprint(formData);
        setToast('Sprint created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this sprint?')) return;
    try {
      await delete_sprint(id);
      setToast('Sprint deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sprints</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Sprint</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search sprints..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as SprintListParams['status'] || undefined }))}
        >
          <option value="">All Statuses</option>
          {SPRINT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={sprints}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Sprint' : 'Add Sprint'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Goal</label>
                <textarea className="form-textarea" value={formData.goal ?? ''} onChange={(e) => setFormData({ ...formData, goal: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Velocity Target</label>
                <input className="form-input" type="number" min={0} value={formData.velocity_target ?? ''} onChange={(e) => setFormData({ ...formData, velocity_target: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}