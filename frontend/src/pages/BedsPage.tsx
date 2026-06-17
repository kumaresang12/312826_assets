import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_beds, create_bed, update_bed, delete_bed, assign_patient_to_bed, release_bed, list_patients } from '../api-client';
import type { BedResponse, BedCreate, BedUpdate, BedListParams, BedStatus, BedType, PatientResponse } from '../types';
import { BED_STATUS_OPTIONS, BED_TYPE_OPTIONS } from '../types';
export default function BedsPage() {
  const [searchParams] = useSearchParams();
  const [beds, setBeds] = useState<BedResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<BedListParams>({
    status: (searchParams.get('status') as BedStatus) || undefined,
    bed_type: undefined,
    zone: '',
    page_size: 50,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedBed, setSelectedBed] = useState<BedResponse | null>(null);
  const [createForm, setCreateForm] = useState<BedCreate>({ bed_number: '', zone: '', bed_type: 'standard' });
  const [editForm, setEditForm] = useState<BedUpdate>({});
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: BedListParams) => {
    setLoading(true);
    try {
      const [bedsRes, patientsRes] = await Promise.all([
        list_beds(params),
        list_patients({ status: 'waiting' }),
      ]);
      setBeds(bedsRes.items);
      setPatients(patientsRes.items.filter(p => !p.bed_id));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_bed(createForm);
      showToast('Bed created', 'success');
      setShowCreateModal(false);
      setCreateForm({ bed_number: '', zone: '', bed_type: 'standard' });
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selectedBed) return;
    setSubmitting(true);
    try {
      await update_bed(selectedBed.id, editForm);
      showToast('Bed updated', 'success');
      setShowEditModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (bed: BedResponse) => {
    if (bed.status !== 'available') { showToast('Can only delete available beds', 'error'); return; }
    if (!window.confirm(`Delete bed ${bed.bed_number}?`)) return;
    try {
      await delete_bed(bed.id);
      showToast('Bed deleted', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleAssign = async () => {
    if (!selectedBed || !selectedPatientId) return;
    setSubmitting(true);
    try {
      await assign_patient_to_bed(selectedBed.id, selectedPatientId);
      showToast('Patient assigned', 'success');
      setShowAssignModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleRelease = async (bed: BedResponse) => {
    if (!window.confirm(`Release bed ${bed.bed_number}?`)) return;
    try {
      await release_bed(bed.id);
      showToast('Bed released', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEditModal = (bed: BedResponse) => {
    setSelectedBed(bed);
    setEditForm({ zone: bed.zone, bed_type: bed.bed_type, status: bed.status });
    setShowEditModal(true);
  };
  const openAssignModal = (bed: BedResponse) => {
    setSelectedBed(bed);
    setSelectedPatientId('');
    setShowAssignModal(true);
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Beds</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Bed</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <span className="filter-label">Status</span>
              <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as BedStatus || undefined })}>
                <option value="">All</option>
                {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="filter-label">Type</span>
              <select className="form-select" value={filters.bed_type || ''} onChange={(e) => setFilters({ ...filters, bed_type: e.target.value as BedType || undefined })}>
                <option value="">All</option>
                {BED_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="filter-label">Zone</span>
              <input type="text" className="form-input" placeholder="Zone..." value={filters.zone || ''} onChange={(e) => setFilters({ ...filters, zone: e.target.value })} />
            </div>
          </div>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner" />Loading...</div> : error ? <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div> : beds.length === 0 ? (
        <div className="card"><div className="card-body"><div className="empty-state"><div className="empty-state-icon">🛏️</div><div className="empty-state-text">No beds found</div><button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add First Bed</button></div></div></div>
      ) : (
        <div className="beds-grid">
          {beds.map(bed => (
            <div key={bed.id} className={`bed-card ${bed.status}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div className="bed-number">{bed.bed_number}</div>
                <span className={`pill pill-${bed.status}`}>{bed.status}</span>
              </div>
              <div className="bed-zone">{bed.zone}</div>
              <div className="bed-type">{bed.bed_type}</div>
              {bed.patient_name && (
                <div className="bed-patient">
                  <div style={{ fontWeight: 500 }}>{bed.patient_name}</div>
                  {bed.patient_triage_level && <span className={`pill pill-triage-${bed.patient_triage_level}`} style={{ marginTop: '0.25rem' }}>ESI {bed.patient_triage_level}</span>}
                </div>
              )}
              <div className="bed-actions">
                {bed.status === 'available' && <button className="btn btn-primary btn-sm" onClick={() => openAssignModal(bed)}>Assign</button>}
                {bed.status === 'occupied' && <button className="btn btn-secondary btn-sm" onClick={() => handleRelease(bed)}>Release</button>}
                <button className="icon-btn" title="Edit" onClick={() => openEditModal(bed)}>✏️</button>
                {bed.status === 'available' && <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(bed)}>🗑️</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add New Bed</span><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Bed Number <span className="required">*</span></label><input type="text" className="form-input" value={createForm.bed_number} onChange={(e) => setCreateForm({ ...createForm, bed_number: e.target.value })} /></div>
              <div className="form-group"><label>Zone <span className="required">*</span></label><input type="text" className="form-input" value={createForm.zone} onChange={(e) => setCreateForm({ ...createForm, zone: e.target.value })} /></div>
              <div className="form-group"><label>Type <span className="required">*</span></label><select className="form-select" value={createForm.bed_type} onChange={(e) => setCreateForm({ ...createForm, bed_type: e.target.value as BedType })}>{BED_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.bed_number || !createForm.zone}>{submitting ? 'Creating...' : 'Create Bed'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedBed && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Bed</span><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Zone</label><input type="text" className="form-input" value={editForm.zone || ''} onChange={(e) => setEditForm({ ...editForm, zone: e.target.value })} /></div>
              <div className="form-group"><label>Type</label><select className="form-select" value={editForm.bed_type || ''} onChange={(e) => setEditForm({ ...editForm, bed_type: e.target.value as BedType })}>{BED_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label>Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as BedStatus })}>{BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && selectedBed && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Assign Patient to {selectedBed.bed_number}</span><button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button></div>
            <div className="modal-body">
              {patients.length === 0 ? <div className="empty-state"><div className="empty-state-text">No unassigned patients waiting</div></div> : (
                <div className="form-group">
                  <label>Select Patient</label>
                  <select className="form-select" value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)}>
                    <option value="">Select a patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} (MRN: {p.mrn}) - ESI {p.triage_level}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !selectedPatientId}>{submitting ? 'Assigning...' : 'Assign Patient'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}