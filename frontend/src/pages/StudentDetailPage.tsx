import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_student,
  update_student,
  create_emergency_contact,
  update_emergency_contact,
  delete_emergency_contact,
  create_address,
  update_address,
  delete_address,
  check_duplicate_student
} from '../api-client';
import type {
  StudentDetailResponse,
  StudentUpdate,
  EmergencyContactResponse,
  EmergencyContactCreate,
  EmergencyContactUpdate,
  AddressResponse,
  AddressCreate,
  AddressUpdate
} from '../types';
import { GENDER_OPTIONS, ETHNICITY_OPTIONS, GRADE_LEVEL_OPTIONS, STUDENT_STATUS_OPTIONS, RELATIONSHIP_OPTIONS, ADDRESS_TYPE_OPTIONS } from '../types';
function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContactResponse | null>(null);
  const [editingAddress, setEditingAddress] = useState<AddressResponse | null>(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicates, setDuplicates] = useState<StudentDetailResponse[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadStudent = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_student(id);
      setStudent(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStudent(); }, [id]);
  const handleUpdateStudent = async (data: StudentUpdate) => {
    if (!id) return;
    try {
      await update_student(id, data);
      showToast('Student updated successfully', 'success');
      setShowEditModal(false);
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleCreateContact = async (data: EmergencyContactCreate) => {
    if (!id) return;
    try {
      await create_emergency_contact(id, data);
      showToast('Contact added successfully', 'success');
      setShowContactModal(false);
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdateContact = async (data: EmergencyContactUpdate) => {
    if (!editingContact) return;
    try {
      await update_emergency_contact(editingContact.id, data);
      showToast('Contact updated successfully', 'success');
      setEditingContact(null);
      setShowContactModal(false);
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDeleteContact = async (contact: EmergencyContactResponse) => {
    if (!window.confirm('Are you sure you want to delete this contact?')) return;
    try {
      await delete_emergency_contact(contact.id);
      showToast('Contact deleted successfully', 'success');
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleCreateAddress = async (data: AddressCreate) => {
    if (!id) return;
    try {
      await create_address(id, data);
      showToast('Address added successfully', 'success');
      setShowAddressModal(false);
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdateAddress = async (data: AddressUpdate) => {
    if (!editingAddress) return;
    try {
      await update_address(editingAddress.id, data);
      showToast('Address updated successfully', 'success');
      setEditingAddress(null);
      setShowAddressModal(false);
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDeleteAddress = async (address: AddressResponse) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      await delete_address(address.id);
      showToast('Address deleted successfully', 'success');
      loadStudent();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleCheckDuplicates = async () => {
    if (!student) return;
    setCheckingDuplicates(true);
    try {
      const result = await check_duplicate_student({
        first_name: student.first_name,
        last_name: student.last_name,
        date_of_birth: student.date_of_birth
      });
      setDuplicates(result.potential_duplicates as StudentDetailResponse[]);
      setShowDuplicateModal(true);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCheckingDuplicates(false);
    }
  };
  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }
  if (error || !student) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="empty-icon">⚠️</div>
            <div className="empty-title">Error loading student</div>
            <div className="empty-text">{error || 'Student not found'}</div>
            <button className="btn btn-primary" onClick={() => navigate('/students')} style={{ marginTop: '16px' }}>
              Back to Students
            </button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>
      <div className="detail-header">
        <div className="detail-avatar">
          {student.photo_url ? (
            <img src={student.photo_url} alt={student.first_name} />
          ) : (
            `${student.first_name[0]}${student.last_name[0]}`
          )}
        </div>
        <div className="detail-info">
          <h1 className="detail-name">
            {student.first_name} {student.middle_name || ''} {student.last_name} {student.suffix || ''}
          </h1>
          <div className="detail-meta">
            <span className="detail-meta-item">🆔 {student.student_id}</span>
            <span className="detail-meta-item">
              <span className={`pill ${getStatusPillClass(student.status)}`}>{formatLabel(student.status)}</span>
            </span>
            <span className="detail-meta-item">📚 Grade {formatLabel(student.grade_level)}</span>
            {student.preferred_name && (
              <span className="detail-meta-item">👤 Prefers: {student.preferred_name}</span>
            )}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={handleCheckDuplicates} disabled={checkingDuplicates}>
            {checkingDuplicates ? '⏳' : '🔍'} Check Duplicates
          </button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            ✏️ Edit Profile
          </button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
          </div>
          <div className="card-body">
            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Date of Birth</div>
                <div className="info-value">{formatDate(student.date_of_birth)}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Gender</div>
                <div className="info-value">{formatLabel(student.gender)}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Ethnicity</div>
                <div className="info-value">{student.ethnicity ? formatLabel(student.ethnicity) : '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">SSN</div>
                <div className="info-value">{student.ssn_masked || '-'}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Academic Information</h3>
          </div>
          <div className="card-body">
            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Grade Level</div>
                <div className="info-value">{formatLabel(student.grade_level)}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Enrollment Date</div>
                <div className="info-value">{student.enrollment_date ? formatDate(student.enrollment_date) : '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Primary Language</div>
                <div className="info-value">{student.primary_language || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Secondary Language</div>
                <div className="info-value">{student.secondary_language || '-'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {student.special_accommodations && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-header">
            <h3 className="card-title">Special Accommodations</h3>
          </div>
          <div className="card-body">
            <p>{student.special_accommodations}</p>
          </div>
        </div>
      )}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Emergency Contacts ({student.emergency_contacts.length})</h3>
          <button className="btn btn-primary" onClick={() => { setEditingContact(null); setShowContactModal(true); }}>
            + Add Contact
          </button>
        </div>
        {student.emergency_contacts.length === 0 ? (
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-icon">📞</div>
              <div className="empty-title">No emergency contacts</div>
              <div className="empty-text">Add an emergency contact for this student</div>
            </div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>Name</th>
                  <th>Relationship</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Pickup Auth</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {student.emergency_contacts.sort((a, b) => a.priority - b.priority).map(contact => (
                  <tr key={contact.id}>
                    <td><span className="pill pill-info">{contact.priority}</span></td>
                    <td>{contact.first_name} {contact.last_name}</td>
                    <td><span className={`pill ${getRelationshipPillClass(contact.relationship)}`}>{formatLabel(contact.relationship)}</span></td>
                    <td>{contact.phone_primary}</td>
                    <td>{contact.email || '-'}</td>
                    <td>
                      {contact.is_authorized_pickup ? (
                        <span className="badge badge-check">✓ Yes</span>
                      ) : (
                        <span className="badge badge-cross">✗ No</span>
                      )}
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn-icon" onClick={() => { setEditingContact(contact); setShowContactModal(true); }}>✏️</button>
                        <button className="btn-icon danger" onClick={() => handleDeleteContact(contact)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Addresses ({student.addresses.length})</h3>
          <button className="btn btn-primary" onClick={() => { setEditingAddress(null); setShowAddressModal(true); }}>
            + Add Address
          </button>
        </div>
        {student.addresses.length === 0 ? (
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-icon">🏠</div>
              <div className="empty-title">No addresses</div>
              <div className="empty-text">Add an address for this student</div>
            </div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Address</th>
                  <th>City</th>
                  <th>State</th>
                  <th>ZIP</th>
                  <th>Current</th>
                  <th>Effective</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {student.addresses.map(address => (
                  <tr key={address.id}>
                    <td><span className={`pill ${getAddressTypePillClass(address.address_type)}`}>{formatLabel(address.address_type)}</span></td>
                    <td>{address.street_line1}{address.street_line2 ? `, ${address.street_line2}` : ''}</td>
                    <td>{address.city}</td>
                    <td>{address.state}</td>
                    <td>{address.postal_code}</td>
                    <td>
                      {address.is_current ? (
                        <span className="badge badge-check">✓ Yes</span>
                      ) : (
                        <span className="badge badge-cross">✗ No</span>
                      )}
                    </td>
                    <td>{address.effective_date ? formatDate(address.effective_date) : '-'}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn-icon" onClick={() => { setEditingAddress(address); setShowAddressModal(true); }}>✏️</button>
                        <button className="btn-icon danger" onClick={() => handleDeleteAddress(address)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <EditStudentModal
          student={student}
          onClose={() => setShowEditModal(false)}
          onSubmit={handleUpdateStudent}
        />
      )}
      {showContactModal && (
        <ContactModal
          contact={editingContact}
          onClose={() => { setShowContactModal(false); setEditingContact(null); }}
          onSubmit={editingContact ? (data) => handleUpdateContact(data as EmergencyContactUpdate) : (data) => handleCreateContact(data as EmergencyContactCreate)}
        />
      )}
      {showAddressModal && (
        <AddressModal
          address={editingAddress}
          onClose={() => { setShowAddressModal(false); setEditingAddress(null); }}
          onSubmit={editingAddress ? (data) => handleUpdateAddress(data as AddressUpdate) : (data) => handleCreateAddress(data as AddressCreate)}
        />
      )}
      {showDuplicateModal && (
        <div className="modal-overlay" onClick={() => setShowDuplicateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Duplicate Check Results</h2>
              <button className="modal-close" onClick={() => setShowDuplicateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {duplicates.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">✅</div>
                  <div className="empty-title">No duplicates found</div>
                  <div className="empty-text">This student record appears to be unique</div>
                </div>
              ) : (
                <div>
                  <p style={{ marginBottom: '16px', color: 'var(--color-text-secondary)' }}>
                    Found {duplicates.length} potential duplicate(s):
                  </p>
                  {duplicates.map(dup => (
                    <div key={dup.id} style={{ padding: '12px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: '8px' }}>
                      <div style={{ fontWeight: 500 }}>{dup.first_name} {dup.last_name}</div>
                      <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                        ID: {dup.student_id} | DOB: {formatDate(dup.date_of_birth)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDuplicateModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
interface EditStudentModalProps {
  student: StudentDetailResponse;
  onClose: () => void;
  onSubmit: (data: StudentUpdate) => Promise<void>;
}
function EditStudentModal({ student, onClose, onSubmit }: EditStudentModalProps) {
  const [form, setForm] = useState<StudentUpdate>({
    first_name: student.first_name,
    middle_name: student.middle_name,
    last_name: student.last_name,
    suffix: student.suffix,
    preferred_name: student.preferred_name,
    date_of_birth: student.date_of_birth,
    gender: student.gender,
    ethnicity: student.ethnicity,
    primary_language: student.primary_language,
    secondary_language: student.secondary_language,
    grade_level: student.grade_level,
    enrollment_date: student.enrollment_date,
    status: student.status,
    photo_url: student.photo_url,
    special_accommodations: student.special_accommodations
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Student</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" type="text" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" type="text" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <select className="form-select" value={form.grade_level || ''} onChange={(e) => setForm({ ...form, grade_level: e.target.value as StudentUpdate['grade_level'] })}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{formatLabel(g)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as StudentUpdate['status'] })}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatLabel(s)}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-select" value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value as StudentUpdate['gender'] })}>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{formatLabel(g)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Ethnicity</label>
                <select className="form-select" value={form.ethnicity || ''} onChange={(e) => setForm({ ...form, ethnicity: (e.target.value || undefined) as StudentUpdate['ethnicity'] })}>
                  <option value="">Select...</option>
                  {ETHNICITY_OPTIONS.map(e => <option key={e} value={e}>{formatLabel(e)}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Special Accommodations</label>
              <textarea className="form-textarea" value={form.special_accommodations || ''} onChange={(e) => setForm({ ...form, special_accommodations: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
interface ContactModalProps {
  contact?: EmergencyContactResponse | null;
  onClose: () => void;
  onSubmit: (data: EmergencyContactCreate) => Promise<void>;
}
function ContactModal({ contact, onClose, onSubmit }: ContactModalProps) {
  const [form, setForm] = useState<EmergencyContactCreate>({
    first_name: contact?.first_name || '',
    last_name: contact?.last_name || '',
    relationship: contact?.relationship || 'parent',
    phone_primary: contact?.phone_primary || '',
    phone_secondary: contact?.phone_secondary || '',
    email: contact?.email || '',
    priority: contact?.priority || 1,
    is_authorized_pickup: contact?.is_authorized_pickup || false,
    notes: contact?.notes || ''
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{contact ? 'Edit Contact' : 'Add Contact'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name<span className="required">*</span></label>
                <input className="form-input" type="text" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name<span className="required">*</span></label>
                <input className="form-input" type="text" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Relationship<span className="required">*</span></label>
                <select className="form-select" required value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value as EmergencyContactCreate['relationship'] })}>
                  {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{formatLabel(r)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority<span className="required">*</span></label>
                <input className="form-input" type="number" min="1" max="10" required value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone (Primary)<span className="required">*</span></label>
                <input className="form-input" type="tel" required value={form.phone_primary} onChange={(e) => setForm({ ...form, phone_primary: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone (Secondary)</label>
                <input className="form-input" type="tel" value={form.phone_secondary || ''} onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={form.is_authorized_pickup || false} onChange={(e) => setForm({ ...form, is_authorized_pickup: e.target.checked })} />
                <span>Authorized for Pickup</span>
              </label>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : (contact ? 'Update' : 'Add')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
interface AddressModalProps {
  address?: AddressResponse | null;
  onClose: () => void;
  onSubmit: (data: AddressCreate) => Promise<void>;
}
function AddressModal({ address, onClose, onSubmit }: AddressModalProps) {
  const [form, setForm] = useState<AddressCreate>({
    address_type: address?.address_type || 'home',
    street_line1: address?.street_line1 || '',
    street_line2: address?.street_line2 || '',
    city: address?.city || '',
    state: address?.state || '',
    postal_code: address?.postal_code || '',
    country: address?.country || 'USA',
    is_current: address?.is_current ?? true,
    effective_date: address?.effective_date || '',
    end_date: address?.end_date || ''
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{address ? 'Edit Address' : 'Add Address'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Address Type<span className="required">*</span></label>
              <select className="form-select" required value={form.address_type} onChange={(e) => setForm({ ...form, address_type: e.target.value as AddressCreate['address_type'] })}>
                {ADDRESS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{formatLabel(t)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Street Address<span className="required">*</span></label>
              <input className="form-input" type="text" required value={form.street_line1} onChange={(e) => setForm({ ...form, street_line1: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Apt/Suite/Unit</label>
              <input className="form-input" type="text" value={form.street_line2 || ''} onChange={(e) => setForm({ ...form, street_line2: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City<span className="required">*</span></label>
                <input className="form-input" type="text" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">State<span className="required">*</span></label>
                <input className="form-input" type="text" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">ZIP Code<span className="required">*</span></label>
                <input className="form-input" type="text" required value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input className="form-input" type="text" value={form.country || 'USA'} onChange={(e) => setForm({ ...form, country: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={form.is_current ?? true} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} />
                <span>Current Address</span>
              </label>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Effective Date</label>
                <input className="form-input" type="date" value={form.effective_date || ''} onChange={(e) => setForm({ ...form, effective_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input className="form-input" type="date" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : (address ? 'Update' : 'Add')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'active': return 'pill-success';
    case 'inactive': return 'pill-gray';
    case 'transferred': return 'pill-info';
    case 'graduated': return 'pill-purple';
    case 'withdrawn': return 'pill-danger';
    default: return 'pill-gray';
  }
}
function getRelationshipPillClass(rel: string): string {
  switch (rel) {
    case 'parent': return 'pill-info';
    case 'guardian': return 'pill-success';
    case 'grandparent': return 'pill-purple';
    case 'sibling': return 'pill-orange';
    case 'aunt_uncle': return 'pill-teal';
    default: return 'pill-gray';
  }
}
function getAddressTypePillClass(type: string): string {
  switch (type) {
    case 'home': return 'pill-success';
    case 'mailing': return 'pill-info';
    case 'temporary': return 'pill-orange';
    default: return 'pill-gray';
  }
}
function formatLabel(str: string): string {
  if (str === 'pre_k') return 'Pre-K';
  if (str === 'k') return 'K';
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
export default StudentDetailPage;