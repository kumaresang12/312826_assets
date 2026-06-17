import { useState, useEffect } from 'react';
import { list_guardians, list_students, create_guardian, update_guardian, delete_guardian } from '../api-client';
import type { Guardian, GuardianCreate, GuardianUpdate, GuardianListParams, Student } from '../types';
import { RELATIONSHIP_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function GuardiansPage() {
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<GuardianListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);
  const [form, setForm] = useState<GuardianCreate>({ student_id: '', first_name: '', last_name: '', relationship: 'guardian', email: '', phone_number: '', is_primary: false, is_emergency_contact: false });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadGuardians = async (params: GuardianListParams) => {
    setLoading(true);
    try {
      const res = await list_guardians(params);
      setGuardians(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const res = await list_students({ page_size: 100 });
      setStudents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    loadGuardians(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_guardian(form);
      showToast('Guardian created successfully', 'success');
      setShowModal(false);
      setForm({ student_id: '', first_name: '', last_name: '', relationship: 'guardian', email: '', phone_number: '', is_primary: false, is_emergency_contact: false });
      loadGuardians(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingGuardian) return;
    setSaving(true);
    try {
      const updateData: GuardianUpdate = {
        first_name: form.first_name,
        last_name: form.last_name,
        relationship: form.relationship,
        email: form.email,
        phone_number: form.phone_number,
        is_primary: form.is_primary,
        is_emergency_contact: form.is_emergency_contact
      };
      await update_guardian(editingGuardian.id, updateData);
      showToast('Guardian updated successfully', 'success');
      setShowModal(false);
      setEditingGuardian(null);
      loadGuardians(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this guardian?')) return;
    try {
      await delete_guardian(id);
      showToast('Guardian deleted successfully', 'success');
      loadGuardians(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEditModal = (guardian: Guardian) => {
    setEditingGuardian(guardian);
    setForm({
      student_id: guardian.student_id,
      first_name: guardian.first_name,
      last_name: guardian.last_name,
      relationship: guardian.relationship,
      email: guardian.email,
      phone_number: guardian.phone_number,
      is_primary: guardian.is_primary,
      is_emergency_contact: guardian.is_emergency_contact
    });
    setShowModal(true);
  };

  const columns: Column<Guardian>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'relationship', header: 'Relationship' },
    { key: 'email', header: 'Email' },
    { key: 'phone_number', header: 'Phone' },
    { key: 'is_primary', header: 'Primary', render: v => v ? '✓' : '' },
    { key: 'is_emergency_contact', header: 'Emergency', render: v => v ? '✓' : '' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Guardians</h1>
        <button className="btn btn-primary" onClick={() => { setEditingGuardian(null); setForm({ student_id: '', first_name: '', last_name: '', relationship: 'guardian', email: '', phone_number: '', is_primary: false, is_emergency_contact: false }); setShowModal(true); }}>
          + Add Guardian
        </button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading guardians...</div>
        ) : (
          <>
            <DataTable data={guardians} columns={columns} keyExtractor={g => g.id} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingGuardian ? 'Edit Guardian' : 'Add Guardian'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editingGuardian && (
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}>
                    <option value="">Select student...</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Relationship <span className="required">*</span></label>
                <select className="form-select" value={form.relationship} onChange={e => setForm(f => ({ ...f, relationship: e.target.value as typeof form.relationship }))}>
                  {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number <span className="required">*</span></label>
                <input className="form-input" value={form.phone_number} onChange={e => setForm(f => ({ ...f, phone_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={form.is_primary} onChange={e => setForm(f => ({ ...f, is_primary: e.target.checked }))} /> Primary Contact</label>
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={form.is_emergency_contact} onChange={e => setForm(f => ({ ...f, is_emergency_contact: e.target.checked }))} /> Emergency Contact</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingGuardian ? handleUpdate : handleCreate} disabled={saving}>{saving ? 'Saving...' : (editingGuardian ? 'Update' : 'Create')}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}