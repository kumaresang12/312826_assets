import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_applications, get_waves, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, Complexity, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [formData, setFormData] = useState<ApplicationCreate>({ name: '', wave_id: '', complexity: 'low', cpp_lines_of_code: 1000 });
  const [filters, setFilters] = useState<ApplicationListParams>({
    wave_id: searchParams.get('wave_id') || undefined,
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    complexity: (searchParams.get('complexity') as Complexity) || undefined,
    search: searchParams.get('search') || '',
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadWaves = async () => {
      try {
        const data = await get_waves({ page_size: 100 });
        setWaves(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadWaves();
  }, []);
  const loadApplications = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const data = await get_applications(params);
      setApplications(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApplications(filters);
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
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(prev => { value ? prev.set('search', value) : prev.delete('search'); return prev; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(prev => { value ? prev.set(key, value) : prev.delete(key); return prev; });
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as ApplicationListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const openCreateModal = () => {
    setFormData({ name: '', wave_id: waves[0]?.id || '', complexity: 'low', cpp_lines_of_code: 1000 });
    setEditingApp(null);
    setModalMode('create');
  };
  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app);
    setFormData({
      name: app.name,
      wave_id: app.wave_id,
      complexity: app.complexity,
      cpp_lines_of_code: app.cpp_lines_of_code,
      description: app.description,
      dependencies: app.dependencies,
      owner: app.owner
    });
    setModalMode('edit');
  };
  const handleSubmit = async () => {
    try {
      if (modalMode === 'create') {
        const created = await create_application(formData);
        setApplications(a => [...a, created]);
        setToast({ type: 'success', message: 'Application created successfully' });
      } else if (modalMode === 'edit' && editingApp) {
        const updateData: ApplicationUpdate = {
          ...formData,
          status: editingApp.status,
          test_coverage: editingApp.test_coverage,
          performance_variance: editingApp.performance_variance
        };
        const updated = await update_application(editingApp.id, updateData);
        setApplications(a => a.map(x => x.id === updated.id ? updated : x));
        setToast({ type: 'success', message: 'Application updated successfully' });
      }
      setModalMode(null);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_application(id);
      setApplications(a => a.filter(x => x.id !== id));
      setToast({ type: 'success', message: 'Application deleted successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getComplexityPill = (complexity: Complexity) => {
    const colors: Record<Complexity, string> = {
      low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red'
    };
    return <span className={`pill ${colors[complexity]}`}>{complexity}</span>;
  };
  const getCoverageClass = (coverage?: number) => {
    if (coverage === undefined) return 'gray';
    if (coverage >= 85) return 'green';
    if (coverage >= 70) return 'yellow';
    return 'red';
  };
  const getVarianceClass = (variance?: number) => {
    if (variance === undefined) return '';
    const abs = Math.abs(variance);
    if (abs <= 10) return 'variance-positive';
    if (abs <= 15) return 'variance-warning';
    return 'variance-negative';
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave', render: (_, row) => row.wave_name || '-' },
    { key: 'complexity', header: 'Complexity', render: (_, row) => getComplexityPill(row.complexity) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'cpp_lines_of_code', header: 'LOC', render: (_, row) => row.cpp_lines_of_code.toLocaleString() },
    {
      key: 'test_coverage', header: 'Coverage',
      render: (_, row) => row.test_coverage !== undefined ? (
        <div className="coverage-cell">
          <span>{row.test_coverage.toFixed(1)}%</span>
          <div className="progress-bar"><div className={`progress-fill ${getCoverageClass(row.test_coverage)}`} style={{ width: `${row.test_coverage}%` }} /></div>
        </div>
      ) : '-'
    },
    {
      key: 'performance_variance', header: 'Perf Variance',
      render: (_, row) => row.performance_variance !== undefined ? (
        <span className={getVarianceClass(row.performance_variance)}>
          {row.performance_variance >= 0 ? '+' : ''}{row.performance_variance.toFixed(1)}%
        </span>
      ) : '-'
    },
    {
      key: 'quality_gate_passed', header: 'Gate',
      render: (_, row) => row.quality_gate_passed !== undefined ? (
        <span className={`gate-badge ${row.quality_gate_passed ? 'passed' : 'failed'}`}>
          {row.quality_gate_passed ? '✓' : '✗'}
        </span>
      ) : '-'
    },
    {
      key: 'id', header: 'Actions', sortable: false,
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Application</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search applications..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.wave_id || ''} onChange={e => handleFilterChange('wave_id', e.target.value)}>
          <option value="">All Waves</option>
          {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => handleFilterChange('complexity', e.target.value)}>
          <option value="">All Complexities</option>
          {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <DataTable data={applications} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} loading={loading} emptyMessage="No applications found. Create your first application to get started." />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {applications.length} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalMode && (
        <div className="modal-overlay" onClick={() => setModalMode(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === 'create' ? 'Create Application' : 'Edit Application'}</h2>
              <button className="icon-btn" onClick={() => setModalMode(null)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={formData.wave_id} onChange={e => setFormData(f => ({ ...f, wave_id: e.target.value }))}>
                  <option value="">Select Wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={formData.complexity} onChange={e => setFormData(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">C++ Lines of Code</label>
                <input type="number" className="form-input" value={formData.cpp_lines_of_code} onChange={e => setFormData(f => ({ ...f, cpp_lines_of_code: Number(e.target.value) }))} min={1} />
              </div>
              {modalMode === 'edit' && editingApp && (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editingApp.status} onChange={e => setEditingApp(a => a ? { ...a, status: e.target.value as ApplicationStatus } : null)}>
                      {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Coverage (%)</label>
                    <input type="number" className="form-input" value={editingApp.test_coverage ?? ''} onChange={e => setEditingApp(a => a ? { ...a, test_coverage: e.target.value ? Number(e.target.value) : undefined } : null)} min={0} max={100} step={0.1} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Performance Variance (%)</label>
                    <input type="number" className="form-input" value={editingApp.performance_variance ?? ''} onChange={e => setEditingApp(a => a ? { ...a, performance_variance: e.target.value ? Number(e.target.value) : undefined } : null)} min={-100} max={100} step={0.1} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <textarea className="form-textarea" value={formData.dependencies || ''} onChange={e => setFormData(f => ({ ...f, dependencies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={formData.owner || ''} onChange={e => setFormData(f => ({ ...f, owner: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalMode(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{modalMode === 'create' ? 'Create' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}