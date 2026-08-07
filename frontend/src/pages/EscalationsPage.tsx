import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_escalations, create_escalation, update_escalation, resolve_escalation, list_assignments } from '../api-client';
import type { Escalation, EscalationCreate, EscalationStatus, EscalationTier, Assignment } from '../types';
import { ESCALATION_STATUS_OPTIONS, ESCALATION_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDateTime(d: string): string {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: EscalationStatus): string {
  const map: Record<EscalationStatus, string> = { pending: 'pill-red', acknowledged: 'pill-yellow', resolved: 'pill-green' };
  return map[status] || 'pill-gray';
}
function getTierClass(tier: number): string {
  const map: Record<number, string> = { 1: 'tier-1', 2: 'tier-2', 3: 'tier-3' };
  return map[tier] || 'tier-1';
}
export default function EscalationsPage() {
  const [searchParams] = useSearchParams();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(() => {
    const initial: { tier?: number; status?: EscalationStatus; page: number; page_size: number } = { page: 1, page_size: 20 };
    const status = searchParams.get('status');
    if (status) initial.status = status as EscalationStatus;
    return initial;
  });
  const [showModal, setShowModal] = useState(false);
  const [showResolve, setShowResolve] = useState<Escalation | null>(null);
  const [showDetail, setShowDetail] = useState<Escalation | null>(null);
  const [form, setForm] = useState<EscalationCreate>({ assignment_id: '', tier: 1, escalated_to: '', escalation_reason: '' });
  const [resolveNotes, setResolveNotes] = useState('');
  const [overdueAssignments, setOverdueAssignments] = useState<Assignment[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_escalations(filters);
      setEscalations(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const loadOverdue = async () => {
    try {
      const res = await list_assignments({ status: 'overdue', page_size: 100 });
      setOverdueAssignments(res.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(); loadOverdue(); }, []);
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = () => {
    setForm({ assignment_id: '', tier: 1, escalated_to: '', escalation_reason: '' });
    setShowModal(true);
  };
  const handleAcknowledge = async (esc: Escalation) => {
    try {
      await update_escalation(esc.id, { status: 'acknowledged' });
      showToast('Escalation acknowledged');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleResolveOpen = (esc: Escalation) => {
    setShowResolve(esc);
    setResolveNotes('');
  };
  const handleResolveSubmit = async () => {
    if (!showResolve) return;
    try {
      await resolve_escalation(showResolve.id, { resolution_notes: resolveNotes });
      showToast('Escalation resolved');
      setShowResolve(null);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSubmit = async () => {
    try {
      await create_escalation(form);
      showToast('Escalation created');
      setShowModal(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<Escalation>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'program_name', header: 'Program' },
    { key: 'tier', header: 'Tier', render: v => <span className={`tier-badge ${getTierClass(v as number)}`}>{v}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as EscalationStatus)}`}>{v}</span> },
    { key: 'escalated_to', header: 'Escalated To' },
    { key: 'sla_deadline', header: 'SLA Deadline', render: v => formatDateTime(v as string) },
    { key: 'days_overdue', header: 'Days Overdue', render: v => <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{v}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDateTime(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Escalations</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Create Escalation</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select className="filter-select" value={filters.tier || ''} onChange={e => setFilters(f => ({ ...f, tier: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
            <option value="">All</option>
            {ESCALATION_TIER_OPTIONS.map(t => <option key={t} value={t}>Tier {t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as EscalationStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {ESCALATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<Escalation>
          data={escalations}
          columns={columns}
          loading={loading}
          emptyMessage="No escalations found"
          onRowClick={esc => setShowDetail(esc)}
          actions={esc => (
            <>
              <button className="btn btn-icon" onClick={() => setShowDetail(esc)}>👁️</button>
              {esc.status === 'pending' && <button className="btn btn-sm btn-secondary" onClick={() => handleAcknowledge(esc)}>Acknowledge</button>}
              {esc.status !== 'resolved' && <button className="btn btn-sm btn-primary" onClick={() => handleResolveOpen(esc)}>Resolve</button>}
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Escalation</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Assignment (Overdue) <span className="required">*</span></label>
                <select className="form-select" value={form.assignment_id} onChange={e => setForm({ ...form, assignment_id: e.target.value })}>
                  <option value="">Select assignment...</option>
                  {overdueAssignments.map(a => <option key={a.id} value={a.id}>{a.employee_name} - {a.program_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tier <span className="required">*</span></label>
                <select className="form-select" value={form.tier} onChange={e => setForm({ ...form, tier: Number(e.target.value) as EscalationTier })}>
                  {ESCALATION_TIER_OPTIONS.map(t => <option key={t} value={t}>Tier {t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Escalated To <span className="required">*</span></label>
                <input className="form-input" value={form.escalated_to} onChange={e => setForm({ ...form, escalated_to: e.target.value })} placeholder="Manager name or email" />
              </div>
              <div className="form-group">
                <label className="form-label">Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.escalation_reason} onChange={e => setForm({ ...form, escalation_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showResolve && (
        <div className="modal-overlay" onClick={() => setShowResolve(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Resolve Escalation</span>
              <button className="modal-close" onClick={() => setShowResolve(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Resolution Notes <span className="required">*</span></label>
                <textarea className="form-textarea" value={resolveNotes} onChange={e => setResolveNotes(e.target.value)} placeholder="Describe how this was resolved..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResolve(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleResolveSubmit}>Resolve</button>
            </div>
          </div>
        </div>
      )}
      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Escalation Details</span>
              <button className="modal-close" onClick={() => setShowDetail(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Employee</div><div className="detail-value">{showDetail.employee_name}</div></div>
                <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{showDetail.program_name}</div></div>
                <div className="detail-item"><div className="detail-label">Tier</div><div className="detail-value"><span className={`tier-badge ${getTierClass(showDetail.tier)}`}>{showDetail.tier}</span></div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(showDetail.status)}`}>{showDetail.status}</span></div></div>
                <div className="detail-item"><div className="detail-label">Escalated To</div><div className="detail-value">{showDetail.escalated_to}</div></div>
                <div className="detail-item"><div className="detail-label">Days Overdue</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{showDetail.days_overdue}</div></div>
                <div className="detail-item"><div className="detail-label">SLA Deadline</div><div className="detail-value">{formatDateTime(showDetail.sla_deadline)}</div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(showDetail.created_at)}</div></div>
              </div>
              <div style={{ marginTop: '1rem' }}>
                <div className="detail-label">Reason</div>
                <div className="detail-value">{showDetail.escalation_reason}</div>
              </div>
              {showDetail.resolution_notes && (
                <div style={{ marginTop: '1rem' }}>
                  <div className="detail-label">Resolution Notes</div>
                  <div className="detail-value">{showDetail.resolution_notes}</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}