import { useState, useEffect } from 'react';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients({ ...params, page, page_size: 20 });
      setPatients(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setEditItem(null); setForm({ first_name: '', last_name: '', date_of_birth: '', email: '' }); setModalOpen(true); };
  const openEdit = (item: PatientResponse) => { setEditItem(item); setForm({ first_name: item.first_name, last_name: item.last_name, date_of_birth: item.date_of_birth, email: item.email, phone: item.phone || '', address: item.address || '', emergency_contact_name: item.emergency_contact_name || '', emergency_contact_phone: item.emergency_contact_phone || '', insurance_provider: item.insurance_provider || '', insurance_policy_number: item.insurance_policy_number || '', notes: item.notes || '' }); setModalOpen(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const upd: PatientUpdate = { ...form };
        const res = await update_patient(editItem.id, upd);
        setPatients(prev => prev.map(p => p.id === res.id ? res : p));
        showToast('Patient updated', 'success');
      } else {
        const res = await create_patient(form);
        setPatients(prev => [...prev, res]);
        showToast('Patient created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this patient?')) return;
    try { await delete_patient(id); setPatients(prev => prev.filter(p => p.id !== id)); showToast('Patient deleted', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: v => v || '-' },
    { key: 'insurance_provider', header: 'Insurance', render: v => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Patient</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="input" placeholder="Name, email, or phone..." value={filters.search || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, search: e.target.value })); }} />
        </div>
      </div>
      <DataTable data={patients} columns={columns} loading={loading} emptyMessage="No patients found" actions={row => (
        <>
          <button className="action-btn edit" title="Edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn delete" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Patient' : 'New Patient'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">First Name</label><input type="text" className="input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="required">Last Name</label><input type="text" className="input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Date of Birth</label><input type="date" className="input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="required">Email</label><input type="email" className="input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Phone</label><input type="text" className="input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label>Insurance Provider</label><input type="text" className="input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label>Insurance Policy Number</label><input type="text" className="input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value }))} /></div>
              <div className="form-group"><label>Address</label><textarea value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>Emergency Contact Name</label><input type="text" className="input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} /></div>
                <div className="form-group"><label>Emergency Contact Phone</label><input type="text" className="input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.first_name || !form.last_name || !form.date_of_birth || !form.email} onClick={handleSubmit}>{saving ? 'Saving...' : (editItem ? 'Update' : 'Create')}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}