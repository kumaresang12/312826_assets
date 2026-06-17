import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PatientResponse, PatientListParams, PatientCreateRequest, PatientUpdateRequest } from '../types';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({ search: '', page: 1, page_size: 25 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [createForm, setCreateForm] = useState<PatientCreateRequest>({ first_name: '', last_name: '', date_of_birth: '', mrn: '' });
  const [editForm, setEditForm] = useState<PatientUpdateRequest>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false);

  const loadPatients = async (params: PatientListParams) => {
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
  };

  useEffect(() => {
    loadPatients(filters);
  }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };

  const handleCreate = async () => {
    if (!createForm.first_name || !createForm.last_name || !createForm.date_of_birth || !createForm.mrn) {
      showToast('Please fill required fields', 'error');
      return;
    }
    setSaving(true);
    try {
      await create_patient(createForm);
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', date_of_birth: '', mrn: '' });
      loadPatients(filters);
      showToast('Patient created', 'success');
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
      const updated = await update_patient(selectedPatient.id, editForm);
      setPatients(ps => ps.map(p => p.id === selectedPatient.id ? updated : p));
      setShowEditModal(false);
      showToast('Patient updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (patient: PatientResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPatient(patient);
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      phone: patient.phone,
      email: patient.email,
      allergies: patient.allergies,
      active_conditions: patient.active_conditions
    });
    setShowEditModal(true);
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'full_name', header: 'Name' },
    { key: 'date_of_birth', header: 'DOB', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'phone', header: 'Phone', render: (v) => String(v || '-') },
    { key: 'active_medication_count', header: 'Active Meds', render: (v) => <span className="pill pill-new">{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={(e) => openEdit(row, e)}>Edit</button>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Patient</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input type="text" placeholder="Search by name or MRN..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} style={{ minWidth: '250px' }} />
        </div>
      </div>
      <div className="card">
        <DataTable<PatientResponse>
          data={patients}
          columns={columns}
          loading={loading}
          emptyMessage="No patients found"
          onRowClick={(row) => navigate(`/patients/${row.id}`)}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Patient</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={createForm.first_name} onChange={(e) => setCreateForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={createForm.last_name} onChange={(e) => setCreateForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input type="date" className="form-input" value={createForm.date_of_birth} onChange={(e) => setCreateForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">MRN</label>
                <input className="form-input" value={createForm.mrn} onChange={(e) => setCreateForm(f => ({ ...f, mrn: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={createForm.phone || ''} onChange={(e) => setCreateForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={createForm.email || ''} onChange={(e) => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-input" value={createForm.allergies || ''} onChange={(e) => setCreateForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Active Conditions</label>
                <textarea className="form-input" value={createForm.active_conditions || ''} onChange={(e) => setCreateForm(f => ({ ...f, active_conditions: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Patient'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Patient</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-input" value={editForm.allergies || ''} onChange={(e) => setEditForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Active Conditions</label>
                <textarea className="form-input" value={editForm.active_conditions || ''} onChange={(e) => setEditForm(f => ({ ...f, active_conditions: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}