import { useState, useEffect } from 'react';
import { list_rollbacks, create_rollback, update_rollback, list_waves, list_components, list_team_members } from '../api-client';
import type { RollbackResponse, RollbackCreateRequest, RollbackListParams, WaveResponse, ComponentResponse, TeamMemberResponse } from '../types';
import { ROLLBACK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RollbacksPage() {
  const [items, setItems] = useState<RollbackResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RollbackListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<RollbackResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<RollbackCreateRequest>({ wave_id: '', reason: '' });
  const loadData = async () => {
    setLoading(true);
    try {
      const [rollbacks, w, c, tm] = await Promise.all([list_rollbacks(filters), list_waves(), list_components(), list_team_members()]);
      setItems(rollbacks.items);
      setWaves(w.items);
      setComponents(c.items);
      setTeamMembers(tm.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_rollback(form);
      setShowModal(false);
      setForm({ wave_id: '', reason: '' });
      loadData();
      setToast('Rollback initiated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (item: RollbackResponse, status: RollbackResponse['status']) => {
    try { await update_rollback(item.id, { status }); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const handleComplete = async (item: RollbackResponse) => {
    const notes = prompt('Enter completion notes:');
    if (notes === null) return;
    try {
      await update_rollback(item.id, { status: 'completed', completion_notes: notes });
      loadData();
      setToast('Rollback completed');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${colors[s]}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<RollbackResponse>[] = [
    { key: 'rollback_number', header: 'ID', render: v => <strong>{String(v)}</strong> },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value as RollbackResponse['status'])}>
        {ROLLBACK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'reason', header: 'Reason', render: v => <span style={{ maxWidth: '200px', display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'affected_components_count', header: 'Affected' },
    { key: 'duration_minutes', header: 'Duration', render: v => v ? `${Number(v)}m` : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {row.status !== 'completed' && row.status !== 'failed' && <button className="btn btn-primary btn-sm" onClick={() => handleComplete(row)}>Complete</button>}
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => setShowModal(false)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Initiate Rollback</h3>
          <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Wave <span className="required">*</span></label>
            <select className="select" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })}>
              <option value="">Select wave</option>
              {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Reason <span className="required">*</span></label>
            <textarea className="input textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Initiated By</label>
            <select className="select" value={form.initiated_by_id || ''} onChange={e => setForm({ ...form, initiated_by_id: e.target.value || undefined })}>
              <option value="">Select team member</option>
              {teamMembers.map(tm => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn btn-danger" onClick={handleCreate} disabled={!form.wave_id || !form.reason}>Initiate Rollback</button>
        </div>
      </div>
    </div>
  );
  const renderDetailDrawer = () => showDetail && (
    <div className="modal-overlay" onClick={() => setShowDetail(null)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{showDetail.rollback_number}</h3>
          <button className="modal-close" onClick={() => setShowDetail(null)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{showDetail.wave_name}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(showDetail.status)}</div></div>
            <div className="detail-item"><div className="detail-label">Initiated By</div><div className="detail-value">{showDetail.initiated_by_name || 'Unknown'}</div></div>
            <div className="detail-item"><div className="detail-label">Affected Components</div><div className="detail-value">{showDetail.affected_components_count}</div></div>
            <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{showDetail.duration_minutes ? `${showDetail.duration_minutes} minutes` : 'N/A'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(showDetail.created_at).toLocaleString()}</div></div>
          </div>
          <div style={{ marginTop: '16px' }}><strong>Reason:</strong><p style={{ marginTop: '8px' }}>{showDetail.reason}</p></div>
          {showDetail.completion_notes && <div style={{ marginTop: '16px' }}><strong>Completion Notes:</strong><p style={{ marginTop: '8px' }}>{showDetail.completion_notes}</p></div>}
        </div>
      </div>
    </div>
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rollbacks</h1>
        <button className="btn btn-danger" onClick={() => { setForm({ wave_id: '', reason: '' }); setShowModal(true); }}>+ Initiate Rollback</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as RollbackListParams['status'] || undefined })}>
            <option value="">All Statuses</option>
            {ROLLBACK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={row => setShowDetail(row)} loading={loading} emptyMessage="No rollbacks found" />
      </div>
      {showModal && renderModal()}
      {renderDetailDrawer()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}