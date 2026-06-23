import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_patient_allergies, create_patient_allergy, delete_allergy } from '../api-client';
import type { PatientResponse, PatientUpdate, AllergyResponse, AllergyCreate } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS, REACTION_TYPE_OPTIONS, SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [allergies, setAllergies] = useState<AllergyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAllergyModal, setShowAllergyModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [allergyForm, setAllergyForm] = useState<AllergyCreate>({ allergen: '', reaction_type: 'ALLERGY', severity: 'MILD' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, a] = await Promise.all([get_patient(id), list_patient_allergies(id)]);
      setPatient(p);
      setAllergies(a.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!patient) return;
    setEditForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, ssn: patient.ssn, phone: patient.phone, email: patient.email, address: patient.address, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, status: patient.status });
    setShowEditModal(true);
  };
  const handleUpdatePatient = async () => {
    if (!id) return;
    try {
      await update_patient(id, editForm);
      setToast('Patient updated');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openAddAllergy = () => {
    setAllergyForm({ allergen: '', reaction_type: 'ALLERGY', severity: 'MILD' });
    setShowAllergyModal(true);
  };
  const handleCreateAllergy = async () => {
    if (!id) return;
    try {
      await create_patient_allergy(id, allergyForm);
      setToast('Allergy added');
      setShowAllergyModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDeleteAllergy = async (allergy: AllergyResponse) => {
    if (!window.confirm(`Delete allergy ${allergy.allergen}?`)) return;
    try {
      await delete_allergy(allergy.id);
      setToast('Allergy deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const classes: Record<string, string> = { ACTIVE: 'pill pill-green', INACTIVE: 'pill pill-gray', DECEASED: 'pill pill-black' };
    return <span className={classes[status] || 'pill pill-gray'}>{status}</span>;
  };
  const getSeverityPill = (severity: string) => {
    const classes: Record<string, string> = { MILD: 'pill pill-yellow', MODERATE: 'pill pill-orange', SEVERE: 'pill pill-red', LIFE_THREATENING: 'pill pill-dark-red' };
    return <span className={classes[severity] || 'pill pill-gray'}>{severity}</span>;
  };
  const allergyColumns: Column<AllergyResponse>[] = [
    { key: 'allergen', header: 'Allergen' },
    { key: 'reaction_type', header: 'Type' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(String(v)) },
    { key: 'reaction_description', header: 'Reaction', render: (v) => String(v || '-') },
    { key: 'onset_date', header: 'Onset Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="icon-btn danger" onClick={() => handleDeleteAllergy(row)} title="Delete">🗑️</button>
    )},
  ];
  if (loading) return <div className="loading">Loading patient...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!patient) return <div className="error">Patient not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/patients')}>← Back to Patients</button>
      <div className="page-header">
        <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit Patient</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Demographics</h3>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{patient.mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{patient.date_of_birth}</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{patient.gender}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(patient.status)}</span></div>
          <div className="detail-row"><span className="detail-label">SSN</span><span className="detail-value">{patient.ssn || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Contact</h3>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{patient.address || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Insurance</h3>
          <div className="detail-row"><span className="detail-label">Provider</span><span className="detail-value">{patient.insurance_provider || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Policy #</span><span className="detail-value">{patient.insurance_policy_number || '-'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Allergies</h3>
          <button className="btn btn-primary btn-sm" onClick={openAddAllergy}>+ Add Allergy</button>
        </div>
        <DataTable data={allergies} columns={allergyColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={editForm.date_of_birth || ''} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={editForm.gender || ''} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as PatientUpdate['gender'] })}>
                    {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PatientUpdate['status'] })}>
                  {PATIENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SSN</label>
                  <input type="text" className="form-input" value={editForm.ssn || ''} onChange={(e) => setEditForm({ ...editForm, ssn: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={editForm.address || ''} onChange={(e) => setEditForm({ ...editForm, address: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input type="text" className="form-input" value={editForm.insurance_provider || ''} onChange={(e) => setEditForm({ ...editForm, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input type="text" className="form-input" value={editForm.insurance_policy_number || ''} onChange={(e) => setEditForm({ ...editForm, insurance_policy_number: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdatePatient}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showAllergyModal && (
        <div className="modal-overlay" onClick={() => setShowAllergyModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Allergy</h3>
              <button className="modal-close" onClick={() => setShowAllergyModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Allergen <span className="required">*</span></label>
                <input type="text" className="form-input" value={allergyForm.allergen} onChange={(e) => setAllergyForm({ ...allergyForm, allergen: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Reaction Type <span className="required">*</span></label>
                  <select className="form-select" value={allergyForm.reaction_type} onChange={(e) => setAllergyForm({ ...allergyForm, reaction_type: e.target.value as AllergyCreate['reaction_type'] })}>
                    {REACTION_TYPE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={allergyForm.severity} onChange={(e) => setAllergyForm({ ...allergyForm, severity: e.target.value as AllergyCreate['severity'] })}>
                    {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reaction Description</label>
                <textarea className="form-textarea" value={allergyForm.reaction_description || ''} onChange={(e) => setAllergyForm({ ...allergyForm, reaction_description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Onset Date</label>
                <input type="date" className="form-input" value={allergyForm.onset_date || ''} onChange={(e) => setAllergyForm({ ...allergyForm, onset_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAllergyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateAllergy}>Add</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}