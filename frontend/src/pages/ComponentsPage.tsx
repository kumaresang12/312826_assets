import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, get_component, list_waves, list_test_results, create_test_result, delete_test_result } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, WaveResponse, TestResultResponse, TestResultCreate, ComponentStatus, Complexity, TestType, TestStatus } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS, TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPillClass(status: ComponentStatus): string {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'testing': return 'pill pill-yellow';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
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
function getCoverageClass(coverage: number): string {
  if (coverage >= 85) return 'progress-green';
  if (coverage >= 50) return 'progress-yellow';
  return 'progress-red';
}
export default function ComponentsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ status: searchParams.get('status') as ComponentStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', complexity: 'medium', status: 'pending' });
  const [testForm, setTestForm] = useState<TestResultCreate>({ component_id: '', test_type: 'unit', status: 'passed', executed_at: new Date().toISOString().slice(0, 16) });
  const [detailComponent, setDetailComponent] = useState<ComponentResponse | null>(null);
  const [detailTests, setDetailTests] = useState<TestResultResponse[]>([]);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const [comps, wavesData] = await Promise.all([
        list_components({ ...params, page, page_size: 20 }),
        list_waves({ page_size: 100 }),
      ]);
      setComponents(comps.items);
      setTotalPages(comps.total_pages);
      setWaves(wavesData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (compId: string) => {
    try {
      const [comp, tests, wavesData] = await Promise.all([
        get_component(compId),
        list_test_results({ component_id: compId, page_size: 100 }),
        list_waves({ page_size: 100 }),
      ]);
      setDetailComponent(comp);
      setDetailTests(tests.items);
      setWaves(wavesData.items);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      loadComponents(filters);
    }
  }, [id, filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditingComponent(null);
    setForm({ name: '', angular_path: '', complexity: 'medium', status: 'pending' });
    setShowModal(true);
  };
  const openEdit = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({
      name: comp.name,
      description: comp.description || '',
      angular_path: comp.angular_path,
      react_path: comp.react_path || '',
      complexity: comp.complexity,
      wave_id: comp.wave_id,
      dependencies: comp.dependencies || '',
      status: comp.status,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingComponent) {
        const updated = await update_component(editingComponent.id, form as ComponentUpdate);
        setComponents((c) => c.map((x) => (x.id === updated.id ? updated : x)));
        if (detailComponent?.id === updated.id) setDetailComponent(updated);
        setToast('Component updated successfully');
      } else {
        const created = await create_component(form);
        setComponents((c) => [...c, created]);
        setToast('Component created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (comp: ComponentResponse) => {
    if (!window.confirm(`Delete component "${comp.name}"?`)) return;
    try {
      await delete_component(comp.id);
      setComponents((c) => c.filter((x) => x.id !== comp.id));
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (comp: ComponentResponse, status: ComponentStatus) => {
    try {
      const updated = await update_component(comp.id, { status });
      setComponents((c) => c.map((x) => (x.id === updated.id ? updated : x)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openTestCreate = () => {
    setTestForm({ component_id: detailComponent?.id || '', test_type: 'unit', status: 'passed', executed_at: new Date().toISOString().slice(0, 16) });
    setShowTestModal(true);
  };
  const handleTestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_test_result({ ...testForm, executed_at: new Date(testForm.executed_at).toISOString() });
      setDetailTests((t) => [...t, created]);
      setShowTestModal(false);
      setToast('Test result added successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleTestDelete = async (test: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(test.id);
      setDetailTests((t) => t.filter((x) => x.id !== test.id));
      setToast('Test result deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (id && detailComponent) {
    return (
      <div>
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{detailComponent.name}</h1>
            <div className="detail-meta">
              <span className={getStatusPillClass(detailComponent.status)}>{detailComponent.status}</span>
              <span className={getComplexityPillClass(detailComponent.complexity)}>{detailComponent.complexity}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/components')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(detailComponent)}>Edit Component</button>
          </div>
        </div>
        <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div className="detail-grid">
            <div className="detail-item"><label>Description</label><span>{detailComponent.description || '—'}</span></div>
            <div className="detail-item"><label>Angular Path</label><span>{detailComponent.angular_path}</span></div>
            <div className="detail-item"><label>React Path</label><span>{detailComponent.react_path || '—'}</span></div>
            <div className="detail-item"><label>Wave</label><span>{detailComponent.wave_name || '—'}</span></div>
            <div className="detail-item"><label>Dependencies</label><span>{detailComponent.dependencies || '—'}</span></div>
            <div className="detail-item">
              <label>Test Coverage</label>
              <span>
                <div className="progress-bar"><div className={`progress-fill ${getCoverageClass(detailComponent.test_coverage)}`} style={{ width: `${detailComponent.test_coverage}%` }} /></div>
                {detailComponent.test_coverage}%
              </span>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="section-title" style={{ margin: 0 }}>Test Results</h2>
            <button className="btn btn-primary btn-sm" onClick={openTestCreate}>+ Add Test Result</button>
          </div>
          {detailTests.length === 0 ? (
            <div className="empty-state"><p>No test results yet.</p></div>
          ) : (
            <DataTable
              data={detailTests}
              columns={[
                { key: 'test_type', header: 'Type' },
                { key: 'status', header: 'Status', render: (v) => <span className={`pill ${v === 'passed' ? 'pill-green' : v === 'failed' ? 'pill-red' : 'pill-gray'}`}>{String(v)}</span> },
                { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '—' },
                { key: 'duration_ms', header: 'Duration', render: (v) => v !== null ? `${v}ms` : '—' },
                { key: 'executed_at', header: 'Executed', render: (v) => new Date(String(v)).toLocaleString() },
                { key: 'id', header: 'Actions', render: (_, row) => (
                  <button className="btn btn-icon" onClick={() => handleTestDelete(row)} title="Delete">🗑️</button>
                )},
              ]}
            />
          )}
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Component</h2>
                <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path *</label>
                  <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity *</label>
                  <select className="form-select" value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                    {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}>
                    <option value="">No Wave</option>
                    {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Dependencies</label>
                  <textarea className="form-textarea" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {showTestModal && (
          <div className="modal-overlay" onClick={() => setShowTestModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Add Test Result</h2>
                <button className="btn btn-icon" onClick={() => setShowTestModal(false)}>✕</button>
              </div>
              <form onSubmit={handleTestSubmit}>
                <div className="form-group">
                  <label className="form-label">Test Type *</label>
                  <select className="form-select" value={testForm.test_type} onChange={(e) => setTestForm({ ...testForm, test_type: e.target.value as TestType })}>
                    {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select className="form-select" value={testForm.status} onChange={(e) => setTestForm({ ...testForm, status: e.target.value as TestStatus })}>
                    {TEST_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Executed At *</label>
                  <input className="form-input" type="datetime-local" value={testForm.executed_at} onChange={(e) => setTestForm({ ...testForm, executed_at: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (ms)</label>
                  <input className="form-input" type="number" min="0" value={testForm.duration_ms || ''} onChange={(e) => setTestForm({ ...testForm, duration_ms: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage %</label>
                  <input className="form-input" type="number" min="0" max="100" value={testForm.coverage_percent || ''} onChange={(e) => setTestForm({ ...testForm, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Error Message</label>
                  <textarea className="form-textarea" value={testForm.error_message || ''} onChange={(e) => setTestForm({ ...testForm, error_message: e.target.value })} />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowTestModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Add</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'complexity', header: 'Complexity', render: (v, row) => <span className={getComplexityPillClass(row.complexity)}>{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={getStatusPillClass(row.status)}
          style={{ cursor: 'pointer' }}
          value={row.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleStatusChange(row, e.target.value as ComponentStatus)}
        >
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ),
    },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '—' },
    {
      key: 'test_coverage',
      header: 'Coverage',
      render: (v) => (
        <span>
          <div className="progress-bar"><div className={`progress-fill ${getCoverageClass(Number(v))}`} style={{ width: `${v}%` }} /></div>
          {v}%
        </span>
      ),
    },
    { key: 'angular_path', header: 'Angular Path' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search components..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.wave_id || ''} onChange={(e) => { setFilters((f) => ({ ...f, wave_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Waves</option>
          {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as ComponentStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-input" value={filters.complexity || ''} onChange={(e) => { setFilters((f) => ({ ...f, complexity: e.target.value as Complexity || undefined })); setPage(1); }}>
          <option value="">All Complexities</option>
          {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        {error && <div className="empty-state"><p>Error: {error}</p></div>}
        <DataTable
          data={components}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/components/${row.id}`)}
          emptyMessage="No components found. Create your first component."
        />
        {components.length > 0 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path *</label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select className="form-select" value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}>
                  <option value="">No Wave</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <textarea className="form-textarea" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingComponent ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}