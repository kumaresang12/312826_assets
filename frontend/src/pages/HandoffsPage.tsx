import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_handoffs, create_handoff, update_handoff, acknowledge_handoff, list_patients } from '../api-client';
import type { HandoffResponse, HandoffCreate, HandoffUpdate, HandoffListParams, HandoffStatus, PatientResponse } from '../types';
import { HANDOFF_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function HandoffsPage() {
  const [searchParams] = useSearchParams();
  const [handoffs, setHandoffs] = useState<HandoffResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<HandoffListParams>({
    patient_id: undefined,
    status: (searchParams.get('status') as HandoffStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedHandoff, setSelectedHandoff] = useState<HandoffResponse | null>(null);
  const [createForm, setCreateForm] = useState<HandoffCreate>({ patient_id: '', from_provider: '', to_provider: '', situation: '', background: '', assessment: '', recommendation: '' });
  const [editForm, setEditForm] = useState<HandoffUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: HandoffListParams) => {
    setLoading(true);
    try {
      const [handoffsRes, patientsRes] = await Promise.all([
        list_handoffs(params),
        list_patients({}),
      ]);
      setHandoffs(handoffsRes.items);
      setTotal(handoffsRes.total);
      setPage(handoffsRes.page);
      setTotalPages(handoffsRes.total_pages);
      setPatients(patientsRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_handoff(createForm);
      showToast('Handoff created', 'success');
      setShowCreateModal(false);
      setCreateForm({ patient_id: '', from_provider: '', to_provider: '', situation: '', background: '', assessment: '', recommendation: '' });
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selectedHandoff) return;
    setSubmitting(true);
    try {
      await update_handoff(selectedHandoff.id, editForm);
      showToast('Handoff updated', 'success');
      setShowEditModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleAcknowledge = async (handoff: HandoffResponse) => {
    try {
      await acknowledge_handoff(handoff.id);
      showToast('Handoff acknowledged', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEditModal = (handoff: HandoffResponse) => {
    setSelectedHandoff(handoff);
    setEditForm({ situation: handoff.situation, background: handoff.background, assessment: handoff.assessment, recommendation: handoff.recommendation });
    setShowEditModal(true);
  };
  const openViewModal = (handoff: HandoffResponse) => {
    setSelectedHandoff(handoff);
    setShowViewModal(true);
  };
  const columns: Column<HandoffResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'from_provider', header: 'From' },
    { key: 'to_provider', header: 'To' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-btns">
        <button className="icon-btn" title="View" onClick={() => openViewModal(row)}>👁️</button>
        {row.status === 'pending' && (
          <>
            <button className="btn btn-primary btn-sm" onClick={() => handleAcknowledge(row)}>Acknowledge</button>
            <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          </>
        )}
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Handoffs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Handoff</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <span className="filter-label">Patient</span>
              <select className="form-select" value={filters.patient_id || ''} onChange={(e) => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
                <option value="">All Patients</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="filter-label">Status</span>
              <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as HandoffStatus || undefined, page: 1 })}>
                <option value="">All</option>
                {HANDOFF_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          {loading ? <div className="loading"><div className="spinner" />Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>Error: {error}</div> : <DataTable data={handoffs} columns={columns} keyField="id" />}
          {!loading && totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {handoffs.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Handoff (SBAR)</span><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Patient <span className="required">*</span></label>
                <select className="form-select" value={createForm.patient_id} onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}>
                  <option value="">Select patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} (MRN: {p.mrn})</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group"><label>From Provider <span className="required">*</span></label><input type="text" className="form-input" value={createForm.from_provider} onChange={(e) => setCreateForm({ ...createForm, from_provider: e.target.value })} /></div>
                <div className="form-group"><label>To Provider <span className="required">*</span></label><input type="text" className="form-input" value={createForm.to_provider} onChange={(e) => setCreateForm({ ...createForm, to_provider: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Situation <span className="required">*</span></label><textarea className="form-textarea" placeholder="What is happening right now?" value={createForm.situation} onChange={(e) => setCreateForm({ ...createForm, situation: e.target.value })} /></div>
              <div className="form-group"><label>Background <span className="required">*</span></label><textarea className="form-textarea" placeholder="What is the clinical context?" value={createForm.background} onChange={(e) => setCreateForm({ ...createForm, background: e.target.value })} /></div>
              <div className="form-group"><label>Assessment <span className="required">*</span></label><textarea className="form-textarea" placeholder="What do you think the problem is?" value={createForm.assessment} onChange={(e) => setCreateForm({ ...createForm, assessment: e.target.value })} /></div>
              <div className="form-group"><label>Recommendation <span className="required">*</span></label><textarea className="form-textarea" placeholder="What do you think should be done?" value={createForm.recommendation} onChange={(e) => setCreateForm({ ...createForm, recommendation: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.patient_id || !createForm.from_provider || !createForm.to_provider || !createForm.situation || !createForm.background || !createForm.assessment || !createForm.recommendation}>{submitting ? 'Creating...' : 'Create Handoff'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedHandoff && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Handoff</span><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Situation</label><textarea className="form-textarea" value={editForm.situation || ''} onChange={(e) => setEditForm({ ...editForm, situation: e.target.value })} /></div>
              <div className="form-group"><label>Background</label><textarea className="form-textarea" value={editForm.background || ''} onChange={(e) => setEditForm({ ...editForm, background: e.target.value })} /></div>
              <div className="form-group"><label>Assessment</label><textarea className="form-textarea" value={editForm.assessment || ''} onChange={(e) => setEditForm({ ...editForm, assessment: e.target.value })} /></div>
              <div className="form-group"><label>Recommendation</label><textarea className="form-textarea" value={editForm.recommendation || ''} onChange={(e) => setEditForm({ ...editForm, recommendation: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showViewModal && selectedHandoff && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Handoff Details</span>
              <button className="modal-close" onClick={() => setShowViewModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div><strong>Patient:</strong> {selectedHandoff.patient_name}</div>
                <span className={`pill pill-${selectedHandoff.status}`}>{selectedHandoff.status}</span>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <strong>{selectedHandoff.from_provider}</strong> → <strong>{selectedHandoff.to_provider}</strong>
              </div>
              <div className="sbar-section"><div className="sbar-label">S — Situation</div><div className="sbar-content">{selectedHandoff.situation}</div></div>
              <div className="sbar-section"><div className="sbar-label">B — Background</div><div className="sbar-content">{selectedHandoff.background}</div></div>
              <div className="sbar-section"><div className="sbar-label">A — Assessment</div><div className="sbar-content">{selectedHandoff.assessment}</div></div>
              <div className="sbar-section"><div className="sbar-label">R — Recommendation</div><div className="sbar-content">{selectedHandoff.recommendation}</div></div>
              <div style={{ marginTop: '1rem', fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
                Created: {new Date(selectedHandoff.created_at).toLocaleString()}
                {selectedHandoff.acknowledged_at && <span> | Acknowledged: {new Date(selectedHandoff.acknowledged_at).toLocaleString()}</span>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowViewModal(false)}>Close</button>
              {selectedHandoff.status === 'pending' && <button className="btn btn-primary" onClick={() => { handleAcknowledge(selectedHandoff); setShowViewModal(false); }}>Acknowledge</button>}
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}