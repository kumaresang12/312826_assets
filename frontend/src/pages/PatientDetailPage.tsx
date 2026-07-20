import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientRequest, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    middle_name: null,
    date_of_birth: '',
    gender: null,
    phone: '',
    email: '',
    address_line1: null,
    address_line2: null,
    city: null,
    state: null,
    zip_code: null,
    insurance_carrier: null,
    insurance_policy_number: null,
    emergency_contact_name: null,
    emergency_contact_phone: null,
    emergency_contact_relationship: null,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadPatient(id);
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPatient = async (patientId: string) => {
    try {
      setLoading(true);
      const response = await get_patient(patientId);
      setPatient(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address_line1: patient.address_line1,
      address_line2: patient.address_line2,
      city: patient.city,
      state: patient.state,
      zip_code: patient.zip_code,
      insurance_carrier: patient.insurance_carrier,
      insurance_policy_number: patient.insurance_policy_number,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      emergency_contact_relationship: patient.emergency_contact_relationship,
    });
    setShowEditModal(true);
  };

  const handleEditPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    
    try {
      setSubmitting(true);
      const updatedPatient = await update_patient(patient.id, form);
      setPatient(updatedPatient);
      setShowEditModal(false);
      setToast('Patient updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading patient...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!patient) return <div className="error">Patient not found</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1>{patient.first_name} {patient.last_name}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            Back
          </button>
          <button 
            className="btn btn-primary"
            onClick={openEditModal}
          >
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Patient Information</h2>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">MRN</div>
              <div className="detail-value">{patient.mrn}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Full Name</div>
              <div className="detail-value">
                {patient.first_name} {patient.middle_name && `${patient.middle_name} `}{patient.last_name}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{patient.date_of_birth}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Gender</div>
              <div className="detail-value">
                {patient.gender ? 
                  (patient.gender === 'prefer_not_to_say' ? 'Prefer not to say' : 
                   patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)) 
                  : 'Not specified'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{patient.phone}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{patient.email}</div>
            </div>
            {patient.address_line1 && (
              <div className="detail-item">
                <div className="detail-label">Address</div>
                <div className="detail-value">
                  {patient.address_line1}
                  {patient.address_line2 && <br />}
                  {patient.address_line2}
                  {(patient.city || patient.state || patient.zip_code) && <br />}
                  {patient.city && `${patient.city}, `}
                  {patient.state} {patient.zip_code}
                </div>
              </div>
            )}
            {patient.insurance_carrier && (
              <div className="detail-item">
                <div className="detail-label">Insurance Carrier</div>
                <div className="detail-value">{patient.insurance_carrier}</div>
              </div>
            )}
            {patient.insurance_policy_number && (
              <div className="detail-item">
                <div className="detail-label">Policy Number</div>
                <div className="detail-value">{patient.insurance_policy_number}</div>
              </div>
            )}
            {patient.emergency_contact_name && (
              <div className="detail-item">
                <div className="detail-label">Emergency Contact</div>
                <div className="detail-value">
                  {patient.emergency_contact_name}
                  {patient.emergency_contact_phone && <br />}
                  {patient.emergency_contact_phone}
                  {patient.emergency_contact_relationship && <br />}
                  {patient.emergency_contact_relationship}
                </div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">
                {new Date(patient.created_at).toLocaleDateString()}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">
                {new Date(patient.updated_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditPatient}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.middle_name || ''}
                    onChange={(e) => setForm({ ...form, middle_name: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select 
                    className="form-select"
                    value={form.gender || ''}
                    onChange={(e) => setForm({ ...form, gender: (e.target.value as Gender) || null })}
                  >
                    <option value="">Select gender</option>
                    {GENDER_OPTIONS.map(option => (
                      <option key={option} value={option}>
                        {option === 'prefer_not_to_say' ? 'Prefer not to say' : 
                         option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input 
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Carrier</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.insurance_carrier || ''}
                    onChange={(e) => setForm({ ...form, insurance_carrier: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}