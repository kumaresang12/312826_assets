import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_encounters, create_encounter, update_encounter, delete_encounter, list_patients } from '../api-client';
import type { EncounterResponse, EncounterCreate, EncounterUpdate, EncounterListParams, EncounterStatus, PatientResponse } from '../types';
import { ENCOUNTER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function EncountersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [encounters, setEncounters] = useState<EncounterResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<EncounterListParams>({
    status: searchParams.get('status') as EncounterStatus || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<EncounterResponse | null>(null);
  const [form, setForm] = useState<EncounterCreate>({ patient_id: '', encounter_date: '', chief_complaint: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: EncounterListParams) => {
    setLoading(true);
    try {
      const res = await list_encounters({ ...params, page });
      setEncounters(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const res = await list_patients({ page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { loadPatients(); }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const t = setTimeout(() => { setPage(1); setFilters(f => ({ ...f, search: value || undefined })); }, 300);
    setDebounceTimer(t);
  };

  const handleFilterChange = (key: keyof EncounterListParams, value: string) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ patient_id: '', encounter_date: new Date().toISOString().slice(0, 16), chief_complaint: '' });
    setModalOpen(true);
  };

  const openEdit = (item: EncounterResponse) => {
    setEditItem(item);
    setForm({
      patient_id: item.patient_id,
      encounter_date: item.encounter_date.slice(0, 16),
      chief_complaint: item.chief_complaint,
      vitals_blood_pressure: item.vitals_blood_pressure,
      vitals_temperature: item.vitals_temperature,
      vitals_pulse: item.vitals_pulse,
      vitals_weight: item.vitals_weight,
      vitals_height: item.vitals_height,
      vitals_o2_saturation: item.vitals_o2_saturation,
      soap_subjective: item.soap_subjective,
      soap_objective: item.soap_objective,
      soap_assessment: item.soap_assessment,
      soap_plan: item.soap_plan,
      icd10_codes: item.icd10_codes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: EncounterUpdate = { ...form };
        await update_encounter(editItem.id, updateData);
        setToast('Encounter updated');
      } else {
        await create_encounter(form);
        setToast('Encounter created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this encounter?')) return;
    try {
      await delete_encounter(id);
      setToast('Encounter deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<EncounterResponse>[] = [
    { key: 'encounter_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'patient_name', header: 'Patient', render: (_, row) => `${row.patient_name} (${row.patient_mrn})` },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase().replace(' ', '-')}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon" onClick={() => navigate(`/encounters/${row.id}`)} title="View">👁</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Encounters</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Encounter</button>
      </div>
      <div className="filters-row">
        <input type="text" className="filter-input" placeholder="Search by patient..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {ENCOUNTER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} placeholder="From date" />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} placeholder="To date" />
      </div>
      <div className="card">
        <DataTable<EncounterResponse> data={encounters} columns={columns} loading={loading} emptyMessage="No encounters found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Encounter' : 'Add Encounter'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} required>
                      <option value="">Select patient...</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label required">Encounter Date</label>
                  <input type="datetime-local" className="form-input" value={form.encounter_date} onChange={e => setForm({ ...form, encounter_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Chief Complaint</label>
                  <textarea className="form-textarea" value={form.chief_complaint} onChange={e => setForm({ ...form, chief_complaint: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Blood Pressure</label>
                    <input className="form-input" value={form.vitals_blood_pressure || ''} onChange={e => setForm({ ...form, vitals_blood_pressure: e.target.value || null })} placeholder="e.g. 120/80" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Temperature (°F)</label>
                    <input type="number" step="0.1" className="form-input" value={form.vitals_temperature ?? ''} onChange={e => setForm({ ...form, vitals_temperature: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Pulse</label>
                    <input type="number" className="form-input" value={form.vitals_pulse ?? ''} onChange={e => setForm({ ...form, vitals_pulse: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">O2 Saturation (%)</label>
                    <input type="number" min="0" max="100" className="form-input" value={form.vitals_o2_saturation ?? ''} onChange={e => setForm({ ...form, vitals_o2_saturation: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Weight (lbs)</label>
                    <input type="number" step="0.1" className="form-input" value={form.vitals_weight ?? ''} onChange={e => setForm({ ...form, vitals_weight: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Height (in)</label>
                    <input type="number" step="0.1" className="form-input" value={form.vitals_height ?? ''} onChange={e => setForm({ ...form, vitals_height: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">ICD-10 Codes</label>
                  <input className="form-input" value={form.icd10_codes || ''} onChange={e => setForm({ ...form, icd10_codes: e.target.value || null })} placeholder="Comma-separated codes" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}