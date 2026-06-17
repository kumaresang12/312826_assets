import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_beds, create_bed, update_bed, delete_bed, assign_bed, release_bed, list_patients } from '../api-client';
import type { BedResponse, BedCreate, BedUpdate, BedListParams, BedZone, BedStatus, PatientResponse } from '../types';
import { BED_ZONE_OPTIONS, BED_STATUS_OPTIONS } from '../types';
export default function BedsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [beds, setBeds] = useState<BedResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<BedListParams>({
    status: (searchParams.get('status') as BedStatus) || undefined,
    zone: undefined,
    page_size: 100,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<BedResponse | null>(null);
  const [showAssign, setShowAssign] = useState<BedResponse | null>(null);
  const [form, setForm] = useState<BedCreate>({ bed_number: '', zone: 'general', has_monitoring: false, has_oxygen: true });
  const [editForm, setEditForm] = useState<BedUpdate>({});
  const [selectedPatient, setSelectedPatient] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const [bedsRes, patientsRes] = await Promise.all([
        list_beds(filters),
        list_patients({ status: 'waiting', page_size: 100 }),
      ]);
      setBeds(bedsRes.items);
      setPatients(patientsRes.items.filter(p => !p.bed_id));
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_bed(form);
      showToast('Bed created', 'success');
      setShowCreate(false);
      setForm({ bed_number: '', zone: 'general', has_monitoring: false, has_oxygen: true });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_bed(showEdit.id, editForm);
      showToast('Bed updated', 'success');
      setShowEdit(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (b: BedResponse) => {
    if (!window.confirm(`Delete bed ${b.bed_number}?`)) return;
    try {
      await delete_bed(b.id);
      showToast('Bed deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAssign = async () => {
    if (!showAssign || !selectedPatient) return;
    setSubmitting(true);
    try {
      await assign_bed(showAssign.id, { patient_id: selectedPatient });
      showToast('Patient assigned', 'success');
      setShowAssign(null);
      setSelectedPatient('');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleRelease = async (b: BedResponse) => {
    if (!window.confirm('Release this bed?')) return;
    try {
      await release_bed(b.id);
      showToast('Bed released', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleMarkAvailable = async (b: BedResponse) => {
    try {
      await update_bed(b.id, { status: 'available' });
      showToast('Bed marked available', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (b: BedResponse) => {
    setEditForm({ zone: b.zone, status: b.status, has_monitoring: b.has_monitoring, has_oxygen: b.has_oxygen });
    setShowEdit(b);
  };
  const handleBedClick = (b: BedResponse) => {
    if (b.status === 'available') {
      setShowAssign(b);
    } else if (b.status === 'occupied' && b.patient_id) {
      navigate(`/patients/${b.patient_id}`);
    }
  };
  const groupedBeds = BED_ZONE_OPTIONS.reduce((acc, zone) => {
    acc[zone] = beds.filter(b => b.zone === zone);
    return acc;
  }, {} as Record<BedZone, BedResponse[]>);
  if (loading) return <div className="loading">Loading beds...</div>;
  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-header">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as BedStatus) || undefined }))}>
                <option value="">All</option>
                {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Zone</label>
              <select value={filters.zone || ''} onChange={e => setFilters(f => ({ ...f, zone: (e.target.value as BedZone) || undefined }))}>
                <option value="">All</option>
                {BED_ZONE_OPTIONS.map(z => <option key={z} value={z}>{z}</option>)}
              </select>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Bed</button>
        </div>
      </div>
      {beds.length === 0 ? (
        <div className="empty-state">No beds matching criteria</div>
      ) : (
        BED_ZONE_OPTIONS.map(zone => {
          const zoneBeds = groupedBeds[zone];
          if (zoneBeds.length === 0 && (filters.zone && filters.zone !== zone)) return null;
          if (zoneBeds.length === 0) return null;
          return (
            <div key={zone} className="zone-section">
              <h3 className={`zone-header badge-${zone}`}>{zone.charAt(0).toUpperCase() + zone.slice(1)} Zone</h3>
              <div className="bed-grid">
                {zoneBeds.map(bed => (
                  <div key={bed.id} className={`bed-card ${bed.status}`} onClick={() => handleBedClick(bed)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div className="bed-number">{bed.bed_number}</div>
                        <span className={`pill pill-${bed.status}`}>{bed.status}</span>
                      </div>
                      <div className="actions-row" onClick={e => e.stopPropagation()}>
                        <button className="icon-btn" onClick={() => openEdit(bed)}>✏️</button>
                        <button className="icon-btn danger" onClick={() => handleDelete(bed)}>🗑️</button>
                      </div>
                    </div>
                    <div className="bed-icons">
                      <span className={`bed-icon ${bed.has_monitoring ? 'active' : ''}`}>📊 Monitor</span>
                      <span className={`bed-icon ${bed.has_oxygen ? 'active' : ''}`}>💨 O2</span>
                    </div>
                    {bed.patient_name && (
                      <div className="bed-patient">
                        <strong>{bed.patient_name}</strong>
                        {bed.patient_triage_level && <span className={`pill pill-triage-${bed.patient_triage_level}`} style={{ marginLeft: '0.5rem' }}>ESI {bed.patient_triage_level}</span>}
                      </div>
                    )}
                    <div className="bed-actions" onClick={e => e.stopPropagation()}>
                      {bed.status === 'occupied' && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleRelease(bed)}>Release</button>
                      )}
                      {bed.status === 'cleaning' && (
                        <button className="btn btn-sm btn-success" onClick={() => handleMarkAvailable(bed)}>Mark Available</button>
                      )}
                      {bed.status === 'available' && (
                        <button className="btn btn-sm btn-primary" onClick={() => setShowAssign(bed)}>Assign Patient</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Bed</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Bed Number</label>
                <input className="form-input" value={form.bed_number} onChange={e => setForm(f => ({ ...f, bed_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Zone</label>
                <select className="form-input" value={form.zone} onChange={e => setForm(f => ({ ...f, zone: e.target.value as BedZone }))}>
                  {BED_ZONE_OPTIONS.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
              </div>
              <div className="checkbox-group">
                <input type="checkbox" id="monitoring" checked={form.has_monitoring} onChange={e => setForm(f => ({ ...f, has_monitoring: e.target.checked }))} />
                <label htmlFor="monitoring">Has Monitoring</label>
              </div>
              <div className="checkbox-group">
                <input type="checkbox" id="oxygen" checked={form.has_oxygen} onChange={e => setForm(f => ({ ...f, has_oxygen: e.target.checked }))} />
                <label htmlFor="oxygen">Has Oxygen</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Bed</h2>
              <button className="modal-close" onClick={() => setShowEdit(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Zone</label>
                <select className="form-input" value={editForm.zone || ''} onChange={e => setEditForm(f => ({ ...f, zone: e.target.value as BedZone }))}>
                  {BED_ZONE_OPTIONS.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as BedStatus }))}>
                  {BED_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="checkbox-group">
                <input type="checkbox" id="edit-monitoring" checked={editForm.has_monitoring || false} onChange={e => setEditForm(f => ({ ...f, has_monitoring: e.target.checked }))} />
                <label htmlFor="edit-monitoring">Has Monitoring</label>
              </div>
              <div className="checkbox-group">
                <input type="checkbox" id="edit-oxygen" checked={editForm.has_oxygen || false} onChange={e => setEditForm(f => ({ ...f, has_oxygen: e.target.checked }))} />
                <label htmlFor="edit-oxygen">Has Oxygen</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssign && (
        <div className="modal-overlay" onClick={() => setShowAssign(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Patient to {showAssign.bed_number}</h2>
              <button className="modal-close" onClick={() => setShowAssign(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Patient</label>
                <select className="form-input" value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}>
                  <option value="">Select...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} (ESI {p.triage_level})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssign(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !selectedPatient}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}