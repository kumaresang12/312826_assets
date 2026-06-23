import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_encounters, list_patients, create_encounter, update_encounter, delete_encounter } from '../api-client';
import type { EncounterResponse, EncounterCreate, EncounterUpdate, EncounterListParams, PatientResponse } from '../types';
import { ENCOUNTER_STATUS_OPTIONS, ENCOUNTER_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EncountersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [encounters, setEncounters] = useState<EncounterResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as EncounterListParams['status'] | null;
  const [filters, setFilters] = useState<EncounterListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editEncounter, setEditEncounter] = useState<EncounterResponse | null>(null);
  const [form, setForm] = useState<EncounterCreate>({ patient_id: '', encounter_type: 'OUTPATIENT', encounter_date: '', chief_complaint: '' });
  const loadData = async (params: EncounterListParams) => {
    setLoading(true);
    try {
      const [eRes, pRes] = await Promise.all([list_encounters(params), list_patients({ page_size: 100 })]);
      setEncounters(eRes.items);
      setTotal(eRes.total);
      setPage(eRes.page);
      setTotalPages(eRes.total_pages);
      setPatients(pRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handlePatientFilter = (value: string) => {
    setFilters((f) => ({ ...f, patient_id: value || undefined, page: 1 }));
  };
  const handleStatusFilter = (value: string) => {
    setFilters((f) => ({ ...f, status: value === 'ALL' ? undefined : value as EncounterListParams['status'], page: 1 }));
  };
  const handleTypeFilter = (value: string) => {
    setFilters((f) => ({ ...f, encounter_type: value === 'ALL' ? undefined : value as EncounterListParams['encounter_type'], page: 1 }));
  };
  const openCreate = () => {
    setEditEncounter(null);
    setForm({ patient_id: '', encounter_type: 'OUTPATIENT', encounter_date: new Date().toISOString().slice(0, 16), chief_complaint: '' });
    setShowModal(true);
  };
  const openEdit = (e: EncounterResponse, ev: React.MouseEvent) => {
    ev.stopPropagation();
    setEditEncounter(e);
    setForm({ patient_id: e.patient_id, encounter_type: e.encounter_type, encounter_date: e.encounter_date.slice(0, 16), chief_complaint: e.chief_complaint, attending_physician: e.attending_physician, department: e.department });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editEncounter) {
        const updateData: EncounterUpdate = { encounter_type: form.encounter_type, chief_complaint: form.chief_complaint, attending_physician: form.attending_physician, department: form.department };
        await update_encounter(editEncounter.id, updateData);
        setToast('Encounter updated');
      } else {
        await create_encounter(form);
        setToast('Encounter created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (enc: EncounterResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete encounter for ${enc.patient_name}?`)) return;
    try {
      await delete_encounter(enc.id);
      setToast('Encounter deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const classes: Record<string, string> = { SCHEDULED: 'pill pill-blue', IN_PROGRESS: 'pill pill-yellow', COMPLETED: 'pill pill-green', CANCELLED: 'pill pill-red' };
    return <span className={classes[status] || 'pill pill-gray'}>{status}</span>;
  };
  const columns: Column<EncounterResponse>[] = [
    { key: 'encounter_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'patient_name', header: 'Patient' },
    { key: 'patient_mrn', header: 'MRN' },
    { key: 'encounter_type', header: 'Type' },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'attending_physician', header: 'Physician', render: (v) => String(v || '-') },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={(e) => openEdit(row, e)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Encounters</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Encounter</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.patient_id || ''} onChange={(e) => handlePatientFilter(e.target.value)}>
          <option value="">All Patients</option>
          {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
        </select>
        <select className="filter-select" value={filters.status || 'ALL'} onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="ALL">All Status</option>
          {ENCOUNTER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.encounter_type || 'ALL'} onChange={(e) => handleTypeFilter(e.target.value)}>
          <option value="ALL">All Types</option>
          {ENCOUNTER_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={encounters} columns={columns} keyField="id" onRowClick={(row) => navigate(`/encounters/${row.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editEncounter ? 'Edit Encounter' : 'New Encounter'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editEncounter && (
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })}>
                    <option value="">Select Patient</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={form.encounter_type} onChange={(e) => setForm({ ...form, encounter_type: e.target.value as EncounterCreate['encounter_type'] })}>
                    {ENCOUNTER_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.encounter_date} onChange={(e) => setForm({ ...form, encounter_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.chief_complaint} onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Attending Physician</label>
                  <input type="text" className="form-input" value={form.attending_physician || ''} onChange={(e) => setForm({ ...form, attending_physician: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" className="form-input" value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editEncounter ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}