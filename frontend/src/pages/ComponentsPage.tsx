import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, get_component_stats } from '../api-client';
import type { ComponentResponse, ComponentListParams, ComponentCreate, ComponentUpdate, ComponentStats } from '../types';
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [stats, setStats] = useState<ComponentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreate>({ name: '', priority: 'P1' });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [res, st] = await Promise.all([list_components(params), get_component_stats()]);
      setItems(res.items);
      setStats(st);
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
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val || undefined }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_component(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', priority: 'P1' });
      setToast('Component created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setEditForm({
      description: item.description,
      priority: item.priority,
      status: item.status,
      assigned_team: item.assigned_team,
      rollout_percentage: item.rollout_percentage,
      current_bundle_size_kb: item.current_bundle_size_kb ?? undefined,
      lighthouse_score: item.lighthouse_score ?? undefined,
      test_coverage_percent: item.test_coverage_percent ?? undefined,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_component(editItem.id, editForm);
      setShowEditModal(false);
      setEditItem(null);
      setToast('Component updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(item.id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v).replace('_', ' ')}</span> },
    {
      key: 'rollout_percentage',
      header: 'Rollout',
      render: (v) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: '60px' }}>
            <div className="progress-fill" style={{ width: `${Number(v)}%` }} />
          </div>
          <span>{Number(v)}%</span>
        </div>
      ),
    },
    { key: 'test_coverage_percent', header: 'Coverage', render: (v) => (v !== null ? `${Number(v).toFixed(1)}%` : '-') },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => (v !== null ? String(v) : '-') },
    { key: 'assigned_team', header: 'Team', render: (v) => v || '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Component</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Components</div>
            <div className="stat-value">{stats.total_components}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">By Status</div>
            <div className="stat-breakdown">
              {Object.entries(stats.by_status).map(([k, v]) => (
                <span key={k} className="stat-breakdown-item">{k}: {v}</span>
              ))}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">By Priority</div>
            <div className="stat-breakdown">
              {Object.entries(stats.by_priority).map(([k, v]) => (
                <span key={k} className="stat-breakdown-item">{k}: {v}</span>
              ))}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Avg Coverage</div>
            <div className="stat-value">{stats.avg_test_coverage?.toFixed(1) ?? 0}%</div>
          </div>
        </div>
      )}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ComponentListParams['status'] || undefined }))}
        >
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as ComponentListParams['priority'] || undefined }))}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable<ComponentResponse>
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/components/${row.id}`)}
            actions={(row) => (
              <>
                <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
                <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              </>
            )}
          />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Component</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={createForm.priority}
                  onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value as ComponentCreate['priority'] }))}
                >
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input
                  className="form-input"
                  value={createForm.assigned_team || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, assigned_team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Original Bundle Size (KB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.original_bundle_size_kb || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, original_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.target_bundle_size_kb || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, target_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editItem.name} readOnly />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as ComponentUpdate['priority'] }))}
                >
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}
                >
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input
                  className="form-input"
                  value={editForm.assigned_team || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, assigned_team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  value={editForm.rollout_percentage ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, rollout_percentage: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Bundle Size (KB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.current_bundle_size_kb ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, current_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  value={editForm.lighthouse_score ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, lighthouse_score: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-input"
                  value={editForm.test_coverage_percent ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, test_coverage_percent: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}