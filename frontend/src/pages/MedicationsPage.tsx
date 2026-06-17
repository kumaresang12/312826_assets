import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_medications, create_medication_order, update_medication_order, delete_medication_order, administer_medication, list_patients } from '../api-client';
import type { MedicationOrderResponse, MedicationOrderCreate, MedicationOrderUpdate, MedicationListParams, MedicationStatus, MedicationRoute, PatientResponse, AdministerMedicationRequest } from '../types';
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MedicationsPage() {
  const [searchParams] = useSearchParams();
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<MedicationListParams>({
    patient_id: undefined,
    status: (searchParams.get('status') as MedicationStatus) || undefined,
    search: '',
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAdministerModal, setShowAdministerModal] = useState(false);
  const [selectedMed, setSelectedMed] = useState<MedicationOrderResponse | null>(null);
  const [createForm, setCreateForm] = useState<MedicationOrderCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', ordered_by: '', instructions: '' });
  const [editForm, setEditForm] = useState<MedicationOrderUpdate>({});
  const [administerForm, setAdministerForm] = useState<AdministerMedicationRequest>({ administered_by: '', barcode_verified: false, notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: MedicationListParams) => {
    setLoading(true);
    try {
      const [medsRes, patientsRes] = await Promise.all([
        list_medications(params),
        list_patients({}),
      ]);
      setMedications(medsRes.items);
      setTotal(medsRes.total);
      setPage(medsRes.page);
      setTotalPages(medsRes.total_pages);
      setPatients(patientsRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_medication_order(createForm);
      showToast('Medication order created', 'success');
      setShowCreateModal(false);
      setCreateForm({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', ordered_by: '', instructions: '' });
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selectedMed) return;
    setSubmitting(true);
    try {
      await update_medication_order(selectedMed.id, editForm);
      showToast('Medication order updated', 'success');
      setShowEditModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (med: MedicationOrderResponse) => {
    if (!window.confirm(`Cancel medication order for ${med.medication_name}?`)) return;
    try {
      await delete_medication_order(med.id);
      showToast('Medication order cancelled', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleAdminister = async () => {
    if (!selectedMed) return;
    setSubmitting(true);
    try {
      await administer_medication(selectedMed.id, administerForm);
      showToast('Medication administered', 'success');
      setShowAdministerModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const openEditModal = (med: MedicationOrderResponse) => {
    setSelectedMed(med);
    setEditForm({ dosage: med.dosage, route: med.route, frequency: med.frequency, instructions: med.instructions || '', status: med.status });
    setShowEditModal(true);
  };
  const openAdministerModal = (med: MedicationOrderResponse) => {
    setSelectedMed(med);
    setAdministerForm({ administered_by: '', barcode_verified: false, notes: '' });
    setShowAdministerModal(true);
  };
  const columns: Column<MedicationOrderResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route' },
    { key: 'frequency', header: 'Frequency' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'ordered_by', header: 'Ordered By' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-btns">
        {(row.status === 'pending' || row.status === 'verified') && <button className="btn btn-primary btn-sm" onClick={() => openAdministerModal(row)}>Administer</button>}
        <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
        <button className="icon-btn danger" title="Cancel" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Order</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <span className="filter-label">Patient</span>
              <select className="form-select" value={filters.patient_id || ''} onChange={(e) => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
                <option value="">All Patients</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="filter-label">Status</span>
              <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as MedicationStatus || undefined, page: 1 })}>
                <option value="">All</option>
                {MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="filter-label">Search</span>
              <input type="text" className="form-input" placeholder="Medication name..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
            </div>
          </div>
          {loading ? <div className="loading"><div className="spinner" />Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>Error: {error}</div> : <DataTable data={medications} columns={columns} keyField="id" />}
          {!loading && totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {medications.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Medication Order</span><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label>Patient <span className="required">*</span></label>
                <select className="form-select" value={createForm.patient_id} onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}>
                  <option value="">Select patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} (MRN: {p.mrn})</option>)}
                </select>
              </div>
              <div className="form-group"><label>Medication Name <span className="required">*</span></label><input type="text" className="form-input" value={createForm.medication_name} onChange={(e) => setCreateForm({ ...createForm, medication_name: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Dosage <span className="required">*</span></label><input type="text" className="form-input" value={createForm.dosage} onChange={(e) => setCreateForm({ ...createForm, dosage: e.target.value })} /></div>
                <div className="form-group"><label>Route <span className="required">*</span></label><select className="form-select" value={createForm.route} onChange={(e) => setCreateForm({ ...createForm, route: e.target.value as MedicationRoute })}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Frequency <span className="required">*</span></label><input type="text" className="form-input" placeholder="e.g. Q8H" value={createForm.frequency} onChange={(e) => setCreateForm({ ...createForm, frequency: e.target.value })} /></div>
                <div className="form-group"><label>Ordered By <span className="required">*</span></label><input type="text" className="form-input" value={createForm.ordered_by} onChange={(e) => setCreateForm({ ...createForm, ordered_by: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Instructions</label><textarea className="form-textarea" value={createForm.instructions || ''} onChange={(e) => setCreateForm({ ...createForm, instructions: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.patient_id || !createForm.medication_name || !createForm.dosage || !createForm.frequency || !createForm.ordered_by}>{submitting ? 'Creating...' : 'Create Order'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Medication Order</span><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>Dosage</label><input type="text" className="form-input" value={editForm.dosage || ''} onChange={(e) => setEditForm({ ...editForm, dosage: e.target.value })} /></div>
                <div className="form-group"><label>Route</label><select className="form-select" value={editForm.route || ''} onChange={(e) => setEditForm({ ...editForm, route: e.target.value as MedicationRoute })}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Frequency</label><input type="text" className="form-input" value={editForm.frequency || ''} onChange={(e) => setEditForm({ ...editForm, frequency: e.target.value })} /></div>
              <div className="form-group"><label>Instructions</label><textarea className="form-textarea" value={editForm.instructions || ''} onChange={(e) => setEditForm({ ...editForm, instructions: e.target.value })} /></div>
              <div className="form-group"><label>Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as MedicationStatus })}>{MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showAdministerModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowAdministerModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Administer Medication</span><button className="modal-close" onClick={() => setShowAdministerModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
                <div><strong>{selectedMed.medication_name}</strong></div>
                <div>{selectedMed.dosage} - {selectedMed.route}</div>
                <div>Patient: {selectedMed.patient_name}</div>
              </div>
              <div className="form-group"><label>Administered By <span className="required">*</span></label><input type="text" className="form-input" value={administerForm.administered_by} onChange={(e) => setAdministerForm({ ...administerForm, administered_by: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={administerForm.barcode_verified} onChange={(e) => setAdministerForm({ ...administerForm, barcode_verified: e.target.checked })} />
                  Barcode Verified <span className="required">*</span>
                </label>
              </div>
              <div className="form-group"><label>Notes</label><textarea className="form-textarea" value={administerForm.notes || ''} onChange={(e) => setAdministerForm({ ...administerForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAdministerModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdminister} disabled={submitting || !administerForm.administered_by || !administerForm.barcode_verified}>{submitting ? 'Recording...' : 'Record Administration'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}