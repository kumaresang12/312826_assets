import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient, update_triage } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, TriageUpdate, PatientStatus } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({
    search: '',
    triage_level: undefined,
    status: (searchParams.get('status') as PatientStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<PatientResponse | null>(null);
  const [showTriage, setShowTriage] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientCreate>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'other',
    phone: '',
    chief_complaint: '',
    allergies: '',
    triage_level: 3,
  });
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [triageForm, setTriageForm] = useState<TriageUpdate>({ triage_level: 3, triage_notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters.triage_level, filters.status, filters.page, filters.page_size]);
  const handleSearchChange = (val: string) => {
    setFilters(f => ({ ...f, search: val }));
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      loadData({ ...filters, search: val, page: 1 });
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_patient(form);
      showToast('Patient registered', 'success');
      setShowCreate(false);
      setForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'other', phone: '', chief_complaint: '', allergies: '', triage_level: 3 });
      loadData({ ...filters, page: 1 });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_patient(showEdit.id, editForm);
      showToast('Patient updated', 'success');
      setShowEdit(null);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (p: PatientResponse) => {
    if (!window.confirm(`Delete patient ${p.first_name} ${p.last_name}?`)) return;
    try {
      await delete_patient(p.id);
      showToast('Patient deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTriageUpdate = async () => {
    if (!showTriage) return;
    setSubmitting(true);
    try {
      await update_triage(showTriage.id, triageForm);
      showToast('Triage updated', 'success');
      setShowTriage(null);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleStatusChange = async (p: PatientResponse, newStatus: PatientStatus) => {
    try {
      await update_patient(p.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (p: PatientResponse) => {
    setEditForm({
      first_name: p.first_name,
      last_name: p.last_name,
      phone: p.phone,
      chief_complaint: p.chief_complaint,
      allergies: p.allergies,
      status: p.status,
      vital_heart_rate: p.vital_heart_rate,
      vital_blood_pressure: p.vital_blood_pressure,
      vital_temperature: p.vital_temperature,
      vital_oxygen_saturation: p.vital_oxygen_saturation,
    });
    setShowEdit(p);
  };
  const openTriage = (p: PatientResponse) => {
    setTriageForm({ triage_level: p.triage_level, triage_notes: p.triage_notes || '' });
    setShowTriage(p);
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    {
      key: 'triage_level',
      header: 'Triage',
      render: (val, row) => (
        <span className={`pill pill-triage-${val}`} onClick={e => { e.stopPropagation(); openTriage(row); }}>
          ESI {val}
        </span>
      ),
    },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    {
      key: 'status',
      header: 'Status',
      render: (val, row) => (
        <select
          className={`inline-select pill-${val}`}
          value={String(val)}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as PatientStatus)}
        >
          {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      ),
    },
    { key: 'bed_number', header: 'Bed', render: val => val || '—' },
    { key: 'arrival_time', header: 'Arrival', render: val => new Date(String(val)).toLocaleTimeString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-row" onClick={e => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                placeholder="Name or MRN..."
                value={filters.search || ''}
                onChange={e => handleSearchChange(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Triage Level</label>
              <select
                value={filters.triage_level || ''}
                onChange={e => setFilters(f => ({ ...f, triage_level: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
              >
                <option value="">All</option>
                {[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>ESI {l}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                value={filters.status || ''}
                onChange={e => setFilters(f => ({ ...f, status: (e.target.value as PatientStatus) || undefined, page: 1 }))}
              >
                <option value="">All</option>
                {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Register Patient</button>
        </div>
        <DataTable
          data={patients}
          columns={columns}
          loading={loading}
          emptyMessage="No patients in queue"
          onRowClick={p => navigate(`/patients/${p.id}`)}
          rowClassName={p => p.triage_level <= 2 ? 'critical' : ''}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {patients.length} of {total}</span>
            <div className="pagination-controls">
              <button
                className="btn btn-sm btn-secondary"
                disabled={filters.page === 1}
                onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
              >
                Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                disabled={(filters.page || 1) * (filters.page_size || 20) >= total}
                onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Register Patient</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-input" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as typeof form.gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Chief Complaint</label>
                <textarea className="form-input" rows={2} value={form.chief_complaint} onChange={e => setForm(f => ({ ...f, chief_complaint: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-input" rows={2} value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Initial Triage Level</label>
                <select className="form-input" value={form.triage_level} onChange={e => setForm(f => ({ ...f, triage_level: Number(e.target.value) }))}>
                  {[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>ESI {l}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Saving...' : 'Register'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowEdit(null)}>&times;</button>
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
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea className="form-input" rows={2} value={editForm.chief_complaint || ''} onChange={e => setEditForm(f => ({ ...f, chief_complaint: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-input" rows={2} value={editForm.allergies || ''} onChange={e => setEditForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PatientStatus }))}>
                  {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showTriage && (
        <div className="modal-overlay" onClick={() => setShowTriage(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Triage</h2>
              <button className="modal-close" onClick={() => setShowTriage(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Triage Level</label>
                <select className="form-input" value={triageForm.triage_level} onChange={e => setTriageForm(f => ({ ...f, triage_level: Number(e.target.value) }))}>
                  {[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>ESI {l}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={3} value={triageForm.triage_notes || ''} onChange={e => setTriageForm(f => ({ ...f, triage_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriage(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTriageUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}