import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreateRequest, PatientUpdateRequest, PatientListParams } from '../types';
import { PATIENT_GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function formatPhone(p: string) { const m = p.replace(/\D/g, '').match(/^(\d{3})(\d{3})(\d{4})$/); return m ? `(${m[1]}) ${m[2]}-${m[3]}` : p; }
function statusPill(s: string) {
  const cls = s === 'active' ? 'pill-green' : s === 'inactive' ? 'pill-gray' : 'pill-red';
  return <span className={`pill ${cls}`}>{s}</span>;
}
export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [createForm, setCreateForm] = useState<PatientCreateRequest>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
  const [editForm, setEditForm] = useState<PatientUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const res = await list_patients({ ...f, page: p, page_size: 20 });
      setPatients(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) { showToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      const newFilters = { ...filters, search: value || undefined };
      setFilters(newFilters);
      loadData(1, newFilters);
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    loadData(1, newFilters);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_patient(createForm);
      setCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '' });
      loadData(1);
      showToast('Patient created');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEdit = (p: PatientResponse) => {
    setSelectedPatient(p);
    setEditForm({ ...p });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!selectedPatient) return;
    setSaving(true);
    try {
      await update_patient(selectedPatient.id, editForm);
      setEditModal(false);
      loadData();
      showToast('Patient updated');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (p: PatientResponse) => {
    if (!window.confirm(`Deactivate patient ${p.first_name} ${p.last_name}?`)) return;
    try {
      await delete_patient(p.id);
      loadData();
      showToast('Patient deactivated');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB', render: v => formatDate(String(v)) },
    { key: 'gender', header: 'Gender' },
    { key: 'phone', header: 'Phone', render: v => formatPhone(String(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={e => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Patient</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input className="input" placeholder="Name, MRN, Phone" onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Gender</span>
          <select className="select" onChange={e => handleFilterChange('gender', e.target.value)}>
            <option value="">All</option>
            {PATIENT_GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={patients} columns={columns} loading={loading} onRowClick={row => navigate(`/patients/${row.id}`)} />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {patients.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1)}>Prev</button>
              <span style={{ padding: '0 0.5rem' }}>{page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Patient</h2><button className="icon-btn" onClick={() => setCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">First Name <span className="required">*</span></label><input className="input" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name <span className="required">*</span></label><input className="input" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Date of Birth <span className="required">*</span></label><input type="date" className="input" value={createForm.date_of_birth} onChange={e => setCreateForm({ ...createForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gender <span className="required">*</span></label><select className="select" value={createForm.gender} onChange={e => setCreateForm({ ...createForm, gender: e.target.value as typeof createForm.gender })}>{PATIENT_GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Phone <span className="required">*</span></label><input className="input" value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Street</label><input className="input" value={createForm.address_street || ''} onChange={e => setCreateForm({ ...createForm, address_street: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">City</label><input className="input" value={createForm.address_city || ''} onChange={e => setCreateForm({ ...createForm, address_city: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="input" value={createForm.address_state || ''} onChange={e => setCreateForm({ ...createForm, address_state: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">ZIP</label><input className="input" value={createForm.address_zip || ''} onChange={e => setCreateForm({ ...createForm, address_zip: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact</label><input className="input" value={createForm.emergency_contact_name || ''} onChange={e => setCreateForm({ ...createForm, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Phone</label><input className="input" value={createForm.emergency_contact_phone || ''} onChange={e => setCreateForm({ ...createForm, emergency_contact_phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Insurance Provider</label><input className="input" value={createForm.insurance_provider || ''} onChange={e => setCreateForm({ ...createForm, insurance_provider: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Policy Number</label><input className="input" value={createForm.insurance_policy_number || ''} onChange={e => setCreateForm({ ...createForm, insurance_policy_number: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Patient</h2><button className="icon-btn" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">First Name</label><input className="input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="input" value={editForm.date_of_birth || ''} onChange={e => setEditForm({ ...editForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="select" value={editForm.gender || ''} onChange={e => setEditForm({ ...editForm, gender: e.target.value as typeof editForm.gender })}>{PATIENT_GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Street</label><input className="input" value={editForm.address_street || ''} onChange={e => setEditForm({ ...editForm, address_street: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">City</label><input className="input" value={editForm.address_city || ''} onChange={e => setEditForm({ ...editForm, address_city: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="input" value={editForm.address_state || ''} onChange={e => setEditForm({ ...editForm, address_state: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">ZIP</label><input className="input" value={editForm.address_zip || ''} onChange={e => setEditForm({ ...editForm, address_zip: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact</label><input className="input" value={editForm.emergency_contact_name || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Phone</label><input className="input" value={editForm.emergency_contact_phone || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Insurance Provider</label><input className="input" value={editForm.insurance_provider || ''} onChange={e => setEditForm({ ...editForm, insurance_provider: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Policy Number</label><input className="input" value={editForm.insurance_policy_number || ''} onChange={e => setEditForm({ ...editForm, insurance_policy_number: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}