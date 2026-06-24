import { useState, useEffect } from 'react';
import { get_medication_administrations, get_medications, update_medication_administration } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { ADMINISTRATION_STATUS_OPTIONS } from '../types';
import type { MedicationAdministrationResponse, MedicationAdministrationListParams, MedicationAdministrationUpdate, MedicationResponse, AdministrationStatus } from '../types';
export default function MedicationAdministrationsPage() {
  const [administrations, setAdministrations] = useState<MedicationAdministrationResponse[]>([]);
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicationAdministrationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<MedicationAdministrationResponse | null>(null);
  const [form, setForm] = useState<MedicationAdministrationUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadMeds = async () => { try { const res = await get_medications({ page_size: 100 }); setMedications(res.items); } catch (e) { setError((e as Error).message); } };
    loadMeds();
  }, []);
  useEffect(() => { loadAdmins(); }, [filters, page]);
  const loadAdmins = async () => {
    setLoading(true);
    try { const res = await get_medication_administrations({ ...filters, page, page_size: 20 }); setAdministrations(res.items); setTotal(res.total); setTotalPages(res.total_pages); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleEdit = (admin: MedicationAdministrationResponse) => {
    setEditingAdmin(admin);
    setForm({ status: admin.status, administered_time: admin.administered_time, notes: admin.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!editingAdmin) return;
    setSaving(true);
    try { await update_medication_administration(editingAdmin.id, form); setToast('Updated'); setShowModal(false); loadAdmins(); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const statusPillClass = (status: AdministrationStatus) => status === 'administered' ? 'pill pill-green' : status === 'missed' ? 'pill pill-red' : status === 'refused' ? 'pill pill-orange' : 'pill pill-yellow';
  const columns: Column<MedicationAdministrationResponse>[] = [
    { key: 'medication_name', header: 'Medication' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'scheduled_time', header: 'Scheduled Time', render: v => new Date(v as string).toLocaleString() },
    { key: 'status', header: 'Status', render: (_, row) => <span className={statusPillClass(row.status)}>{row.status}</span> },
    { key: 'administered_by_name', header: 'Administered By', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions"><button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button></div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Medication Administrations</h1></div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as AdministrationStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>{ADMINISTRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.medication_id || ''} onChange={e => { setFilters(f => ({ ...f, medication_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Medications</option>{medications.map(m => <option key={m.id} value={m.id}>{m.medication_name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={administrations} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {administrations.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && editingAdmin && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Administration</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as AdministrationStatus }))}>{ADMINISTRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Administered Time</label><input type="datetime-local" className="form-input" value={form.administered_time || ''} onChange={e => setForm(f => ({ ...f, administered_time: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}