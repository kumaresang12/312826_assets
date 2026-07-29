import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  X,
  User,
  Phone,
  Mail,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getPatients, createPatient, updatePatient } from '../api-client';
import type { Patient, PatientCreate, PatientUpdate, Gender } from '../types';

function Patients() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState<PatientCreate>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'M',
    phone_primary: '',
    phone_secondary: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    zip_code: '',
    insurance_provider: '',
    insurance_policy_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadPatients();
  }, [searchQuery]);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const data = await getPatients(searchQuery || undefined);
      setPatients(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (patient?: Patient) => {
    if (patient) {
      setEditingPatient(patient);
      setFormData({
        first_name: patient.first_name,
        last_name: patient.last_name,
        date_of_birth: patient.date_of_birth,
        gender: patient.gender,
        phone_primary: patient.phone_primary,
        phone_secondary: patient.phone_secondary || '',
        email: patient.email || '',
        address_line1: patient.address_line1 || '',
        address_line2: patient.address_line2 || '',
        city: patient.city || '',
        state: patient.state || '',
        zip_code: patient.zip_code || '',
        insurance_provider: patient.insurance_provider || '',
        insurance_policy_number: patient.insurance_policy_number || '',
        emergency_contact_name: patient.emergency_contact_name || '',
        emergency_contact_phone: patient.emergency_contact_phone || '',
      });
    } else {
      setEditingPatient(null);
      setFormData({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'M',
        phone_primary: '',
        phone_secondary: '',
        email: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        zip_code: '',
        insurance_provider: '',
        insurance_policy_number: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingPatient(null);
  };

  const handleSubmit = async () => {
    if (!formData.first_name || !formData.last_name || !formData.date_of_birth || !formData.phone_primary) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setFormLoading(true);

      if (editingPatient) {
        const updateData: PatientUpdate = {};
        if (formData.first_name !== editingPatient.first_name) updateData.first_name = formData.first_name;
        if (formData.last_name !== editingPatient.last_name) updateData.last_name = formData.last_name;
        if (formData.phone_primary !== editingPatient.phone_primary) updateData.phone_primary = formData.phone_primary;
        if (formData.phone_secondary !== editingPatient.phone_secondary) updateData.phone_secondary = formData.phone_secondary || null;
        if (formData.email !== editingPatient.email) updateData.email = formData.email || null;
        if (formData.address_line1 !== editingPatient.address_line1) updateData.address_line1 = formData.address_line1 || null;
        if (formData.city !== editingPatient.city) updateData.city = formData.city || null;
        if (formData.state !== editingPatient.state) updateData.state = formData.state || null;
        if (formData.zip_code !== editingPatient.zip_code) updateData.zip_code = formData.zip_code || null;
        if (formData.insurance_provider !== editingPatient.insurance_provider) updateData.insurance_provider = formData.insurance_provider || null;
        if (formData.insurance_policy_number !== editingPatient.insurance_policy_number) updateData.insurance_policy_number = formData.insurance_policy_number || null;

        await updatePatient(editingPatient.id, updateData);
      } else {
        await createPatient(formData);
      }

      handleCloseModal();
      loadPatients();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save patient');
    } finally {
      setFormLoading(false);
    }
  };

  const calculateAge = (dateStr: string): number => {
    const birthDate = new Date(dateStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Pagination
  const totalPages = Math.ceil(patients.length / itemsPerPage);
  const paginatedPatients = patients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div>
      {/* Search and Actions */}
      <div className="filter-bar">
        <div className="filter-group" style={{ flex: 1, maxWidth: '400px' }}>
          <label className="filter-label">Search Patients</label>
          <div className="search-input-wrapper">
            <Search size={18} />
            <input
              type="text"
              className="form-input"
              placeholder="Search by name, MRN, or phone..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <div className="filter-group" style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={18} />
            Register Patient
          </button>
        </div>
      </div>

      {/* Patients Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Patient Registry</h3>
          <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            {patients.length} patients
          </span>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertTriangle size={32} />
            </div>
            <p className="empty-state-description">{error}</p>
          </div>
        ) : patients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <User size={32} />
            </div>
            <h3 className="empty-state-title">No Patients Found</h3>
            <p className="empty-state-description">
              {searchQuery
                ? 'No patients match your search criteria.'
                : 'No patients have been registered yet.'}
            </p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>MRN</th>
                    <th>Name</th>
                    <th>Age / Gender</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Insurance</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPatients.map((patient) => (
                    <tr key={patient.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 500 }}>{patient.mrn}</td>
                      <td>
                        <div style={{ fontWeight: 500 }}>
                          {patient.first_name} {patient.last_name}
                        </div>
                      </td>
                      <td>
                        {calculateAge(patient.date_of_birth)} yrs / {patient.gender}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                          <Phone size={14} style={{ color: 'var(--text-tertiary)' }} />
                          {patient.phone_primary}
                        </div>
                      </td>
                      <td>
                        {patient.email ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                            <Mail size={14} style={{ color: 'var(--text-tertiary)' }} />
                            {patient.email}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                        )}
                      </td>
                      <td>
                        {patient.insurance_provider ? (
                          <span className="badge badge-teal">{patient.insurance_provider}</span>
                        ) : (
                          <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenModal(patient)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                {Math.min(currentPage * itemsPerPage, patients.length)} of {patients.length}
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Patient Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Register New Patient'}
              </h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {/* Basic Info */}
              <h4 style={{ marginBottom: 'var(--spacing-4)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                Basic Information
              </h4>
              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    disabled={!!editingPatient}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender *</label>
                  <select
                    className="form-select"
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
                    disabled={!!editingPatient}
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="O">Other</option>
                  </select>
                </div>
              </div>

              {/* Contact Info */}
              <h4 style={{ marginBottom: 'var(--spacing-4)', marginTop: 'var(--spacing-6)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                Contact Information
              </h4>
              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Primary Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone_primary}
                    onChange={(e) => setFormData({ ...formData, phone_primary: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Secondary Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone_secondary || ''}
                    onChange={(e) => setFormData({ ...formData, phone_secondary: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--spacing-4)' }}>
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              {/* Address */}
              <h4 style={{ marginBottom: 'var(--spacing-4)', marginTop: 'var(--spacing-6)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                Address
              </h4>
              <div className="form-group" style={{ marginBottom: 'var(--spacing-4)' }}>
                <label className="form-label">Street Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.address_line1 || ''}
                  onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                />
              </div>

              <div className="grid-3" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.city || ''}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.state || ''}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">ZIP Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.zip_code || ''}
                    onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                  />
                </div>
              </div>

              {/* Insurance */}
              <h4 style={{ marginBottom: 'var(--spacing-4)', marginTop: 'var(--spacing-6)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                Insurance Information
              </h4>
              <div className="grid-2" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.insurance_provider || ''}
                    onChange={(e) => setFormData({ ...formData, insurance_provider: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.insurance_policy_number || ''}
                    onChange={(e) => setFormData({ ...formData, insurance_policy_number: e.target.value })}
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <h4 style={{ marginBottom: 'var(--spacing-4)', marginTop: 'var(--spacing-6)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                Emergency Contact
              </h4>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.emergency_contact_name || ''}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.emergency_contact_phone || ''}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={handleCloseModal}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={formLoading}
              >
                {formLoading ? 'Saving...' : editingPatient ? 'Update Patient' : 'Register Patient'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Patients;
