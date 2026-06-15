import { useState, useEffect } from 'react';
import { list_components, list_waves, list_team_members, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, WaveResponse, TeamMemberResponse, ComponentStatus, Module, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, MODULE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

interface ComponentFormState extends ComponentCreateRequest {
  status?: ComponentStatus;
}

export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState({ search: '', wave_id: '', module: '' as Module | '', status: '' as ComponentStatus | '', complexity: '' as Complexity | '' });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentFormState>({ wave_id: '', name: '', angular_path: '', module: 'settings', complexity: 'medium', estimated_hours: 8 });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [compData, waveData, memberData] = await Promise.all([
        list_components({ ...filters, page, page_size: pageSize, search: filters.search || undefined, wave_id: filters.wave_id || undefined, module: filters.module || undefined, status: filters.status || undefined, complexity: filters.complexity || undefined }),
        list_waves(),
        list_team_members()
      ]);
      setComponents(compData.items || []);
      setTotal(compData.total || 0);
      setWaves(waveData.items || []);
      setMembers(memberData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [page, filters.wave_id, filters.module, filters.status, filters.complexity]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => loadData(), 300));
    return () => { if (debounce) clearTimeout(debounce); };
  }, [filters.search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const createData: ComponentCreateRequest = { wave_id: form.wave_id, name: form.name, angular_path: form.angular_path, module: form.module, complexity: form.complexity, estimated_hours: form.estimated_hours, react_path: form.react_path, assigned_to_id: form.assigned_to_id, has_websocket: form.has_websocket, has_redux_bridge: form.has_redux_bridge, notes: form.notes };
      const created = await create_component(createData);
      setComponents([...components, created]);
      setShowModal(false);
      resetForm();
      setToast('Component created successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: ComponentUpdateRequest = { status: form.status, complexity: form.complexity, assigned_to_id: form.assigned_to_id, notes: form.notes };
      const updated = await update_component(editing.id, updateData);
      setComponents(components.map(c => c.id === updated.id ? updated : c));
      setEditing(null);
      setShowModal(false);
      setToast('Component updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      setToast('Component deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (comp: ComponentResponse, newStatus: ComponentStatus) => {
    try {
      const updated = await update_component(comp.id, { status: newStatus });
      setComponents(components.map(c => c.id === updated.id ? updated : c));
    } catch (e) { setToast((e as Error).message); }
  };
  const resetForm = () => setForm({ wave_id: waves[0]?.id || '', name: '', angular_path: '', module: 'settings', complexity: 'medium', estimated_hours: 8 });
  const openEdit = (comp: ComponentResponse) => {
    setEditing(comp);
    setForm({ wave_id: comp.wave_id, name: comp.name, angular_path: comp.angular_path, react_path: comp.react_path, module: comp.module, complexity: comp.complexity, assigned_to_id: comp.assigned_to_id, has_websocket: comp.has_websocket, has_redux_bridge: comp.has_redux_bridge, estimated_hours: comp.estimated_hours, notes: comp.notes, status: comp.status });
    setShowModal(true);
  };
  const statusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', migrated: 'cyan', testing: 'yellow', verified: 'green', blocked: 'red' };
  const complexityColors: Record<string, string> = { low: 'green', medium: 'yellow', high: 'orange', critical: 'red' };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', render: v => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'module', header: 'Module', render: v => <span className="pill blue">{String(v)}</span> },
    { key: 'wave_id', header: 'Wave', render: (_, row) => { const wave = waves.find(w => w.id === row.wave_id); return wave ? `Wave ${wave.wave_number}` : '-'; } },
    { key: 'status', header: 'Status', render: (v, row) => <StatusPill value={v as ComponentStatus} onChange={s => handleStatusChange(row, s)} colors={statusColors} options={COMPONENT_STATUS_OPTIONS as unknown as ComponentStatus[]} /> },
    { key: 'complexity', header: 'Complexity', render: v => <span className={`pill ${complexityColors[String(v)] || 'gray'}`}>{String(v)}</span> },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v ? String(v) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span> },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v ?? '-' },
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Components</h1><p className="page-subtitle">{total} components tracked</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); resetForm(); setShowModal(true); }}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search components..." value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module} onChange={e => setFilters({ ...filters, module: e.target.value as Module | '' })}>
            <option value="">All Modules</option>
            {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value as ComponentStatus | '' })}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="select" value={filters.complexity} onChange={e => setFilters({ ...filters, complexity: e.target.value as Complexity | '' })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={components} columns={columns} loading={loading} emptyMessage="No components found." actions={row => (
        <>
          <button className="action-btn edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const pageNum = i + 1;
              return <button key={pageNum} className={`pagination-btn ${page === pageNum ? 'active' : ''}`} onClick={() => setPage(pageNum)}>{pageNum}</button>;
            })}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-input" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })} disabled={!!editing}>
                    <option value="">Select Wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Module</label>
                  <select className="form-input" value={form.module} onChange={e => setForm({ ...form, module: e.target.value as Module })} disabled={!!editing}>
                    {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} disabled={!!editing} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input type="text" className="form-input" value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} disabled={!!editing} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Complexity</label>
                  <select className="form-input" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-input" value={form.assigned_to_id || ''} onChange={e => setForm({ ...form, assigned_to_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Estimated Hours</label>
                  <input type="number" className="form-input" min={0} value={form.estimated_hours} onChange={e => setForm({ ...form, estimated_hours: Number(e.target.value) })} disabled={!!editing} />
                </div>
                {editing && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || 'pending'} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="form-row">
                <div className="checkbox-group">
                  <input type="checkbox" className="checkbox" checked={form.has_websocket || false} onChange={e => setForm({ ...form, has_websocket: e.target.checked })} />
                  <label>Has WebSocket</label>
                </div>
                <div className="checkbox-group">
                  <input type="checkbox" className="checkbox" checked={form.has_redux_bridge || false} onChange={e => setForm({ ...form, has_redux_bridge: e.target.checked })} />
                  <label>Has Redux Bridge</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}

function StatusPill({ value, onChange, colors, options }: { value: ComponentStatus; onChange: (s: ComponentStatus) => void; colors: Record<string, string>; options: ComponentStatus[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="inline-status">
      <span className={`pill ${colors[value] || 'gray'}`} style={{ cursor: 'pointer' }} onClick={() => setOpen(!open)}>{value.replace('_', ' ')}</span>
      {open && (
        <div className="status-dropdown">
          {options.map(s => <div key={s} className="status-option" onClick={() => { onChange(s); setOpen(false); }}>{s.replace('_', ' ')}</div>)}
        </div>
      )}
    </div>
  );
}