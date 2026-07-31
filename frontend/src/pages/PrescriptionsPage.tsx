import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_prescriptions, create_prescription, update_prescription, delete_prescription, list_patients, list_patient_encounters } from '../api-client';
import type { PrescriptionResponse, PrescriptionCreate, PrescriptionUpdate, PrescriptionListParams, PrescriptionStatus, Route, PatientResponse, EncounterResponse } from '../types';
import { PRESCRIPTION_STATUS_OPTIONS, ROUTE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PrescriptionsPage() {
  const [searchParams] = useSearchParams();
  const [prescriptions, setPrescriptions] = useState<PrescriptionResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [encounters, setEncounters] = useState<EncounterResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PrescriptionListParams>({
    status: searchParams.get('status') as PrescriptionStatus || undefined,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PrescriptionResponse | null>(null);
  const [viewItem, setViewItem] = useState<PrescriptionResponse | null>(null);
  const [form, setForm] = useState<PrescriptionCreate>({ patient_id: '', encounter_id: '', medication_name: '', dosage: '', frequency: '', duration_days: 1, quantity: 1 });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: PrescriptionListParams) => {
    setLoading(true);
    try {
      const res = await list_prescriptions({ ...params, page });
      setPrescriptions(res.items);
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

  const loadPatientEncounters = async (patientId: string) => {
    try {
      const res = await list_patient_encounters(patientId, { page_size: 100 });
      setEncounters(res.items);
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

  const handleFilterChange = (key: keyof PrescriptionListParams, value: string) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ patient_id: '', encounter_id: '', medication_name: '', dosage: '', frequency: '', route: 'Oral', duration_days: 1, quantity: 1, refills: 0, instructions: null });
    setEncounters([]);
    setModalOpen(true);
  };

  const openEdit = (item: PrescriptionResponse) => {
    setEditItem(item);
    setForm({
      patient_id: item.patient_id,
      encounter_id: item.encounter_id,
      medication_name: item.medication_name,
      dosage: item.dosage,
      frequency: item.frequency,
      route: item.route,
      duration_days: item.duration_days,
      quantity: item.quantity,
      refills: item.refills,
      instructions: item.instructions,
    });
    loadPatientEncounters(item.patient_id);
    setModalOpen(true);
  };

  const handlePatientChange = (patientId: string) => {
    setForm({ ...form, patient_id: patientId, encounter_id: '' });
    if (patientId) {
      loadPatientEncounters(patientId);
    } else {
      setEncounters([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: PrescriptionUpdate = {
          medication_name: form.medication_name,
          dosage: form.dosage,
          frequency: form.frequency,
          route: form.route,
          duration_days: form.duration_days,
          quantity: form.quantity,
          refills: form.refills,
          instructions: form.instructions,
        };
        await update_prescription(editItem.id, updateData);
        setToast('Prescription updated');
      } else {
        await create_prescription(form);
        setToast('Prescription created');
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
    if (!window.confirm('Delete this prescription?')) return;
    try {
      await delete_prescription(id);
      setToast('Prescription deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<PrescriptionResponse>[] = [
    { key: 'rx_number', header: 'Rx#' },
    { key: 'patient_name', header: 'Patient', render: (_, row) => `${row.patient_name} (${row.patient_mrn})` },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'frequency', header: 'Frequency' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon" onClick={() => setViewItem(row)} title="View">👁</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Prescriptions</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Prescription</button>
      </div>
      <div className="filters-row">
        <input type="text" className="filter-input" placeholder="Search by patient or medication..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {PRESCRIPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
      </div>
      <div className="card">
        <DataTable<PrescriptionResponse> data={prescriptions} columns={columns} loading={loading} emptyMessage="No prescriptions found" />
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
              <h2 className="modal-title">{editItem ? 'Edit Prescription' : 'Add Prescription'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <>
                    <div className="form-group">
                      <label className="form-label required">Patient</label>
                      <select className="form-select" value={form.patient_id} onChange={e => handlePatientChange(e.target.value)} required>
                        <option value="">Select patient...</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Encounter</label>
                      <select className="form-select" value={form.encounter_id} onChange={e => setForm({ ...form, encounter_id: e.target.value })} required disabled={!form.patient_id}>
                        <option value="">Select encounter...</option>
                        {encounters.map(enc => <option key={enc.id} value={enc.id}>{new Date(enc.encounter_date).toLocaleString()} - {enc.chief_complaint}</option>)}
                      </select>
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label required">Medication Name</label>
                  <input className="form-input" value={form.medication_name} onChange={e => setForm({ ...form, medication_name: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Dosage</label>
                    <input className="form-input" value={form.dosage} onChange={e => setForm({ ...form, dosage: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Frequency</label>
                    <input className="form-input" value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Route</label>
                    <select className="form-select" value={form.route} onChange={e => setForm({ ...form, route: e.target.value as Route })} required>
                      {ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Duration (days)</label>
                    <input type="number" min="1" className="form-input" value={form.duration_days} onChange={e => setForm({ ...form, duration_days: Number(e.target.value) })} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Quantity</label>
                    <input type="number" min="1" className="form-input" value={form.quantity} onChange={e => setForm({ ...form, quantity: Number(e.target.value) })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Refills</label>
                    <input type="number" min="0" className="form-input" value={form.refills ?? 0} onChange={e => setForm({ ...form, refills: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Instructions</label>
                  <textarea className="form-textarea" value={form.instructions || ''} onChange={e => setForm({ ...form, instructions: e.target.value || null })} />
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
      {viewItem && (
        <div className="modal-overlay" onClick={() => setViewItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Prescription Details</h2>
              <button className="modal-close" onClick={() => setViewItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Rx Number</span><span className="detail-value">{viewItem.rx_number}</span></div>
              <div className="detail-row"><span className="detail-label">Patient</span><span className="detail-value">{viewItem.patient_name} ({viewItem.patient_mrn})</span></div>
              <div className="detail-row"><span className="detail-label">Medication</span><span className="detail-value">{viewItem.medication_name}</span></div>
              <div className="detail-row"><span className="detail-label">Dosage</span><span className="detail-value">{viewItem.dosage}</span></div>
              <div className="detail-row"><span className="detail-label">Frequency</span><span className="detail-value">{viewItem.frequency}</span></div>
              <div className="detail-row"><span className="detail-label">Route</span><span className="detail-value">{viewItem.route}</span></div>
              <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{viewItem.duration_days} days</span></div>
              <div className="detail-row"><span className="detail-label">Quantity</span><span className="detail-value">{viewItem.quantity}</span></div>
              <div className="detail-row"><span className="detail-label">Refills</span><span className="detail-value">{viewItem.refills}</span></div>
              <div className="detail-row"><span className="detail-label">Instructions</span><span className="detail-value">{viewItem.instructions || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className={`pill pill-${viewItem.status.toLowerCase()}`}>{viewItem.status}</span></div>
              <div className="detail-row"><span className="detail-label">Prescribed Date</span><span className="detail-value">{new Date(viewItem.prescribed_date).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}