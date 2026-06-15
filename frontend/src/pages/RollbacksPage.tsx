import { useState, useEffect } from 'react';
import { list_rollbacks, list_waves, list_components, list_team_members, create_rollback, update_rollback } from '../api-client';
import type { RollbackResponse, RollbackCreateRequest, WaveResponse, ComponentResponse, TeamMemberResponse, RollbackStatus } from '../types';
import { ROLLBACK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RollbacksPage() {
  const [rollbacks, setRollbacks] = useState<RollbackResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ wave_id: '', status: '' as RollbackStatus | '' });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<RollbackCreateRequest>({ wave_id: '', reason: '', initiated_by_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [rollbacksData, wavesData, componentsData, membersData] = await Promise.all([
        list_rollbacks({ wave_id: filters.wave_id || undefined, status: filters.status || undefined }),
        list_waves(),
        list_components({ page_size: 100 }),
        list_team_members()
      ]);
      setRollbacks(rollbacksData.items || []);
      setWaves(wavesData.items || []);
      setComponents(componentsData.items || []);
      setMembers(membersData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_rollback(form);
      setRollbacks([created, ...rollbacks]);
      setShowModal(false);
      setForm({ wave_id: '', reason: '', initiated_by_id: '' });
      setToast('Rollback initiated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusUpdate = async (rollback: RollbackResponse, status: RollbackStatus) => {
    setUpdating(rollback.id);
    try {
      const updated = await update_rollback(rollback.id, { status });
      setRollbacks(rollbacks.map(r => r.id === updated.id ? updated : r));
      setToast(`Rollback marked as ${status}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setUpdating(null); }
  };
  const statusColors: Record<string, string> = { initiated: 'yellow', in_progress: 'blue', completed: 'green', failed: 'red' };
  const columns: Column<RollbackResponse>[] = [
    { key: 'wave_id', header: 'Wave', render: (_, row) => { const wave = waves.find(w => w.id === row.wave_id); return wave ? `Wave ${wave.wave_number}` : '-'; } },
    { key: 'component_name', header: 'Component', render: v => v || 'Full Wave' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[String(v)] || 'gray'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'reason', header: 'Reason', render: v => <span style={{ maxWidth: 200, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'initiated_by_name', header: 'Initiated By' },
    { key: 'initiated_at', header: 'Initiated', render: v => new Date(String(v)).toLocaleString() },
    { key: 'duration_minutes', header: 'Duration', render: v => v !== null ? <span style={{ color: Number(v) > 5 ? 'var(--error)' : 'inherit', fontWeight: Number(v) > 5 ? 600 : 400 }}>{v}m</span> : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Rollbacks</h1><p className="page-subtitle">Track rollback events</p></div>
        <button className="btn btn-primary" onClick={() => { setForm({ wave_id: waves[0]?.id || '', reason: '', initiated_by_id: members[0]?.id || '' }); setShowModal(true); }}>+ Initiate Rollback</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value as RollbackStatus | '' })}>
            <option value="">All</option>
            {ROLLBACK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={rollbacks} columns={columns} loading={loading} emptyMessage="No rollbacks recorded." actions={row => (
        <>
          {(row.status === 'initiated' || row.status === 'in_progress') && (
            <>
              <button className="btn btn-sm btn-primary" disabled={updating === row.id} onClick={() => handleStatusUpdate(row, 'completed')}>{updating === row.id ? '...' : 'Complete'}</button>
              <button className="btn btn-sm btn-danger" disabled={updating === row.id} onClick={() => handleStatusUpdate(row, 'failed')}>{updating === row.id ? '...' : 'Failed'}</button>
            </>
          )}
        </>
      )} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Initiate Rollback</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-input" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">Select Wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component (optional)</label>
                <select className="form-input" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}>
                  <option value="">Full Wave Rollback</option>
                  {components.filter(c => c.wave_id === form.wave_id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Initiated By</label>
                <select className="form-input" value={form.initiated_by_id} onChange={e => setForm({ ...form, initiated_by_id: e.target.value })}>
                  <option value="">Select person</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Describe why this rollback is necessary..." />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleCreate}>Initiate Rollback</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}