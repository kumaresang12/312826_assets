import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_features, create_feature, update_feature, delete_feature, list_waves } from '../api-client';
import type { FeatureResponse, FeatureCreate, FeatureUpdate, FeatureListParams, WaveResponse, FeaturePriority, FeatureStatus } from '../types';
import { FEATURE_PRIORITY_OPTIONS, FEATURE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function FeaturesPage() {
  const navigate = useNavigate();
  const [features, setFeatures] = useState<FeatureResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<FeatureListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFeature, setEditingFeature] = useState<FeatureResponse | null>(null);
  const [form, setForm] = useState<FeatureCreate>({
    name: '',
    description: '',
    wave_id: '',
    priority: 'medium',
    angular_component: '',
    react_component: '',
    estimated_hours: undefined,
    assigned_to: '',
  });
  const [saving, setSaving] = useState(false);
  const loadFeatures = async (params: FeatureListParams) => {
    try {
      setLoading(true);
      const data = await list_features(params);
      setFeatures(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadFeatures(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300));
  };
  const openCreateModal = () => {
    setEditingFeature(null);
    setForm({
      name: '',
      description: '',
      wave_id: waves.length > 0 ? waves[0].id : '',
      priority: 'medium',
      angular_component: '',
      react_component: '',
      estimated_hours: undefined,
      assigned_to: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (feature: FeatureResponse) => {
    setEditingFeature(feature);
    setForm({
      name: feature.name,
      description: feature.description || '',
      wave_id: feature.wave_id,
      priority: feature.priority,
      angular_component: feature.angular_component || '',
      react_component: feature.react_component || '',
      estimated_hours: feature.estimated_hours || undefined,
      assigned_to: feature.assigned_to || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingFeature) {
        const updateData: FeatureUpdate = {
          name: form.name,
          description: form.description,
          wave_id: form.wave_id,
          priority: form.priority,
          angular_component: form.angular_component,
          react_component: form.react_component,
          estimated_hours: form.estimated_hours,
          assigned_to: form.assigned_to,
        };
        const updated = await update_feature(editingFeature.id, updateData);
        setFeatures(features.map((f) => (f.id === updated.id ? updated : f)));
        setToast('Feature updated successfully');
      } else {
        await create_feature(form);
        loadFeatures(filters);
        setToast('Feature created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (feature: FeatureResponse) => {
    if (!window.confirm(`Delete feature "${feature.name}"?`)) return;
    try {
      await delete_feature(feature.id);
      loadFeatures(filters);
      setToast('Feature deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getCoverageBadgeClass = (coverage: number) => {
    if (coverage < 50) return 'coverage-low';
    if (coverage < 80) return 'coverage-medium';
    return 'coverage-high';
  };
  const columns: Column<FeatureResponse>[] = [
    { key: 'feature_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'test_coverage', header: 'Coverage', render: (v, row) => <span className={`coverage-badge ${getCoverageBadgeClass(row.test_coverage)}`}>{row.test_coverage}%</span> },
    { key: 'defect_count', header: 'Defects' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => navigate(`/features/${row.id}`)} title="View">👁️</button>
        <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn-icon delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Features</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Feature</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search features..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.wave_id || ''} onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Waves</option>
          {waves.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as FeatureStatus | undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {FEATURE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: (e.target.value || undefined) as FeaturePriority | undefined, page: 1 })}>
          <option value="">All Priorities</option>
          {FEATURE_PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>
      {error && <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>}
      {loading && features.length === 0 && <div className="loading"><div className="spinner"></div></div>}
      {!loading && !error && features.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">⚡</div>
          <div className="empty-state-text">No features found</div>
          <button className="btn btn-primary" onClick={openCreateModal}>Create First Feature</button>
        </div>
      )}
      {features.length > 0 && (
        <>
          <div className="card">
            <DataTable<FeatureResponse> data={features} columns={columns} keyField="id" />
          </div>
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingFeature ? 'Edit Feature' : 'Create Feature'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={200} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" value={form.wave_id} onChange={(e) => setForm({ ...form, wave_id: e.target.value })} required>
                    <option value="">Select Wave</option>
                    {waves.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as FeaturePriority })} required>
                    {FEATURE_PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Component</label>
                  <input type="text" className="form-input" value={form.angular_component || ''} onChange={(e) => setForm({ ...form, angular_component: e.target.value })} maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Component</label>
                  <input type="text" className="form-input" value={form.react_component || ''} onChange={(e) => setForm({ ...form, react_component: e.target.value })} maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input type="text" className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} maxLength={100} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editingFeature ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}