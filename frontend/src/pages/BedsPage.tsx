import { useState, useEffect } from 'react';
import { list_beds, create_bed, update_bed, delete_bed, assign_bed, release_bed, list_patients } from '../api-client';
import type { BedResponse, BedCreate, BedUpdate, BedListParams, PatientResponse } from '../types';
import { BED_STATUS_OPTIONS, ZONE_OPTIONS } from '../types';
export default function BedsPage() {
  const [beds, setBeds] = useState<BedResponse[]>([]);
  const [waitingPatients, setWaitingPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BedListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedBed, setSelectedBed] = useState<BedResponse | null>(null);
  const [createForm, setCreateForm] = useState<BedCreate>({ bed_number: '', zone: 'general' });
  const [editForm, setEditForm] = useState<BedUpdate>({});
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const loadBeds = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_beds(filters);
      setBeds(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaitingPatients = async () => {
    try {
      const data = await list_patients({ status: 'waiting' });
      setWaitingPatients(data.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    loadBeds();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_bed(createForm);
      setToast('Bed created');
      setShowCreateModal(false);
      setCreateForm({ bed_number: '', zone: 'general' });
      loadBeds();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedBed) return;
    setSubmitting(true);
    try {
      await update_bed(selectedBed.id, editForm);
      setToast('Bed updated');
      setShowEditModal(false);
      setSelectedBed(null);
      loadBeds();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (bed: BedResponse) => {
    if (bed.status !== 'available') {
      setToast('Can only delete available beds');
      return;
    }
    if (!window.confirm(`Delete bed ${bed.bed_number}?`)) return;
    try {
      await delete_bed(bed.id);
      setToast('Bed deleted');
      loadBeds();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAssign = async () => {
    if (!selectedBed || !selectedPatientId) return;
    setSubmitting(true);
    try {
      await assign_bed(selectedBed.id, { patient_id: selectedPatientId });
      setToast('Patient assigned to bed');
      setShowAssignModal(false);
      setSelectedBed(null);
      setSelectedPatientId('');
      loadBeds();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleRelease = async (bed: BedResponse) => {
    if (!window.confirm(`Release bed ${bed.bed_number}?`)) return;
    try {
      await release_bed(bed.id);
      setToast('Bed released for cleaning');
      loadBeds();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (bed: BedResponse) => {
    setSelectedBed(bed);
    setEditForm({ status: bed.status, zone: bed.zone, is_isolation: bed.is_isolation });
    setShowEditModal(true);
  };
  const openAssignModal = (bed: BedResponse) => {
    setSelectedBed(bed);
    loadWaitingPatients();
    setShowAssignModal(true);
  };
  const groupedBeds = ZONE_OPTIONS.reduce((acc, zone) => {
    acc[zone] = beds.filter((b) => b.zone === zone);
    return acc;
  }, {} as Record<string, BedResponse[]>);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bed Management</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Bed</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as BedListParams['status'] }))}
        >
          <option value="">All Statuses</option>
          {BED_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.zone ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, zone: (e.target.value || undefined) as BedListParams['zone'] }))}
        >
          <option value="">All Zones</option>
          {ZONE_OPTIONS.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading beds...</div>
      ) : beds.length === 0 ? (
        <div className="empty-state">All beds occupied</div>
      ) : (
        ZONE_OPTIONS.map((zone) => {
          const zoneBeds = groupedBeds[zone];
          if (zoneBeds.length === 0) return null;
          return (
            <div key={zone} style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className={`zone-badge zone-${zone}`}>{zone.toUpperCase()}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>({zoneBeds.length} beds)</span>
              </h3>
              <div className="beds-grid">
                {zoneBeds.map((bed) => (
                  <div key={bed.id} className={`bed-card ${bed.status}`}>
                    <div className="bed-header">
                      <span className="bed-number">{bed.bed_number}</span>
                      <span className={`pill pill-${bed.status}`}>{bed.status}</span>
                    </div>
                    {bed.is_isolation && <div className="bed-info">⚠️ Isolation</div>}
                    {bed.current_patient_name && (
                      <div className="bed-patient">👤 {bed.current_patient_name}</div>
                    )}
                    {bed.occupied_since && (
                      <div className="bed-info">Since: {new Date(bed.occupied_since).toLocaleString()}</div>
                    )}
                    <div className="bed-actions">
                      <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(bed)}>Edit</button>
                      {bed.status === 'available' && (
                        <button className="btn btn-sm btn-primary" onClick={() => openAssignModal(bed)}>Assign</button>
                      )}
                      {bed.status === 'occupied' && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleRelease(bed)}>Release</button>
                      )}
                      {bed.status === 'available' && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(bed)}>Delete</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Bed</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Bed Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.bed_number}
                  onChange={(e) => setCreateForm((f) => ({ ...f, bed_number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Zone</label>
                <select
                  className="form-select"
                  value={createForm.zone}
                  onChange={(e) => setCreateForm((f) => ({ ...f, zone: e.target.value as BedCreate['zone'] }))}
                >
                  {ZONE_OPTIONS.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={createForm.is_isolation ?? false}
                    onChange={(e) => setCreateForm((f) => ({ ...f, is_isolation: e.target.checked }))}
                  />
                  Isolation Room
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedBed && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Bed</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: (e.target.value || undefined) as BedUpdate['status'] }))}
                >
                  {BED_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Zone</label>
                <select
                  className="form-select"
                  value={editForm.zone ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, zone: (e.target.value || undefined) as BedUpdate['zone'] }))}
                >
                  {ZONE_OPTIONS.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={editForm.is_isolation ?? false}
                    onChange={(e) => setEditForm((f) => ({ ...f, is_isolation: e.target.checked }))}
                  />
                  Isolation Room
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && selectedBed && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Patient to {selectedBed.bed_number}</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {waitingPatients.length === 0 ? (
                <div className="empty-state">No waiting patients</div>
              ) : (
                <div className="form-group">
                  <label className="form-label required">Select Patient</label>
                  <select
                    className="form-select"
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                  >
                    <option value="">Choose a patient...</option>
                    {waitingPatients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.first_name} {p.last_name} ({p.mrn}) {p.triage_level ? `- ESI ${p.triage_level}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !selectedPatientId}>
                {submitting ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}