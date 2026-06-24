import { useState, useEffect } from 'react';
import { get_medications, get_patients, create_medication, update_medication, delete_medication, create_medication_administration } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS, ADMINISTRATION_STATUS_OPTIONS } from '../types';
import type { MedicationResponse, MedicationListParams, MedicationCreate, MedicationUpdate, PatientResponse, MedicationStatus, MedicationRoute, MedicationAdministrationCreate, AdministrationStatus } from '../types';
export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicationResponse | null>(null);
  const [adminMed, setAdminMed] = useState<MedicationResponse | null>(null);
  const [form, setForm] = useState<MedicationCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', start_date: '' });
  const [adminForm, setAdminForm] = useState<MedicationAdministrationCreate>({ medication_id: '', scheduled_time: '', status: 'administered' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadPatients = async () => { try { const res = await get_patients({ page_size: 100 }); setPatients(res.items); } catch (e) { setError((e as Error).message); } };
    loadPatients();
  }, []);
  useEffect(() => { loadMedications(); }, [filters, page]);
  const loadMedications = async () => {
    setLoading(true);
    try { const res = await get_medications({ ...filters, page, page_size: 20 }); setMedications(res.items); setTotal(res.total); setTotalPages(res.total_pages); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleCreate = () => { setEditingMed(null); setForm({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', start_date: '' }); setShowModal(true); };
  const handleEdit = (med: MedicationResponse) => {
    setEditingMed(med);
    setForm({ patient_id: med.patient_id, medication_name: med.medication_name, dosage: med.dosage, route: med.route, frequency: med.frequency, start_date: med.start_date, end_date: med.end_date, instructions: med.instructions, is_high_risk: med.is_high_risk });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this medication?')) return;
    try { await delete_medication(id); setToast('Medication deleted'); loadMedications(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingMed) { await update_medication(editingMed.id, form as MedicationUpdate); setToast('Medication updated'); }
      else { await create_medication(form); setToast('Medication created'); }
      setShowModal(false); loadMedications();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openAdminModal = (med: MedicationResponse) => {
    setAdminMed(med);
    setAdminForm({ medication_id: med.id, scheduled_time: new Date().toISOString().slice(0, 16), status: 'administered' });
    setShowAdminModal(true);
  };
  const handleAdminSubmit = async () => {
    setSaving(true);
    try { await create_medication_administration(adminForm); setToast('Administration recorded'); setShowAdminModal(false); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const statusPillClass = (status: MedicationStatus) => status === 'active' ? 'pill pill-green' : status === 'discontinued' ? 'pill pill-red' : 'pill pill-gray';
  const columns: Column<MedicationResponse>[] = [
    { key: 'medication_name', header: 'Medication', render: (_, row) => <span>{row.medication_name} {row.is_high_risk && <span className="high-risk-icon">⚠️</span>}</span> },
    { key: 'patient_name', header: 'Patient' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route' },
    { key: 'frequency', header: 'Frequency' },
    { key: 'status', header: 'Status', render: (_, row) => <span className={statusPillClass(row.status)}>{row.status}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => openAdminModal(row)}>Record</button>
        <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Medications</h1><button className="btn btn-primary" onClick={handleCreate}>+ Add Medication</button></div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as MedicationStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>{MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => { setFilters(f => ({ ...f, patient_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Patients</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={medications} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {medications.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingMed ? 'Edit Medication' : 'Add Medication'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              {!editingMed && <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}><option value="">Select...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>}
              <div className="form-group"><label className="form-label required">Medication Name</label><input className="form-input" value={form.medication_name} onChange={e => setForm(f => ({ ...f, medication_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Dosage</label><input className="form-input" value={form.dosage} onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Route</label><select className="form-select" value={form.route} onChange={e => setForm(f => ({ ...f, route: e.target.value as MedicationRoute }))}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Frequency</label><input className="form-input" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input type="datetime-local" className="form-input" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input type="datetime-local" className="form-input" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Instructions</label><textarea className="form-textarea" value={form.instructions || ''} onChange={e => setForm(f => ({ ...f, instructions: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_high_risk || false} onChange={e => setForm(f => ({ ...f, is_high_risk: e.target.checked }))} /><span>High Risk Medication</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showAdminModal && adminMed && (
        <div className="modal-overlay" onClick={() => setShowAdminModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Administration</h2><button className="modal-close" onClick={() => setShowAdminModal(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Recording administration for: <strong>{adminMed.medication_name}</strong></p>
              <div className="form-group"><label className="form-label required">Scheduled Time</label><input type="datetime-local" className="form-input" value={adminForm.scheduled_time} onChange={e => setAdminForm(f => ({ ...f, scheduled_time: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={adminForm.status} onChange={e => setAdminForm(f => ({ ...f, status: e.target.value as AdministrationStatus }))}>{ADMINISTRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Administered Time</label><input type="datetime-local" className="form-input" value={adminForm.administered_time || ''} onChange={e => setAdminForm(f => ({ ...f, administered_time: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={adminForm.notes || ''} onChange={e => setAdminForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAdminModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleAdminSubmit}>{saving ? 'Saving...' : 'Record'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}