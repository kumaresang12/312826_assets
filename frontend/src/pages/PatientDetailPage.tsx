import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_patient_encounters, create_encounter } from '../api-client';
import type { PatientResponse, PatientUpdate, EncounterResponse, EncounterCreate, Gender, PatientStatus } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [encounters, setEncounters] = useState<EncounterResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [encounterModalOpen, setEncounterModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [encounterForm, setEncounterForm] = useState<EncounterCreate>({ patient_id: '', encounter_date: '', chief_complaint: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [p, e] = await Promise.all([get_patient(id), list_patient_encounters(id)]);
        setPatient(p);
        setEncounters(e.items);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      ssn: patient.ssn,
      email: patient.email,
      address_line1: patient.address_line1,
      address_city: patient.address_city,
      address_state: patient.address_state,
      address_zip: patient.address_zip,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      insurance_provider: patient.insurance_provider,
      insurance_policy_number: patient.insurance_policy_number,
      insurance_group_number: patient.insurance_group_number,
      status: patient.status,
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setEditModalOpen(false);
      setToast('Patient updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEncounterModal = () => {
    if (!id) return;
    setEncounterForm({ patient_id: id, encounter_date: new Date().toISOString().slice(0, 16), chief_complaint: '' });
    setEncounterModalOpen(true);
  };

  const handleEncounterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_encounter(encounterForm);
      const enc = await list_patient_encounters(id!);
      setEncounters(enc.items);
      setEncounterModalOpen(false);
      setToast('Encounter created');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="card"><div className="skeleton" style={{ height: '200px' }}></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!patient) return <div className="card">Patient not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/patients')}>← Back to Patients</button>
      <div className="page-header">
        <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={openEncounterModal}>+ New Encounter</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Patient Information</div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{patient.mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{patient.gender}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className={`pill pill-${patient.status.toLowerCase()}`}>{patient.status}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Address</div>
          <div className="detail-row"><span className="detail-label">Street</span><span className="detail-value">{patient.address_line1 || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{patient.address_city || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{patient.address_state || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">ZIP</span><span className="detail-value">{patient.address_zip || '-'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Emergency Contact</div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.emergency_contact_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.emergency_contact_phone || '-'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Insurance</div>
          <div className="detail-row"><span className="detail-label">Provider</span><span className="detail-value">{patient.insurance_provider || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Policy #</span><span className="detail-value">{patient.insurance_policy_number || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Group #</span><span className="detail-value">{patient.insurance_group_number || '-'}</span></div>
        </div>
      </div>
      <div className="list-section">
        <h2 style={{ marginBottom: '1rem' }}>Encounters</h2>
        {encounters.length === 0 ? (
          <div className="empty-state">No encounters found</div>
        ) : (
          encounters.map(enc => (
            <div key={enc.id} className="list-item" onClick={() => navigate(`/encounters/${enc.id}`)}>
              <div>
                <div style={{ fontWeight: 500 }}>{new Date(enc.encounter_date).toLocaleString()}</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{enc.chief_complaint}</div>
              </div>
              <span className={`pill pill-${enc.status.toLowerCase().replace(' ', '-')}`}>{enc.status}</span>
            </div>
          ))
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as Gender })}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PatientStatus })}>
                      {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {encounterModalOpen && (
        <div className="modal-overlay" onClick={() => setEncounterModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Encounter</h2>
              <button className="modal-close" onClick={() => setEncounterModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleEncounterSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Encounter Date</label>
                  <input type="datetime-local" className="form-input" value={encounterForm.encounter_date} onChange={e => setEncounterForm({ ...encounterForm, encounter_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Chief Complaint</label>
                  <textarea className="form-textarea" value={encounterForm.chief_complaint} onChange={e => setEncounterForm({ ...encounterForm, chief_complaint: e.target.value })} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEncounterModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}