import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, get_defect, list_waves, list_components, list_team_members } from '../api-client';
import type { DefectResponse, DefectCreateRequest, DefectUpdateRequest, DefectListParams, WaveResponse, ComponentResponse, TeamMemberResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DefectListParams>({
    severity: searchParams.get('severity') as DefectListParams['severity'] || undefined,
    status: searchParams.get('status') as DefectListParams['status'] || undefined,
    component_id: searchParams.get('component_id') || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [detailItem, setDetailItem] = useState<DefectResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<DefectCreateRequest>({ title: '', severity: 'medium' });
  const loadData = async () => {
    setLoading(true);
    try {
      const [defects, w, c, tm] = await Promise.all([list_defects(filters), list_waves(), list_components(), list_team_members()]);
      setItems(defects.items);
      setWaves(w.items);
      setComponents(c.items);
      setTeamMembers(tm.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDetail = async (defectId: string) => {
    try { setDetailItem(await get_defect(defectId)); } catch (e) { setToast((e as Error).message); }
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
      await create_defect(form);
      setShowModal(false);
      setForm({ title: '', severity: 'medium' });
      loadData();
      setToast('Defect reported');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: DefectUpdateRequest = { title: form.title, description: form.description, severity: form.severity, steps_to_reproduce: form.steps_to_reproduce, expected_behavior: form.expected_behavior, actual_behavior: form.actual_behavior, assigned_to_id: form.assigned_to_id };
      await update_defect(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      loadData();
      if (id) loadDetail(id);
      setToast('Defect updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: DefectResponse) => {
    if (!window.confirm(`Delete defect "${item.title}"?`)) return;
    try { await delete_defect(item.id); loadData(); setToast('Defect deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (item: DefectResponse, status: DefectResponse['status']) => {
    try { await update_defect(item.id, { status }); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const handleSeverityChange = async (item: DefectResponse, severity: DefectResponse['severity']) => {
    try { await update_defect(item.id, { severity }); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const handleResolve = async () => {
    if (!detailItem) return;
    const resolution = prompt('Enter resolution notes:');
    if (resolution === null) return;
    try {
      await update_defect(detailItem.id, { status: 'resolved', resolution });
      loadDetail(detailItem.id);
      setToast('Defect resolved');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: DefectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ title: item.title, severity: item.severity, description: item.description || '', component_id: item.component_id || undefined, wave_id: item.wave_id || undefined, steps_to_reproduce: item.steps_to_reproduce || '', expected_behavior: item.expected_behavior || '', actual_behavior: item.actual_behavior || '', assigned_to_id: item.assigned_to_id || undefined });
    setShowModal(true);
  };
  const getSeverityPill = (s: string) => {
    const colors: Record<string, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
    return <span className={`pill ${colors[s]}`}>{s}</span>;
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray', wont_fix: 'pill-slate' };
    return <span className={`pill ${colors[s]}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID', render: v => <strong>{String(v)}</strong> },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (_, row) => (
      <select className="inline-select" value={row.severity} onClick={e => e.stopPropagation()} onChange={e => handleSeverityChange(row, e.target.value as DefectResponse['severity'])}>
        {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value as DefectResponse['status'])}>
        {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'assigned_to_name', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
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
          <h3 className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Title <span className="required">*</span></label>
            <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Severity <span className="required">*</span></label>
              <select className="select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as typeof form.severity })}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Component</label>
              <select className="select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}>
                <option value="">None</option>
                {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Wave</label>
              <select className="select" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                <option value="">None</option>
                {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <select className="select" value={form.assigned_to_id || ''} onChange={e => setForm({ ...form, assigned_to_id: e.target.value || undefined })}>
                <option value="">Unassigned</option>
                {teamMembers.map(tm => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="input textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Steps to Reproduce</label>
            <textarea className="input textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm({ ...form, steps_to_reproduce: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Expected Behavior</label>
              <input className="input" value={form.expected_behavior || ''} onChange={e => setForm({ ...form, expected_behavior: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Actual Behavior</label>
              <input className="input" value={form.actual_behavior || ''} onChange={e => setForm({ ...form, actual_behavior: e.target.value })} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Report'}</button>
        </div>
      </div>
    </div>
  );
  if (detailItem) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/defects')}>← Back</button>
            <h1 className="page-title">{detailItem.defect_number}</h1>
            {getSeverityPill(detailItem.severity)}
            {getStatusPill(detailItem.status)}
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {detailItem.status !== 'resolved' && detailItem.status !== 'closed' && <button className="btn btn-primary" onClick={handleResolve}>✓ Resolve</button>}
            <button className="btn btn-secondary" onClick={() => { setEditItem(detailItem); setForm({ title: detailItem.title, severity: detailItem.severity, description: detailItem.description || '' }); setShowModal(true); }}>Edit</button>
          </div>
        </div>
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-body">
            <h2 style={{ marginBottom: '16px' }}>{detailItem.title}</h2>
            {detailItem.description && <p style={{ color: 'var(--text-secondary)' }}>{detailItem.description}</p>}
          </div>
        </div>
        <div className="detail-grid" style={{ marginBottom: '24px' }}>
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{detailItem.component_name || 'None'}</div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{detailItem.wave_name || 'None'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{detailItem.assigned_to_name || 'Unassigned'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailItem.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(detailItem.updated_at).toLocaleString()}</div></div>
        </div>
        {detailItem.steps_to_reproduce && <div className="card" style={{ marginBottom: '16px' }}><div className="card-body"><strong>Steps to Reproduce:</strong><pre style={{ marginTop: '8px', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '13px' }}>{detailItem.steps_to_reproduce}</pre></div></div>}
        {detailItem.expected_behavior && <div className="card" style={{ marginBottom: '16px' }}><div className="card-body"><strong>Expected Behavior:</strong> {detailItem.expected_behavior}</div></div>}
        {detailItem.actual_behavior && <div className="card" style={{ marginBottom: '16px' }}><div className="card-body"><strong>Actual Behavior:</strong> {detailItem.actual_behavior}</div></div>}
        {detailItem.resolution && <div className="card" style={{ borderLeft: '4px solid var(--accent-green)' }}><div className="card-body"><strong>Resolution:</strong> {detailItem.resolution}</div></div>}
        {showModal && renderModal()}
        {toast && <div className="toast success">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ title: '', severity: 'medium' }); setShowModal(true); }}>+ Report Defect</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search defects..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="select" value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: e.target.value as DefectListParams['severity'] || undefined })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DefectListParams['status'] || undefined })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={row => navigate(`/defects/${row.id}`)} loading={loading} emptyMessage="No defects found" />
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}