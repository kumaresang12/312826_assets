import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, list_emergency_contacts, create_emergency_contact, update_emergency_contact, delete_emergency_contact } from '../api-client';
import type { StudentResponse, EmergencyContactResponse, EmergencyContactCreate } from '../types';
import { RELATIONSHIP_OPTIONS } from '../types';

export default function EmergencyContactsPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [contacts, setContacts] = useState<EmergencyContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editContact, setEditContact] = useState<EmergencyContactResponse | null>(null);
  const [form, setForm] = useState<EmergencyContactCreate>({ name: '', relationship: 'parent', phone_primary: '', is_primary: false, can_pickup: true, priority: 1 });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!studentId) return;
      try {
        const [s, c] = await Promise.all([get_student(studentId), list_emergency_contacts(studentId)]);
        setStudent(s);
        setContacts(c);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [studentId]);

  const handleCreate = async () => {
    if (!studentId) return;
    try {
      await create_emergency_contact(studentId, form);
      const c = await list_emergency_contacts(studentId);
      setContacts(c);
      setModalOpen(false);
      setToast('Contact added successfully');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!studentId || !editContact) return;
    try {
      await update_emergency_contact(studentId, editContact.id, form);
      const c = await list_emergency_contacts(studentId);
      setContacts(c);
      setModalOpen(false);
      setEditContact(null);
      setToast('Contact updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (contactId: string) => {
    if (!studentId || !window.confirm('Delete this contact?')) return;
    try {
      await delete_emergency_contact(studentId, contactId);
      setContacts(contacts.filter(c => c.id !== contactId));
      setToast('Contact deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Emergency Contacts</h1>
        <p className="page-subtitle">{student?.full_name}</p>
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/students/${studentId}/attendance`)}>← Back</button>
        <button className="btn btn-primary" onClick={() => { setEditContact(null); setForm({ name: '', relationship: 'parent', phone_primary: '', is_primary: false, can_pickup: true, priority: 1 }); setModalOpen(true); }}>+ Add Contact</button>
      </div>
      {contacts.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-title">No emergency contacts</div>
            <div className="empty-text">Add emergency contacts for this student.</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {contacts.map((c) => (
            <div className="card" key={c.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 16 }}>{c.name}</span>
                    {c.is_primary && <span className="pill pill-active">Primary</span>}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 4 }}>Relationship: {c.relationship}</div>
                  <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 4 }}>Phone: {c.phone_primary}{c.phone_secondary && ` / ${c.phone_secondary}`}</div>
                  {c.email && <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 4 }}>Email: {c.email}</div>}
                  <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Can pickup: {c.can_pickup ? 'Yes' : 'No'} | Priority: {c.priority}</div>
                </div>
                <div className="table-actions">
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditContact(c); setForm({ name: c.name, relationship: c.relationship, phone_primary: c.phone_primary, phone_secondary: c.phone_secondary || '', email: c.email || '', is_primary: c.is_primary, can_pickup: c.can_pickup, priority: c.priority }); setModalOpen(true); }}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={16} height={16}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(c.id)}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={16} height={16}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editContact ? 'Edit Contact' : 'Add Contact'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Relationship</label>
                  <select className="select" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value as EmergencyContactCreate['relationship'] })}>
                    {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <input className="input" type="number" min={1} max={5} value={form.priority || 1} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Primary Phone</label>
                  <input className="input" value={form.phone_primary} onChange={(e) => setForm({ ...form, phone_primary: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Secondary Phone</label>
                  <input className="input" value={form.phone_secondary || ''} onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="checkbox-group">
                  <input type="checkbox" className="checkbox" checked={form.is_primary || false} onChange={(e) => setForm({ ...form, is_primary: e.target.checked })} />
                  <span>Primary Contact</span>
                </div>
                <div className="checkbox-group">
                  <input type="checkbox" className="checkbox" checked={form.can_pickup !== false} onChange={(e) => setForm({ ...form, can_pickup: e.target.checked })} />
                  <span>Can Pickup</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editContact ? handleUpdate : handleCreate}>{editContact ? 'Update' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}