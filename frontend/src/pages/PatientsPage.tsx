import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_patients, create_patient, update_patient, delete_patient, get_patient } from '../api-client';
import type { PatientResponse, PatientCreateRequest, PatientUpdateRequest, PatientListParams, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';
export default function PatientsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<PatientListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [detailPatient, setDetailPatient] = useState<PatientResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [createForm, setCreateForm] = useState<PatientCreateRequest>({
    first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '', address_street: '', address_city: '', address_state: '', address_zip: ''
  });
  const [editForm, setEditForm] = useState<PatientUpdateRequest>({ phone: '', email: '', address_street: '', address_city: '', address_state: '', address_zip: '' });
  const [saving, setSaving] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadPatients = useCallback(async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  const loadDetail = useCallback(async (patientId: string) => {
    try {
      const p = await get_patient(patientId);
      setDetailPatient(p);
    } catch (e) {
      showToast((e as Error).message, 'error');
      navigate('/patients');
    }
  }, [navigate]);
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailPatient(null);
      loadPatients(filters);
    }
  }, [id, filters, loadPatients, loadDetail]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleGenderFilter = (value: string) => {
    setFilters(f => ({ ...f, gender: value as Gender || undefined, page: 1 }));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_patient(createForm);
      showToast('Patient created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', phone: '', email: '', address_street: '', address_city: '', address_state: '', address_zip: '' });
      loadPatients(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedPatient) return;
    setSaving(true);
    try {
      await update_patient(selectedPatient.id, editForm);
      showToast('Patient updated successfully', 'success');
      setShowEditModal(false);
      setSelectedPatient(null);
      if (id) loadDetail(id);
      else loadPatients(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm('Delete this patient?')) return;
    try {
      await delete_patient(patient.id);
      showToast('Patient deleted', 'success');
      loadPatients(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (patient: PatientResponse) => {
    setSelectedPatient(patient);
    setEditForm({ phone: patient.phone, email: patient.email, address_street: patient.address_street, address_city: patient.address_city, address_state: patient.address_state, address_zip: patient.address_zip });
    setShowEditModal(true);
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'patient_number', header: 'Patient #', render: v => <span className="detail-value mono">{String(v)}</span> },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'date_of_birth', header: 'DOB' },
    { key: 'gender', header: 'Gender', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email', render: v => v || '-' }
  ];
  if (detailPatient) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Patient Details</h1>
        </div>
        <div className="card">
          <div className="detail-header">
            <div>
              <span className="detail-value mono" style={{ fontSize: '1.25rem' }}>{detailPatient.patient_number}</span>
              <h2 style={{ marginTop: '0.25rem' }}>{detailPatient.first_name} {detailPatient.last_name}</h2>
            </div>
            <div className="detail-actions">
              <button className="btn btn-secondary" onClick={() => navigate('/patients')}>← Back</button>
              <button className="btn btn-primary" onClick={() => openEdit(detailPatient)}>Edit</button>
            </div>
          </div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{detailPatient.date_of_birth}</div></div>
            <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value"><span className={`pill pill-${detailPatient.gender}`}>{detailPatient.gender}</span></div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{detailPatient.phone}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{detailPatient.email || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Street</div><div className="detail-value">{detailPatient.address_street || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{detailPatient.address_city || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{detailPatient.address_state || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">ZIP</div><div className="detail-value">{detailPatient.address_zip || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailPatient.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(detailPatient.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
        {showEditModal && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header"><h3 className="modal-title">Edit Patient</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Street</label><input className="form-input" value={editForm.address_street || ''} onChange={e => setEditForm({ ...editForm, address_street: e.target.value || null })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">City</label><input className="form-input" value={editForm.address_city || ''} onChange={e => setEditForm({ ...editForm, address_city: e.target.value || null })} /></div>
                  <div className="form-group"><label className="form-label">State</label><input className="form-input" value={editForm.address_state || ''} onChange={e => setEditForm({ ...editForm, address_state: e.target.value || null })} /></div>
                </div>
                <div className="form-group"><label className="form-label">ZIP</label><input className="form-input" value={editForm.address_zip || ''} onChange={e => setEditForm({ ...editForm, address_zip: e.target.value || null })} /></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
            </div>
          </div>
        )}
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Patient</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input className="input" placeholder="Name, phone, email..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Gender</label>
            <select className="select" value={filters.gender || ''} onChange={e => handleGenderFilter(e.target.value)}>
              <option value="">All</option>
              {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <DataTable<PatientResponse>
          data={patients}
          columns={columns}
          loading={loading}
          emptyMessage="No patients found"
          onRowClick={p => navigate(`/patients/${p.id}`)}
          actions={p => (
            <>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(p)}>✏️</button>
              <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(p)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {page} of {totalPages} ({total} total)</div>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Patient</h3><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date of Birth</label><input className="form-input" type="date" value={createForm.date_of_birth} onChange={e => setCreateForm({ ...createForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Gender</label><select className="form-select" value={createForm.gender} onChange={e => setCreateForm({ ...createForm, gender: e.target.value as Gender })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={createForm.email || ''} onChange={e => setCreateForm({ ...createForm, email: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Street</label><input className="form-input" value={createForm.address_street || ''} onChange={e => setCreateForm({ ...createForm, address_street: e.target.value || null })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">City</label><input className="form-input" value={createForm.address_city || ''} onChange={e => setCreateForm({ ...createForm, address_city: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="form-input" value={createForm.address_state || ''} onChange={e => setCreateForm({ ...createForm, address_state: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label className="form-label">ZIP</label><input className="form-input" value={createForm.address_zip || ''} onChange={e => setCreateForm({ ...createForm, address_zip: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Patient</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Street</label><input className="form-input" value={editForm.address_street || ''} onChange={e => setEditForm({ ...editForm, address_street: e.target.value || null })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">City</label><input className="form-input" value={editForm.address_city || ''} onChange={e => setEditForm({ ...editForm, address_city: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="form-input" value={editForm.address_state || ''} onChange={e => setEditForm({ ...editForm, address_state: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label className="form-label">ZIP</label><input className="form-input" value={editForm.address_zip || ''} onChange={e => setEditForm({ ...editForm, address_zip: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}