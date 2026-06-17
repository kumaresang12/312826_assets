import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient, list_beds } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Patient, PatientCreate, PatientUpdate, PatientListParams, PatientStatus, Gender, Bed } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({ status: '', search: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', diagnosis: '', allergies: '', acuity_level: 1, attending_physician: '', bed_id: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [vacantBeds, setVacantBeds] = useState<Bed[]>([]);

  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadVacantBeds = async () => {
    try {
      const res = await list_beds({ status: 'vacant', page_size: 100 });
      setVacantBeds(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    if (key === 'search') {
      if (debounceTimer) clearTimeout(debounceTimer);
      const timer = setTimeout(() => {
        setFilters(f => ({ ...f, [key]: value, page: 1 }));
      }, 300);
      setDebounceTimer(timer);
    } else {
      setFilters(f => ({ ...f, [key]: value, page: 1 }));
    }
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', diagnosis: '', allergies: '', acuity_level: 1, attending_physician: '', bed_id: null });
    loadVacantBeds();
    setModalOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditItem(patient);
    setForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, diagnosis: patient.diagnosis, allergies: patient.allergies || '', acuity_level: patient.acuity_level, attending_physician: patient.attending_physician, bed_id: patient.bed_id });
    loadVacantBeds();
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: PatientUpdate = { diagnosis: form.diagnosis, allergies: form.allergies || null, acuity_level: form.acuity_level, attending_physician: form.attending_physician, bed_id: form.bed_id || null };
        await update_patient(editItem.id, updateData);
        setToast('Patient updated successfully');
      } else {
        await create_patient({ ...form, allergies: form.allergies || null, bed_id: form.bed_id || null });
        setToast('Patient admitted successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      setToast('Patient deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: PatientStatus) => {
    const classes: Record<PatientStatus, string> = {
      admitted: 'pill pill-success',
      discharged: 'pill pill-gray',
      pending_discharge: 'pill pill-warning'
    };
    return <span className={classes[status]}>{status.replace('_', ' ')}</span>;
  };

  const getAcuityStyle = (level: number) => {
    if (level >= 4) return 'danger';
    if (level >= 2) return 'warning';
    return 'success';
  };

  const columns: Column<Patient>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as PatientStatus) },
    { key: 'acuity_level', header: 'Acuity', render: (v) => <span className={`stat-value ${getAcuityStyle(v as number)}`} style={{ fontSize: '1rem' }}>{String(v)}</span> },
    { key: 'bed_number', header: 'Bed', render: (v) => v || '-' },
    { key: 'attending_physician', header: 'Physician' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => navigate(`/patients/${row.id}`)} title="View">👁️</button>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Admit Patient</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Search</label>
          <input className="filter-input" placeholder="Name or MRN" defaultValue={filters.search} onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={patients} columns={columns} keyExtractor={p => p.id} />
            <div className="pagination">
              <span className="pagination-info">Showing {patients.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={patients.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Patient' : 'Admit Patient'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Gender</label>
                <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as Gender })} disabled={!!editItem}>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Diagnosis</label>
                <textarea className="form-textarea" value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <input className="form-input" value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Acuity Level (1-5)</label>
                <select className="form-select" value={form.acuity_level} onChange={e => setForm({ ...form, acuity_level: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Attending Physician</label>
                <input className="form-input" value={form.attending_physician} onChange={e => setForm({ ...form, attending_physician: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assign Bed</label>
                <select className="form-select" value={form.bed_id || ''} onChange={e => setForm({ ...form, bed_id: e.target.value || null })}>
                  <option value="">No bed assigned</option>
                  {vacantBeds.map(b => <option key={b.id} value={b.id}>{b.bed_number} - {b.ward}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}