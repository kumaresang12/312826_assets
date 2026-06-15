import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_emergency_contacts, create_emergency_contact, update_emergency_contact, delete_emergency_contact } from '../api-client';
import type { EmergencyContactResponse, EmergencyContactCreateRequest, EmergencyContactUpdateRequest, Relationship } from '../types';
import { RELATIONSHIP_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function EmergencyContactsPage() {
  const [searchParams] = useSearchParams();
  const [contacts, setContacts] = useState<EmergencyContactResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [studentId, setStudentId] = useState(searchParams.get('student_id') || '');
  const [showModal, setShowModal] = useState(false);
  const [editContact, setEditContact] = useState<EmergencyContactResponse | null>(null);
  const [form, setForm] = useState<EmergencyContactCreateRequest>({
    student_id: '',
    first_name: '',
    last_name: '',
    relationship: 'guardian',
    phone_primary: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadContacts = async () => {
    setLoading(true);
    try {
      const res = await list_emergency_contacts({ student_id: studentId || undefined, page, page_size: 20 });
      setContacts(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadContacts(); }, [studentId, page]);

  const handleCreate = async () => {
    try {
      await create_emergency_contact(form);
      setToast('Contact created');
      setShowModal(false);
      loadContacts();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editContact) return;
    try {
      const updateData: EmergencyContactUpdateRequest = { ...form };
      await update_emergency_contact(editContact.id, updateData);
      setToast('Contact updated');
      setShowModal(false);
      loadContacts();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await delete_emergency_contact(id);
      setToast('Contact deleted');
      loadContacts();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (c: EmergencyContactResponse) => {
    setEditContact(c);
    setForm({
      student_id: c.student_id,
      first_name: c.first_name,
      last_name: c.last_name,
      relationship: c.relationship as Relationship,
      phone_primary: c.phone_primary,
      phone_secondary: c.phone_secondary || '',
      email: c.email || '',
      is_primary: c.is_primary,
      can_pickup: c.can_pickup,
      receive_notifications: c.receive_notifications,
      priority: c.priority
    });
    setShowModal(true);
  };

  const columns: Column<EmergencyContactResponse>[] = [
    { key: 'full_name', header: 'Name', render: (_, row) => (
      <div className="flex items-center gap-1">
        {row.is_primary && <span className="star-icon">⭐</span>}
        {row.full_name}
      </div>
    )},
    { key: 'relationship', header: 'Relationship' },
    { key: 'phone_primary', header: 'Phone' },
    { key: 'email', header: 'Email', render: v => String(v || '-') },
    { key: 'can_pickup', header: 'Can Pickup', render: v => v ? '✓' : '' },
    { key: 'priority', header: 'Priority' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Emergency Contacts</h1>
        <button className="btn btn-primary" onClick={() => { setEditContact(null); setForm({ student_id: studentId, first_name: '', last_name: '', relationship: 'guardian', phone_primary: '' }); setShowModal(true); }}>+ Add Contact</button>
      </div>

      <div className="filters-bar">
        <div className="filter-group" style={{ flex: 1 }}>
          <label className="filter-label">Filter by Student ID</label>
          <input className="form-input" value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="Enter student UUID..." />
        </div>
      </div>

      <div className="card">
        <DataTable data={contacts} columns={columns} keyField="id" loading={loading} emptyMessage="No emergency contacts found." />
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editContact ? 'Edit Contact' : 'Add Contact'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editContact && (
                <div className="form-group">
                  <label className="form-label">Student ID *</label>
                  <input className="form-input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} />
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Relationship *</label>
                  <select className="form-select" value={form.relationship} onChange={e => setForm({ ...form, relationship: e.target.value as Relationship })}>
                    {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <input type="number" min={1} max={5} className="form-input" value={form.priority || 1} onChange={e => setForm({ ...form, priority: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input className="form-input" value={form.phone_primary} onChange={e => setForm({ ...form, phone_primary: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Secondary Phone</label>
                  <input className="form-input" value={form.phone_secondary || ''} onChange={e => setForm({ ...form, phone_secondary: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <label className="form-checkbox-group">
                  <input type="checkbox" className="form-checkbox" checked={form.is_primary || false} onChange={e => setForm({ ...form, is_primary: e.target.checked })} />
                  Primary Contact
                </label>
                <label className="form-checkbox-group">
                  <input type="checkbox" className="form-checkbox" checked={form.can_pickup !== false} onChange={e => setForm({ ...form, can_pickup: e.target.checked })} />
                  Can Pickup
                </label>
                <label className="form-checkbox-group">
                  <input type="checkbox" className="form-checkbox" checked={form.receive_notifications !== false} onChange={e => setForm({ ...form, receive_notifications: e.target.checked })} />
                  Receive Notifications
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editContact ? handleUpdate : handleCreate}>{editContact ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}