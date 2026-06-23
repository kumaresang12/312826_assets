import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_prescriptions, create_prescription, update_prescription, delete_prescription, list_patients, list_medications } from '../api-client';
import type { PrescriptionResponse, PrescriptionCreate, PrescriptionUpdate, PrescriptionListParams, PatientResponse, MedicationResponse } from '../types';
import { PRESCRIPTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PrescriptionsPage() {
  const [searchParams] = useSearchParams();
  const [prescriptions, setPrescriptions] = useState<PrescriptionResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PrescriptionListParams>({ page: 1, page_size: 20, patient_id: searchParams.get('patient_id') || undefined, status: searchParams.get('status') as PrescriptionListParams['status'] || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PrescriptionResponse | null>(null);
  const [form, setForm] = useState<PrescriptionCreate>({ patient_id: '', medication_id: '', dosage: '', frequency: '', quantity: 1 });
  const [editForm, setEditForm] = useState<PrescriptionUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PrescriptionListParams) => {
    setLoading(true);
    try { const data = await list_prescriptions(p); setPrescriptions(data.items); setTotal(data.total); }
    catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const load = async () => {
      try {
        const [p, m] = await Promise.all([list_patients({ page_size: 100 }), list_medications({ page_size: 100 })]);
        setPatients(p.items); setMedications(m.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ patient_id: '', medication_id: '', dosage: '', frequency: '', quantity: 1 }); setShowModal(true); };
  const openEdit = (p: PrescriptionResponse) => { setEditItem(p); setEditForm({ status: p.status, dosage: p.dosage, frequency: p.frequency, quantity: p.quantity, refills: p.refills, instructions: p.instructions, end_date: p.end_date }); setShowModal(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) { await update_prescription(editItem.id, editForm); setToast('Prescription updated'); }
      else { await create_prescription(form); setToast('Prescription created'); }
      setShowModal(false); loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this prescription?')) return;
    try { await delete_prescription(id); setToast('Prescription deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: PrescriptionUpdate['status']) => {
    try { await update_prescription(id, { status }); setToast('Status updated'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', completed: 'pill-blue', cancelled: 'pill-gray', expired: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s}</span>;
  };
  const columns: Column<PrescriptionResponse>[] = [
    { key: 'prescription_number', header: 'Rx #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'frequency', header: 'Frequency' },
    { key: 'refills_remaining', header: 'Refills Left' },
    { key: 'status', header: 'Status', render: (v, r) => (
      <select value={String(v)} onChange={e => handleStatusChange(r.id, e.target.value as PrescriptionUpdate['status'])} onClick={e => e.stopPropagation()} style={{ padding: '0.25rem' }}>
        {PRESCRIPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(r)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Prescriptions</h1><button className="btn btn-primary" onClick={openCreate}>+ New Prescription</button></div>
      <div className="card">
        <div className="filters">
          <div className="filter-group"><label>Search</label><input placeholder="Medication name..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label>Patient</label><select value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
          <div className="filter-group"><label>Status</label><select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PrescriptionListParams['status'] || undefined, page: 1 })}><option value="">All</option>{PRESCRIPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <DataTable data={prescriptions} columns={columns} loading={loading} emptyMessage="No prescriptions found." />
        <div className="pagination">
          <div className="pagination-info">Showing {prescriptions.length} of {total}</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={prescriptions.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Prescription' : 'New Prescription'}</h2><button className="icon-btn" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              {!editItem && <>
                <div className="form-group"><label className="required">Patient</label><select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}><option value="">Select...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label className="required">Medication</label><select value={form.medication_id} onChange={e => setForm({ ...form, medication_id: e.target.value })}><option value="">Select...</option>{medications.filter(m => m.is_active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              </>}
              <div className="form-group"><label className="required">Dosage</label><input value={editItem ? (editForm.dosage || '') : form.dosage} onChange={e => editItem ? setEditForm({ ...editForm, dosage: e.target.value }) : setForm({ ...form, dosage: e.target.value })} /></div>
              <div className="form-group"><label className="required">Frequency</label><input value={editItem ? (editForm.frequency || '') : form.frequency} onChange={e => editItem ? setEditForm({ ...editForm, frequency: e.target.value }) : setForm({ ...form, frequency: e.target.value })} /></div>
              <div className="form-group"><label className="required">Quantity</label><input type="number" min="1" value={editItem ? (editForm.quantity || 1) : form.quantity} onChange={e => editItem ? setEditForm({ ...editForm, quantity: Number(e.target.value) }) : setForm({ ...form, quantity: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Refills</label><input type="number" min="0" max="12" value={editItem ? (editForm.refills || 0) : (form.refills || 0)} onChange={e => editItem ? setEditForm({ ...editForm, refills: Number(e.target.value) }) : setForm({ ...form, refills: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Instructions</label><textarea value={editItem ? (editForm.instructions || '') : (form.instructions || '')} onChange={e => editItem ? setEditForm({ ...editForm, instructions: e.target.value }) : setForm({ ...form, instructions: e.target.value })} /></div>
              {editItem && <div className="form-group"><label>Status</label><select value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as PrescriptionUpdate['status'] })}>{PRESCRIPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}