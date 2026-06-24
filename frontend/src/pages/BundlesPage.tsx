import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_bundles, create_bundle, update_bundle, delete_bundle, list_waves } from '../api-client';
import { BUNDLE_COMPLEXITY_OPTIONS, BUNDLE_STATUS_OPTIONS, MIGRATION_APPROACH_OPTIONS } from '../types';
import type { BundleResponse, BundleCreate, BundleUpdate, BundleListParams, BundleComplexity, BundleStatus, MigrationApproach, WaveResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getComplexityPill(c: BundleComplexity) {
  const cls = c === 'low' ? 'pill-green' : c === 'medium' ? 'pill-yellow' : c === 'high' ? 'pill-orange' : 'pill-red';
  return <span className={`pill ${cls}`}>{c}</span>;
}

function getStatusPill(s: BundleStatus) {
  const cls = s === 'pending' ? 'pill-gray' : s === 'migrating' ? 'pill-blue' : s === 'testing' ? 'pill-purple' : s === 'deployed' ? 'pill-green' : 'pill-red';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
}

export default function BundlesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bundles, setBundles] = useState<BundleResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editBundle, setEditBundle] = useState<BundleResponse | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filters, setFilters] = useState<BundleListParams>({
    wave_id: searchParams.get('wave_id') || undefined,
    status: (searchParams.get('status') as BundleStatus) || undefined,
    complexity: (searchParams.get('complexity') as BundleComplexity) || undefined,
    search: searchParams.get('search') || undefined
  });
  const [form, setForm] = useState<BundleCreate>({
    name: '',
    source_service: '',
    description: '',
    complexity: 'medium',
    wave_id: null,
    endpoint_count: 0,
    estimated_hours: undefined,
    migration_approach: 'strangler',
    notes: ''
  });

  const loadBundles = async (params: BundleListParams) => {
    setLoading(true);
    try {
      const data = await list_bundles(params);
      setBundles(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadWaves = async () => {
    try {
      const data = await list_waves({ page_size: 100 });
      setWaves(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadWaves();
  }, []);

  useEffect(() => {
    loadBundles(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof BundleListParams, value: string) => {
    if (key === 'search') {
      if (debounceTimer) clearTimeout(debounceTimer);
      const timer = setTimeout(() => {
        updateFilters(key, value);
      }, 300);
      setDebounceTimer(timer);
    } else {
      updateFilters(key, value);
    }
  };

  const updateFilters = (key: keyof BundleListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  };

  const openCreate = () => {
    setEditBundle(null);
    setForm({
      name: '',
      source_service: '',
      description: '',
      complexity: 'medium',
      wave_id: filters.wave_id || null,
      endpoint_count: 0,
      estimated_hours: undefined,
      migration_approach: 'strangler',
      notes: ''
    });
    setShowModal(true);
  };

  const openEdit = (bundle: BundleResponse) => {
    setEditBundle(bundle);
    setForm({
      name: bundle.name,
      source_service: bundle.source_service,
      description: bundle.description || '',
      complexity: bundle.complexity,
      wave_id: bundle.wave_id,
      endpoint_count: bundle.endpoint_count,
      estimated_hours: bundle.estimated_hours || undefined,
      migration_approach: bundle.migration_approach,
      notes: bundle.notes || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editBundle) {
        const updateData: BundleUpdate = {
          name: form.name,
          source_service: form.source_service,
          description: form.description,
          complexity: form.complexity,
          wave_id: form.wave_id,
          endpoint_count: form.endpoint_count,
          estimated_hours: form.estimated_hours,
          migration_approach: form.migration_approach,
          notes: form.notes
        };
        await update_bundle(String(editBundle.id), updateData);
        setToast('Bundle updated successfully');
      } else {
        await create_bundle(form);
        setToast('Bundle created successfully');
      }
      setShowModal(false);
      loadBundles(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string | number) => {
    if (!window.confirm('Are you sure you want to delete this bundle?')) return;
    try {
      await delete_bundle(String(id));
      setToast('Bundle deleted successfully');
      loadBundles(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<BundleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_service', header: 'Source Service' },
    { key: 'complexity', header: 'Complexity', render: (v) => getComplexityPill(v as BundleComplexity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as BundleStatus) },
    { key: 'migration_approach', header: 'Approach', render: (v) => <span>{String(v).replace('_', ' ')}</span> },
    { key: 'endpoint_count', header: 'Endpoints' },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '—' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Bundles</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Bundle</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search bundles..."
            defaultValue={filters.search || ''}
            onChange={e => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select
            className="filter-select"
            value={filters.wave_id || ''}
            onChange={e => handleFilterChange('wave_id', e.target.value)}
          >
            <option value="">All Waves</option>
            {waves.map(w => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {BUNDLE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select
            className="filter-select"
            value={filters.complexity || ''}
            onChange={e => handleFilterChange('complexity', e.target.value)}
          >
            <option value="">All Complexities</option>
            {BUNDLE_COMPLEXITY_OPTIONS.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading bundles...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable
            data={bundles}
            columns={columns}
            emptyMessage="No bundles found. Create your first bundle to get started."
            actions={(bundle) => (
              <>
                <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate(`/bundles/${bundle.id}`)}>View</button>
                <button className="icon-btn" onClick={() => openEdit(bundle)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(bundle.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editBundle ? 'Edit Bundle' : 'Create Bundle'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Source Service</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.source_service}
                    onChange={e => setForm({ ...form, source_service: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    maxLength={500}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Complexity</label>
                  <select
                    className="form-select"
                    value={form.complexity}
                    onChange={e => setForm({ ...form, complexity: e.target.value as BundleComplexity })}
                    required
                  >
                    {BUNDLE_COMPLEXITY_OPTIONS.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select
                    className="form-select"
                    value={form.wave_id || ''}
                    onChange={e => setForm({ ...form, wave_id: e.target.value || null })}
                  >
                    <option value="">No Wave</option>
                    {waves.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Endpoint Count</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.endpoint_count || 0}
                    onChange={e => setForm({ ...form, endpoint_count: Number(e.target.value) })}
                    min={0}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.estimated_hours || ''}
                    onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })}
                    min={0}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Approach</label>
                  <select
                    className="form-select"
                    value={form.migration_approach}
                    onChange={e => setForm({ ...form, migration_approach: e.target.value as MigrationApproach })}
                  >
                    {MIGRATION_APPROACH_OPTIONS.map(a => (
                      <option key={a} value={a}>{a.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editBundle ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}