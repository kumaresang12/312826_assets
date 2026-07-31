import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_phases } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, PhaseResponse, ComponentStatus, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-yellow',
  testing: 'pill-orange',
  verified: 'pill-green',
};
const complexityPillClass: Record<Complexity, string> = {
  low: 'pill-green',
  medium: 'pill-yellow',
  high: 'pill-orange',
  critical: 'pill-red',
};
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [phaseFilter, setPhaseFilter] = useState('');
  const [complexityFilter, setComplexityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate | ComponentUpdate>({ name: '', angular_path: '', complexity: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadPhases = async () => {
    try { const data = await list_phases(); setPhases(data); } catch {}
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_components({
        search: search || undefined,
        status: statusFilter || undefined,
        phase_id: phaseFilter || undefined,
        complexity: complexityFilter || undefined,
        page,
        page_size: 20,
      });
      setComponents(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPhases(); }, []);
  useEffect(() => { loadData(); }, [statusFilter, phaseFilter, complexityFilter, page]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setPage(1); loadData(); }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', angular_path: '', complexity: 'medium' });
    setModalOpen(true);
  };
  const openEdit = (comp: ComponentResponse) => {
    setEditing(comp);
    setForm({
      name: comp.name,
      angular_path: comp.angular_path,
      react_path: comp.react_path,
      complexity: comp.complexity,
      phase_id: comp.phase_id,
      description: comp.description || '',
      estimated_hours: comp.estimated_hours || undefined,
      status: comp.status,
      actual_hours: comp.actual_hours,
      test_coverage: comp.test_coverage,
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        const updateData: ComponentUpdate = { ...form };
        await update_component(editing.id, updateData);
        setToast('Component updated successfully');
      } else {
        const createData: ComponentCreate = {
          name: form.name!,
          angular_path: form.angular_path!,
          complexity: form.complexity!,
          react_path: form.react_path,
          phase_id: form.phase_id,
          description: form.description,
          estimated_hours: form.estimated_hours,
        };
        await create_component(createData);
        setToast('Component created successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getCoverageClass = (coverage: number | null) => {
    if (coverage === null) return '';
    if (coverage < 50) return 'red';
    if (coverage < 80) return 'yellow';
    return 'green';
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${complexityPillClass[v as Complexity]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as ComponentStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'phase_name', header: 'Phase', render: (v) => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v ?? '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => v ?? '-' },
    { key: 'test_coverage', header: 'Coverage', render: (v, row) => row.test_coverage !== null ? (
      <span className="coverage-indicator">
        <span className={`coverage-dot ${getCoverageClass(row.test_coverage)}`} />
        {row.test_coverage.toFixed(1)}%
      </span>
    ) : '-' },
    { key: 'open_issues_count', header: 'Issues' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search components..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="filter-select" value={phaseFilter} onChange={(e) => { setPhaseFilter(e.target.value); setPage(1); }}>
          <option value="">All Phases</option>
          {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={complexityFilter} onChange={(e) => { setComplexityFilter(e.target.value); setPage(1); }}>
          <option value="">All Complexities</option>
          {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={components}
          columns={columns}
          loading={loading}
          emptyMessage="No components found."
          actions={(row) => (
            <>
              <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/components/${row.id}`)}>View</button>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Component' : 'Create Component'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path <span className="required">*</span></label>
                <input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity <span className="required">*</span></label>
                <select className="form-select" value={form.complexity || 'medium'} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase_id || ''} onChange={(e) => setForm({ ...form, phase_id: e.target.value || null })}>
                  <option value="">No Phase</option>
                  {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              {editing && (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={(form as ComponentUpdate).status || editing.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                      {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input className="form-input" type="number" value={(form as ComponentUpdate).actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Coverage (%)</label>
                    <input className="form-input" type="number" step="0.1" min="0" max="100" value={(form as ComponentUpdate).test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.angular_path}>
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