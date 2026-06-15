import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, get_component, list_waves, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams, WaveResponse, TeamMemberResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, MODULE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [detailItem, setDetailItem] = useState<ComponentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ComponentCreateRequest>({ name: '', module: 'settings', angular_path: '', complexity: 'medium' });
  const loadData = async () => {
    setLoading(true);
    try {
      const [comps, w, tm] = await Promise.all([list_components(filters), list_waves(), list_team_members()]);
      setItems(comps.items);
      setWaves(w.items);
      setTeamMembers(tm.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDetail = async (compId: string) => {
    try { setDetailItem(await get_component(compId)); } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) loadDetail(id); else setDetailItem(null); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters({ ...filters, search: value || undefined }), 300));
  };
  const handleCreate = async () => {
    try {
      await create_component(form);
      setShowModal(false);
      setForm({ name: '', module: 'settings', angular_path: '', complexity: 'medium' });
      loadData();
      setToast('Component created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: ComponentUpdateRequest = { name: form.name, react_path: form.react_path, complexity: form.complexity, wave_id: form.wave_id, has_websocket: form.has_websocket, has_redux_state: form.has_redux_state, estimated_hours: form.estimated_hours, notes: form.notes };
      await update_component(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      loadData();
      if (id) loadDetail(id);
      setToast('Component updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try { await delete_component(item.id); loadData(); setToast('Component deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (item: ComponentResponse, status: ComponentResponse['status']) => {
    try { await update_component(item.id, { status }); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const handleAssigneeChange = async (item: ComponentResponse, assigned_to_id: string) => {
    try { await update_component(item.id, { assigned_to_id: assigned_to_id || undefined }); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: ComponentResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, module: item.module, angular_path: item.angular_path, react_path: item.react_path || '', complexity: item.complexity, wave_id: item.wave_id || undefined, has_websocket: item.has_websocket, has_redux_state: item.has_redux_state, estimated_hours: item.estimated_hours || undefined, notes: item.notes || '' });
    setShowModal(true);
  };
  const getComplexityPill = (c: string) => {
    const colors: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[c]}`}>{c}</span>;
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-emerald', failed: 'pill-red' };
    return <span className={`pill ${colors[s]}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', render: v => <strong>{String(v)}</strong> },
    { key: 'module', header: 'Module', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value as ComponentResponse['status'])}>
        {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'complexity', header: 'Complexity', render: v => getComplexityPill(String(v)) },
    { key: 'assigned_to_name', header: 'Assignee', render: (_, row) => (
      <select className="inline-select" value={row.assigned_to_id || ''} onClick={e => e.stopPropagation()} onChange={e => handleAssigneeChange(row, e.target.value)}>
        <option value="">Unassigned</option>
        {teamMembers.map(tm => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
      </select>
    )},
    { key: 'wave_name', header: 'Wave', render: v => v ? String(v) : '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => v ? `${Number(v)}h` : '-' },
    { key: 'actual_hours', header: 'Actual', render: v => v ? `${Number(v)}h` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-sm" onClick={e => openEdit(row, e)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Name <span className="required">*</span></label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Module <span className="required">*</span></label>
              <select className="select" value={form.module} onChange={e => setForm({ ...form, module: e.target.value as typeof form.module })} disabled={!!editItem}>
                {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Complexity <span className="required">*</span></label>
              <select className="select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as typeof form.complexity })}>
                {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Angular Path <span className="required">*</span></label>
            <input className="input" value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} disabled={!!editItem} />
          </div>
          <div className="form-group">
            <label className="form-label">React Path</label>
            <input className="input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Wave</label>
              <select className="select" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                <option value="">No wave</option>
                {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Estimated Hours</label>
              <input type="number" className="input" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
          </div>
          <div className="form-row">
            <div className="checkbox-group">
              <input type="checkbox" className="checkbox" checked={form.has_websocket || false} onChange={e => setForm({ ...form, has_websocket: e.target.checked })} />
              <label>Has WebSocket</label>
            </div>
            <div className="checkbox-group">
              <input type="checkbox" className="checkbox" checked={form.has_redux_state || false} onChange={e => setForm({ ...form, has_redux_state: e.target.checked })} />
              <label>Has Redux State</label>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="input textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
        </div>
      </div>
    </div>
  );
  if (detailItem) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/components')}>← Back</button>
            <h1 className="page-title">{detailItem.name}</h1>
            {getStatusPill(detailItem.status)}
            {getComplexityPill(detailItem.complexity)}
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/defects?component_id=${detailItem.id}`)}>View Defects</button>
            <button className="btn btn-primary" onClick={() => { setEditItem(detailItem); setForm({ name: detailItem.name, module: detailItem.module, angular_path: detailItem.angular_path, react_path: detailItem.react_path || '', complexity: detailItem.complexity, wave_id: detailItem.wave_id || undefined }); setShowModal(true); }}>Edit</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Module</div><div className="detail-value">{detailItem.module}</div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{detailItem.wave_name || 'Unassigned'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{detailItem.assigned_to_name || 'Unassigned'}</div></div>
          <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value" style={{ fontSize: '13px', fontFamily: 'monospace' }}>{detailItem.angular_path}</div></div>
          <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value" style={{ fontSize: '13px', fontFamily: 'monospace' }}>{detailItem.react_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{detailItem.estimated_hours || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{detailItem.actual_hours || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">WebSocket</div><div className="detail-value">{detailItem.has_websocket ? '✓ Yes' : '✗ No'}</div></div>
          <div className="detail-item"><div className="detail-label">Redux State</div><div className="detail-value">{detailItem.has_redux_state ? '✓ Yes' : '✗ No'}</div></div>
          {detailItem.dependencies.length > 0 && <div className="detail-item"><div className="detail-label">Dependencies</div><div className="detail-value">{detailItem.dependencies.join(', ')}</div></div>}
        </div>
        {detailItem.notes && <div className="card" style={{ marginTop: '24px' }}><div className="card-body"><strong>Notes:</strong> {detailItem.notes}</div></div>}
        {showModal && renderModal()}
        {toast && <div className="toast success">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', module: 'settings', angular_path: '', complexity: 'medium' }); setShowModal(true); }}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search components..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module || ''} onChange={e => setFilters({ ...filters, module: e.target.value as ComponentListParams['module'] || undefined })}>
            <option value="">All Modules</option>
            {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ComponentListParams['status'] || undefined })}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="select" value={filters.complexity || ''} onChange={e => setFilters({ ...filters, complexity: e.target.value as ComponentListParams['complexity'] || undefined })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={row => navigate(`/components/${row.id}`)} loading={loading} emptyMessage="No components found" />
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}