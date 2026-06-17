import { useState, useEffect } from 'react';
import { list_medications, create_medication, update_medication, delete_medication, list_patients } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Medication, MedicationCreate, MedicationUpdate, MedicationListParams, MedicationStatus, MedicationRoute, Patient } from '../types';
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS } from '../types';

export default function MedicationsPage() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MedicationListParams>({ patient_id: '', status: '', date: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [administerModalOpen, setAdministerModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Medication | null>(null);
  const [form, setForm] = useState<MedicationCreate>({ patient_id: '', drug_name: '', dosage: '', route: 'oral', scheduled_time: '', is_controlled: false, notes: '' });
  const [adminForm, setAdminForm] = useState<MedicationUpdate>({ status: 'administered', administered_time: '', administered_by: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);

  const loadData = async (params: MedicationListParams) => {
    setLoading(true);
    try {
      const res = await list_medications(params);
      setMedications(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const res = await list_patients({ status: 'admitted', page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ patient_id: '', drug_name: '', dosage: '', route: 'oral', scheduled_time: '', is_controlled: false, notes: '' });
    setModalOpen(true);
  };

  const openEditModal = (med: Medication) => {
    setEditItem(med);
    setForm({ patient_id: med.patient_id, drug_name: med.drug_name, dosage: med.dosage, route: med.route, scheduled_time: med.scheduled_time.slice(0, 16), is_controlled: med.is_controlled, notes: med.notes || '' });
    setModalOpen(true);
  };

  const openAdministerModal = (med: Medication) => {
    setEditItem(med);
    setAdminForm({ status: 'administered', administered_time: new Date().toISOString().slice(0, 16), administered_by: '', notes: med.notes || '' });
    setAdministerModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: MedicationUpdate = { notes: form.notes || null };
        await update_medication(editItem.id, updateData);
        setToast('Medication updated successfully');
      } else {
        await create_medication({ ...form, scheduled_time: new Date(form.scheduled_time).toISOString(), notes: form.notes || null });
        setToast('Medication scheduled successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleAdminister = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_medication(editItem.id, { ...adminForm, administered_time: new Date(adminForm.administered_time || '').toISOString() });
      setToast('Medication administered successfully');
      setAdministerModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this medication?')) return;
    try {
      await delete_medication(id);
      setToast('Medication cancelled successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: MedicationStatus) => {
    const classes: Record<MedicationStatus, string> = {
      scheduled: 'pill pill-info',
      administered: 'pill pill-success',
      missed: 'pill pill-danger',
      held: 'pill pill-warning'
    };
    return <span className={classes[status]}>{status}</span>;
  };

  const columns: Column<Medication>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'drug_name', header: 'Drug', render: (v, row) => <span>{String(v)}{row.is_controlled && <span className="controlled-icon" title="Controlled">🔒</span>}</span> },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route' },
    { key: 'scheduled_time', header: 'Scheduled', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as MedicationStatus) },
    { key: 'administered_by', header: 'Administered By', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        {row.status === 'scheduled' && <button className="btn btn-success btn-sm" onClick={() => openAdministerModal(row)}>Administer</button>}
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Cancel">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medication Administration</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Schedule Medication</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Patient</label>
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value, page: 1 }))}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
            <option value="">All</option>
            {MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Date</label>
          <input className="filter-input" type="date" value={filters.date || ''} onChange={e => setFilters(f => ({ ...f, date: e.target.value, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={medications} columns={columns} keyExtractor={m => m.id} />
            <div className="pagination">
              <span className="pagination-info">Showing {medications.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={medications.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Medication' : 'Schedule Medication'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select Patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Drug Name</label>
                <input className="form-input" value={form.drug_name} onChange={e => setForm({ ...form, drug_name: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Dosage</label>
                <input className="form-input" value={form.dosage} onChange={e => setForm({ ...form, dosage: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Route</label>
                <select className="form-select" value={form.route} onChange={e => setForm({ ...form, route: e.target.value as MedicationRoute })} disabled={!!editItem}>
                  {MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Scheduled Time</label>
                <input className="form-input" type="datetime-local" value={form.scheduled_time} onChange={e => setForm({ ...form, scheduled_time: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_controlled} onChange={e => setForm({ ...form, is_controlled: e.target.checked })} disabled={!!editItem} />
                  Controlled Substance
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {administerModalOpen && editItem && (
        <div className="modal-overlay" onClick={() => setAdministerModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Administer Medication</h2>
              <button className="modal-close" onClick={() => setAdministerModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}><strong>{editItem.drug_name}</strong> - {editItem.dosage} ({editItem.route})</p>
              <div className="form-group">
                <label className="form-label required">Administered Time</label>
                <input className="form-input" type="datetime-local" value={adminForm.administered_time || ''} onChange={e => setAdminForm({ ...adminForm, administered_time: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Administered By</label>
                <input className="form-input" value={adminForm.administered_by || ''} onChange={e => setAdminForm({ ...adminForm, administered_by: e.target.value })} placeholder="Nurse name" />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={adminForm.notes || ''} onChange={e => setAdminForm({ ...adminForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAdministerModalOpen(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleAdminister} disabled={saving}>{saving ? 'Saving...' : 'Confirm Administration'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}