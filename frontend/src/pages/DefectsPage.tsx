import { useState, useEffect } from 'react';
import { list_defects, list_waves, list_components, list_team_members, create_defect, update_defect, delete_defect } from '../api-client';
import type { DefectResponse, DefectCreateRequest, DefectUpdateRequest, WaveResponse, ComponentResponse, TeamMemberResponse, Severity, DefectStatus } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
import { useSearchParams } from 'react-router-dom';

interface DefectFormState extends DefectCreateRequest {
  status?: DefectStatus;
  resolution?: string | null;
}

export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const initialSeverity = searchParams.get('severity') as Severity | null;
  const initialStatus = searchParams.get('status') as DefectStatus | null;
  const [filters, setFilters] = useState({ search: '', severity: (initialSeverity || '') as Severity | '', status: (initialStatus || '') as DefectStatus | '', wave_id: '', component_id: '' });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectFormState>({ title: '', description: '', severity: 'medium' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [defectsData, wavesData, componentsData, membersData] = await Promise.all([
        list_defects({ search: filters.search || undefined, severity: filters.severity || undefined, status: filters.status || undefined, wave_id: filters.wave_id || undefined, component_id: filters.component_id || undefined }),
        list_waves(),
        list_components({ page_size: 100 }),
        list_team_members()
      ]);
      setDefects(defectsData.items || []);
      setWaves(wavesData.items || []);
      setComponents(componentsData.items || []);
      setMembers(membersData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters.severity, filters.status, filters.wave_id, filters.component_id]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => loadData(), 300));
    return () => { if (debounce) clearTimeout(debounce); };
  }, [filters.search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const createData: DefectCreateRequest = { title: form.title, description: form.description, severity: form.severity, component_id: form.component_id, wave_id: form.wave_id, assigned_to_id: form.assigned_to_id, reported_by_id: form.reported_by_id };
      const created = await create_defect(createData);
      setDefects([created, ...defects]);
      setShowModal(false);
      setForm({ title: '', description: '', severity: 'medium' });
      setToast('Defect created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: DefectUpdateRequest = { title: form.title, description: form.description, severity: form.severity, status: form.status, assigned_to_id: form.assigned_to_id, resolution: form.resolution };
      const updated = await update_defect(editing.id, updateData);
      setDefects(defects.map(d => d.id === updated.id ? updated : d));
      setEditing(null);
      setShowModal(false);
      setToast('Defect updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setDefects(defects.filter(d => d.id !== id));
      setToast('Defect deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (defect: DefectResponse, newStatus: DefectStatus) => {
    try {
      const updated = await update_defect(defect.id, { status: newStatus });
      setDefects(defects.map(d => d.id === updated.id ? updated : d));
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (defect: DefectResponse) => {
    setEditing(defect);
    setForm({ title: defect.title, description: defect.description, severity: defect.severity, component_id: defect.component_id, wave_id: defect.wave_id, assigned_to_id: defect.assigned_to_id, reported_by_id: defect.reported_by_id, status: defect.status, resolution: defect.resolution });
    setShowModal(true);
  };
  const severityColors: Record<string, string> = { critical: 'red', high: 'orange', medium: 'yellow', low: 'green' };
  const statusColors: Record<string, string> = { open: 'red', in_progress: 'blue', resolved: 'green', closed: 'gray', wont_fix: 'purple' };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID', render: v => <span style={{ fontFamily: 'monospace', fontWeight: 500 }}>{String(v)}</span> },
    { key: 'title', header: 'Title', render: v => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill ${severityColors[String(v)] || 'gray'}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => <StatusPill value={v as DefectStatus} onChange={s => handleStatusChange(row, s)} colors={statusColors} options={DEFECT_STATUS_OPTIONS as unknown as DefectStatus[]} /> },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Defects</h1><p className="page-subtitle">{defects.length} defects tracked</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ title: '', description: '', severity: 'medium' }); setShowModal(true); }}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search defects..." value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="select" value={filters.severity} onChange={e => setFilters({ ...filters, severity: e.target.value as Severity | '' })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value as DefectStatus | '' })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="select" value={filters.component_id} onChange={e => setFilters({ ...filters, component_id: e.target.value })}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={defects} columns={columns} loading={loading} emptyMessage="No defects found." actions={row => (
        <>
          <button className="action-btn edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Defect' : 'Add Defect'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-input" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Severity })}>
                    {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {editing && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || 'open'} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>
                      {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-input" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || null })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-input" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || null })}>
                    <option value="">None</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-input" value={form.assigned_to_id || ''} onChange={e => setForm({ ...form, assigned_to_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reported By</label>
                  <select className="form-input" value={form.reported_by_id || ''} onChange={e => setForm({ ...form, reported_by_id: e.target.value || null })}>
                    <option value="">Unknown</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              {editing && (
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea className="textarea" value={form.resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value })} />
                </div>
              )}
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

function StatusPill({ value, onChange, colors, options }: { value: DefectStatus; onChange: (s: DefectStatus) => void; colors: Record<string, string>; options: DefectStatus[] }) {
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