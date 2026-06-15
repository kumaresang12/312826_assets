import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, get_student_attendance_summary, list_emergency_contacts, delete_student, update_student, create_emergency_contact, update_emergency_contact, delete_emergency_contact } from '../api-client';
import type { StudentResponse, StudentUpdate, AttendanceSummary, EmergencyContactResponse, EmergencyContactCreate, EmergencyContactUpdate } from '../types';
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS, RELATIONSHIP_OPTIONS } from '../types';

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [contacts, setContacts] = useState<EmergencyContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState({ basicInfo: true, contactInfo: false, medicalInfo: false, emergencyContacts: true, attendanceHistory: false });
  const [showEditModal, setShowEditModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [editContact, setEditContact] = useState<EmergencyContactResponse | null>(null);
  const [contactForm, setContactForm] = useState<EmergencyContactCreate>({ student_id: '', name: '', relationship: 'parent', phone_primary: '' });
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [studentData, summaryData, contactsData] = await Promise.all([
        get_student(id),
        get_student_attendance_summary(id),
        list_emergency_contacts({ student_id: id })
      ]);
      setStudent(studentData);
      setSummary(summaryData);
      setContacts(contactsData.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);

  const handleDateRangeChange = async () => {
    if (!id || !dateRange.start || !dateRange.end) return;
    try {
      const data = await get_student_attendance_summary(id, { start_date: dateRange.start, end_date: dateRange.end });
      setSummary(data);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  useEffect(() => { if (dateRange.start && dateRange.end) handleDateRangeChange(); }, [dateRange]);

  const handleEdit = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name,
      middle_name: student.middle_name || undefined,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      gender: student.gender,
      grade_level: student.grade_level,
      section: student.section,
      email: student.email || undefined,
      phone: student.phone || undefined,
      status: student.status
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!id) return;
    try {
      await update_student(id, editForm);
      setToast({ message: 'Student updated successfully', type: 'success' });
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast({ message: 'Student deleted', type: 'success' });
      navigate('/students');
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleAddContact = () => {
    setEditContact(null);
    setContactForm({ student_id: id || '', name: '', relationship: 'parent', phone_primary: '', priority_order: 1 });
    setShowContactModal(true);
  };

  const handleEditContact = (contact: EmergencyContactResponse) => {
    setEditContact(contact);
    setContactForm({ student_id: id || '', name: contact.name, relationship: contact.relationship, phone_primary: contact.phone_primary, phone_secondary: contact.phone_secondary || undefined, email: contact.email || undefined, is_primary: contact.is_primary, can_pickup: contact.can_pickup, priority_order: contact.priority_order });
    setShowContactModal(true);
  };

  const handleSaveContact = async () => {
    try {
      if (editContact) {
        await update_emergency_contact(editContact.id, contactForm as EmergencyContactUpdate);
        setToast({ message: 'Contact updated', type: 'success' });
      } else {
        await create_emergency_contact(contactForm);
        setToast({ message: 'Contact added', type: 'success' });
      }
      setShowContactModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await delete_emergency_contact(contactId);
      setToast({ message: 'Contact deleted', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  if (loading) return <div className="loading-spinner" />;
  if (!student) return <div className="empty-state"><div className="empty-state-title">Student not found</div></div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>←</button>
          <div>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {student.full_name}
              {student.is_chronic_absentee && <span className="chronic-indicator">⚠️</span>}
            </h1>
            <div style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
              {student.student_id_number} • {student.grade_level} • {student.section}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/audit-logs?entity_type=student&entity_id=${id}`)}>📋 Audit Logs</button>
          <button className="btn btn-secondary" onClick={handleEdit}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => setSections(s => ({ ...s, basicInfo: !s.basicInfo }))}>
          <h3>Basic Information</h3>
          <span className={`collapsible-icon ${sections.basicInfo ? 'open' : ''}`}>▼</span>
        </div>
        {sections.basicInfo && (
          <div className="collapsible-content">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Full Name</div><div className="detail-value">{student.full_name}</div></div>
              <div className="detail-item"><div className="detail-label">Student ID</div><div className="detail-value">{student.student_id_number}</div></div>
              <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth} (Age: {student.age})</div></div>
              <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{student.gender}</div></div>
              <div className="detail-item"><div className="detail-label">Grade Level</div><div className="detail-value">{student.grade_level}</div></div>
              <div className="detail-item"><div className="detail-label">Section</div><div className="detail-value">{student.section}</div></div>
              <div className="detail-item"><div className="detail-label">Class</div><div className="detail-value">{student.class_name || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${student.status === 'active' ? 'green' : 'gray'}`}>{student.status}</span></div></div>
            </div>
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => setSections(s => ({ ...s, contactInfo: !s.contactInfo }))}>
          <h3>Contact Information</h3>
          <span className={`collapsible-icon ${sections.contactInfo ? 'open' : ''}`}>▼</span>
        </div>
        {sections.contactInfo && (
          <div className="collapsible-content">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{[student.address_line1, student.city, student.state, student.postal_code].filter(Boolean).join(', ') || '-'}</div></div>
            </div>
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => setSections(s => ({ ...s, medicalInfo: !s.medicalInfo }))}>
          <h3>Medical Information</h3>
          <span className={`collapsible-icon ${sections.medicalInfo ? 'open' : ''}`}>▼</span>
        </div>
        {sections.medicalInfo && (
          <div className="collapsible-content">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Blood Type</div><div className="detail-value">{student.blood_type || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Medical Conditions</div><div className="detail-value">{student.medical_conditions || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{student.allergies || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Medications</div><div className="detail-value">{student.medications || '-'}</div></div>
            </div>
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => setSections(s => ({ ...s, emergencyContacts: !s.emergencyContacts }))}>
          <h3>Emergency Contacts ({contacts.length})</h3>
          <span className={`collapsible-icon ${sections.emergencyContacts ? 'open' : ''}`}>▼</span>
        </div>
        {sections.emergencyContacts && (
          <div className="collapsible-content">
            <button className="btn btn-primary btn-sm" onClick={handleAddContact} style={{ marginBottom: 16 }}>+ Add Contact</button>
            {contacts.length > 0 ? (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Relationship</th>
                      <th>Phone</th>
                      <th>Primary</th>
                      <th>Can Pickup</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contacts.map(c => (
                      <tr key={c.id}>
                        <td>{c.priority_order}</td>
                        <td>{c.name}</td>
                        <td>{c.relationship}</td>
                        <td>{c.phone_primary}</td>
                        <td>{c.is_primary ? '✓' : ''}</td>
                        <td>{c.can_pickup ? '✓' : ''}</td>
                        <td>
                          <div className="actions-cell">
                            <button className="action-btn" onClick={() => handleEditContact(c)}>✏️</button>
                            <button className="action-btn danger" onClick={() => handleDeleteContact(c.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ color: 'var(--color-text-muted)' }}>No emergency contacts added</div>
            )}
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => setSections(s => ({ ...s, attendanceHistory: !s.attendanceHistory }))}>
          <h3>Attendance Summary</h3>
          <span className={`collapsible-icon ${sections.attendanceHistory ? 'open' : ''}`}>▼</span>
        </div>
        {sections.attendanceHistory && (
          <div className="collapsible-content">
            <div className="filters-bar" style={{ marginBottom: 16 }}>
              <input type="date" className="form-input" style={{ width: 160 }} value={dateRange.start} onChange={(e) => setDateRange(d => ({ ...d, start: e.target.value }))} />
              <span style={{ color: 'var(--color-text-muted)' }}>to</span>
              <input type="date" className="form-input" style={{ width: 160 }} value={dateRange.end} onChange={(e) => setDateRange(d => ({ ...d, end: e.target.value }))} />
            </div>
            {summary && (
              <div className="stats-grid">
                <div style={{ padding: 16, background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700 }}>{summary.attendance_percentage.toFixed(1)}%</div>
                  <div style={{ color: 'var(--color-text-muted)' }}>Attendance Rate</div>
                </div>
                <div style={{ padding: 16, background: 'var(--color-success-bg)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--color-success)' }}>{summary.present_days}</div>
                  <div style={{ color: 'var(--color-text-muted)' }}>Present Days</div>
                </div>
                <div style={{ padding: 16, background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--color-danger)' }}>{summary.absent_days}</div>
                  <div style={{ color: 'var(--color-text-muted)' }}>Absent Days</div>
                </div>
                <div style={{ padding: 16, background: 'var(--color-warning-bg)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--color-warning)' }}>{summary.late_days}</div>
                  <div style={{ color: 'var(--color-text-muted)' }}>Late Days</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={editForm.gender || ''} onChange={e => setEditForm(f => ({ ...f, gender: e.target.value as typeof editForm.gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {showContactModal && (
        <div className="modal-overlay" onClick={() => setShowContactModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editContact ? 'Edit Contact' : 'Add Contact'}</h2>
              <button className="modal-close" onClick={() => setShowContactModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={contactForm.name} onChange={e => setContactForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Relationship *</label>
                  <select className="form-select" value={contactForm.relationship} onChange={e => setContactForm(f => ({ ...f, relationship: e.target.value as typeof contactForm.relationship }))}>
                    {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={contactForm.priority_order || 1} onChange={e => setContactForm(f => ({ ...f, priority_order: Number(e.target.value) }))}>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Primary Phone *</label>
                  <input className="form-input" value={contactForm.phone_primary} onChange={e => setContactForm(f => ({ ...f, phone_primary: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Secondary Phone</label>
                  <input className="form-input" value={contactForm.phone_secondary || ''} onChange={e => setContactForm(f => ({ ...f, phone_secondary: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={contactForm.email || ''} onChange={e => setContactForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-row">
                <label className="form-checkbox">
                  <input type="checkbox" checked={contactForm.is_primary || false} onChange={e => setContactForm(f => ({ ...f, is_primary: e.target.checked }))} />
                  Primary Contact
                </label>
                <label className="form-checkbox">
                  <input type="checkbox" checked={contactForm.can_pickup !== false} onChange={e => setContactForm(f => ({ ...f, can_pickup: e.target.checked }))} />
                  Can Pickup
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowContactModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveContact}>{editContact ? 'Update' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>
      )}
    </div>
  );
}