import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, get_defect_stats, list_components } from '../api-client';
import type { DefectResponse, DefectListParams, DefectCreate, DefectUpdate, DefectStats, ComponentResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DefectsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [stats, setStats] = useState<DefectStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [createForm, setCreateForm] = useState<DefectCreate>({ title: '', component_id: '', severity: 'major' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [res, st, compRes] = await Promise.all([list_defects(params), get_defect_stats(), list_components({ page_size: 100 })]);
      setItems(res.items);
      setStats(st);
      setComponents(compRes.items);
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
      await create_defect(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', component_id: '', severity: 'major' });
      setToast('Defect created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: DefectResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      assigned_to: item.assigned_to ?? undefined,
      resolution_notes: item.resolution_notes ?? undefined,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_defect(editItem.id, editForm);
      setShowEditModal(false);
      setEditItem(null);
      setToast('Defect updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: DefectResponse) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(item.id);
      setToast('Defect deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Defect</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Defects</div>
            <div className="stat-value">{stats.total_defects}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Open Defects</div>
            <div className="stat-value">{stats.open_defects}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Escape Rate</div>
            <div className="stat-value">{stats.escape_rate_percent?.toFixed(1) ?? 0}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">By Severity</div>
            <div className="stat-breakdown">
              {Object.entries(stats.by_severity).map(([k, v]) => (
                <span key={k} className="stat-breakdown-item">{k}: {v}</span>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by title..."
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined }))}
        >
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value as DefectListParams['severity'] || undefined }))}
        >
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as DefectListParams['status'] || undefined }))}
        >
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable<DefectResponse>
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/defects/${row.id}`)}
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
              <h2 className="modal-title">Add Defect</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  className="form-input"
                  value={createForm.title}
                  onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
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
                <label className="form-label required">Component</label>
                <select
                  className="form-select"
                  value={createForm.component_id}
                  onChange={(e) => setCreateForm((f) => ({ ...f, component_id: e.target.value }))}
                >
                  <option value="">Select component...</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select
                  className="form-select"
                  value={createForm.severity}
                  onChange={(e) => setCreateForm((f) => ({ ...f, severity: e.target.value as DefectCreate['severity'] }))}
                >
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input
                  className="form-input"
                  value={createForm.reported_by || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, reported_by: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input
                  className="form-input"
                  value={createForm.assigned_to || ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, assigned_to: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.title || !createForm.component_id}>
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
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                />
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
                <label className="form-label">Severity</label>
                <select
                  className="form-select"
                  value={editForm.severity || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, severity: e.target.value as DefectUpdate['severity'] }))}
                >
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DefectUpdate['status'] }))}
                >
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input
                  className="form-input"
                  value={editForm.assigned_to || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, assigned_to: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.resolution_notes || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, resolution_notes: e.target.value }))}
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