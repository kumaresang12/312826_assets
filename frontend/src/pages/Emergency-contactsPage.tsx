import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_emergency_contacts, create_emergency_contact, update_emergency_contact, delete_emergency_contact, list_students } from '../api-client';
import type { EmergencyContactResponse, EmergencyContactCreate, EmergencyContactUpdate, StudentResponse } from '../types';
import { RELATIONSHIP_OPTIONS } from '../types';

export default function EmergencyContactsPage() {
  const [contacts, setContacts] = useState<EmergencyContactResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [studentFilter, setStudentFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editContact, setEditContact] = useState<EmergencyContactResponse | null>(null);
  const [form, setForm] = useState<EmergencyContactCreate>({ student_id: '', name: '', relationship: 'parent', phone_primary: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [contactsData, studentsData] = await Promise.all([
        list_emergency_contacts({ student_id: studentFilter || undefined, page, page_size: 20 }),
        list_students({ page_size: 100 })
      ]);
      setContacts(contactsData.items);
      setTotal(contactsData.total);
      setStudents(studentsData.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [studentFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editContact) {
        await update_emergency_contact(editContact.id, form as EmergencyContactUpdate);
        setToast({ message: 'Contact updated', type: 'success' });
      } else {
        await create_emergency_contact(form);
        setToast({ message: 'Contact created', type: 'success' });
      }
      setShowModal(false);
      setEditContact(null);
      setForm({ student_id: '', name: '', relationship: 'parent', phone_primary: '' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleEdit = (contact: EmergencyContactResponse) => {
    setEditContact(contact);
    setForm({
      student_id: contact.student_id,
      name: contact.name,
      relationship: contact.relationship,
      phone_primary: contact.phone_primary,
      phone_secondary: contact.phone_secondary || undefined,
      email: contact.email || undefined,
      is_primary: contact.is_primary,
      can_pickup: contact.can_pickup,
      priority_order: contact.priority_order
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await delete_emergency_contact(id);
      setToast({ message: 'Contact deleted', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const columns: Column<EmergencyContactResponse>[] = [
    { key: 'priority_order', header: '#' },
    { key: 'name', header: 'Name' },
    { key: 'relationship', header: 'Relationship' },
    { key: 'phone_primary', header: 'Phone' },
    { key: 'email', header: 'Email', render: (v) => String(v || '-') },
    { key: 'is_primary', header: 'Primary', render: (v) => v ? '✓' : '' },
    { key: 'can_pickup', header: 'Pickup', render: (v) => v ? '✓' : '' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Emergency Contacts</h1>
        <button className="btn btn-primary" onClick={() => { setEditContact(null); setForm({ student_id: '', name: '', relationship: 'parent', phone_primary: '' }); setShowModal(true); }}>+ Add Contact</button>
      </div>

      <div className="filters-bar">
        <select className="form-select" style={{ width: 250 }} value={studentFilter} onChange={(e) => { setStudentFilter(e.target.value); setPage(1); }}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
      </div>

      <DataTable<EmergencyContactResponse>
        data={contacts}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No emergency contacts found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editContact ? 'Edit Contact' : 'Add Contact'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}>
                  <option value="">Select Student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Relationship *</label>
                  <select className="form-select" value={form.relationship} onChange={e => setForm(f => ({ ...f, relationship: e.target.value as typeof form.relationship }))}>
                    {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority_order || 1} onChange={e => setForm(f => ({ ...f, priority_order: Number(e.target.value) }))}>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Primary Phone *</label>
                  <input className="form-input" value={form.phone_primary} onChange={e => setForm(f => ({ ...f, phone_primary: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Secondary Phone</label>
                  <input className="form-input" value={form.phone_secondary || ''} onChange={e => setForm(f => ({ ...f, phone_secondary: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 20 }}>
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_primary || false} onChange={e => setForm(f => ({ ...f, is_primary: e.target.checked }))} />
                  Primary Contact
                </label>
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.can_pickup !== false} onChange={e => setForm(f => ({ ...f, can_pickup: e.target.checked }))} />
                  Can Pickup
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editContact ? 'Update' : 'Create'}</button>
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