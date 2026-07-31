import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_features, create_feature, update_feature, delete_feature, list_phases } from '../api-client';
import type { FeatureResponse, FeatureCreate, FeatureUpdate, FeatureStatus, Complexity, FeatureListParams, PhaseResponse } from '../types';
import { FEATURE_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getStatusPillClass(status: FeatureStatus): string {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'testing': return 'pill pill-yellow';
    case 'completed': return 'pill pill-green';
    case 'rolled_back': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
function getComplexityPillClass(complexity: Complexity): string {
  switch (complexity) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
export default function FeaturesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [features, setFeatures] = useState<FeatureResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<FeatureListParams>({
    search: '',
    phase_id: '',
    status: (searchParams.get('status') as FeatureStatus) || '',
    complexity: '',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFeature, setEditingFeature] = useState<FeatureResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<FeatureCreate>({
    name: '',
    description: '',
    phase_id: '',
    complexity: 'low',
    angular_components_count: undefined,
    estimated_hours: undefined,
    assigned_developer: '',
    status: 'pending',
  });
  const fetchFeatures = async (params: FeatureListParams) => {
    setLoading(true);
    setError(null);
    try {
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
  const fetchPhases = async () => {
    try {
      const data = await list_phases();
      setPhases(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    fetchPhases();
  }, []);
  useEffect(() => {
    fetchFeatures(filters);
  }, [filters.phase_id, filters.status, filters.complexity, filters.page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
      fetchFeatures({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditingFeature(null);
    setForm({
      name: '',
      description: '',
      phase_id: phases.length > 0 ? phases[0].id : '',
      complexity: 'low',
      angular_components_count: undefined,
      estimated_hours: undefined,
      assigned_developer: '',
      status: 'pending',
    });
    setModalOpen(true);
  };
  const openEditModal = (feature: FeatureResponse) => {
    setEditingFeature(feature);
    setForm({
      name: feature.name,
      description: feature.description || '',
      phase_id: feature.phase_id,
      complexity: feature.complexity,
      angular_components_count: feature.angular_components_count ?? undefined,
      estimated_hours: feature.estimated_hours ?? undefined,
      assigned_developer: feature.assigned_developer || '',
      status: feature.status,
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
          description: form.description || undefined,
          phase_id: form.phase_id,
          complexity: form.complexity,
          angular_components_count: form.angular_components_count,
          estimated_hours: form.estimated_hours,
          assigned_developer: form.assigned_developer || undefined,
          status: form.status,
        };
        const updated = await update_feature(editingFeature.id, updateData);
        setFeatures(features.map(f => f.id === updated.id ? updated : f));
        setToast('Feature updated successfully');
      } else {
        const created = await create_feature(form);
        setFeatures([created, ...features]);
        setToast('Feature created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this feature?')) return;
    try {
      await delete_feature(id);
      setFeatures(features.filter(f => f.id !== id));
      setToast('Feature deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<FeatureResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase_name', header: 'Phase' },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (v) => <span className={getComplexityPillClass(v as Complexity)}>{String(v)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getStatusPillClass(v as FeatureStatus)}>{String(v).replace('_', ' ')}</span>,
    },
    { key: 'test_coverage', header: 'Test Coverage', render: (v) => `${v}%` },
    { key: 'rollout_percent', header: 'Rollout %', render: (v) => `${v}%` },
    { key: 'assigned_developer', header: 'Developer', render: (v) => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Features</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Feature</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search features..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase_id || ''} onChange={e => setFilters({ ...filters, phase_id: e.target.value, page: 1 })}>
            <option value="">All Phases</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as FeatureStatus | '', page: 1 })}>
            <option value="">All</option>
            {FEATURE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity || ''} onChange={e => setFilters({ ...filters, complexity: e.target.value as Complexity | '', page: 1 })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="card"><div className="card-body"><span className="loading-spinner"></span> Loading...</div></div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <>
          <DataTable
            data={features}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => navigate(`/features/${row.id}`)} title="View">👁️</button>
                <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">Showing {features.length} of {total} features</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingFeature ? 'Edit Feature' : 'Create Feature'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={150} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase_id} onChange={e => setForm({ ...form, phase_id: e.target.value })} required>
                    <option value="">Select Phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity <span className="required">*</span></label>
                  <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })} required>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Components Count</label>
                  <input type="number" className="form-input" value={form.angular_components_count ?? ''} onChange={e => setForm({ ...form, angular_components_count: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Developer</label>
                  <input type="text" className="form-input" value={form.assigned_developer || ''} onChange={e => setForm({ ...form, assigned_developer: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as FeatureStatus })}>
                    {FEATURE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingFeature ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}