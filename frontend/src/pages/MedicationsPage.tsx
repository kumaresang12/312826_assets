import { useState, useEffect } from 'react';
import { list_medications, create_medication_order, update_medication_order, cancel_medication_order, administer_medication, list_patients } from '../api-client';
import type { MedicationOrderResponse, MedicationOrderCreate, MedicationOrderUpdate, MedicationListParams, AdministerMedicationInput, PatientResponse } from '../types';
import { MEDICATION_STATUS_OPTIONS, ROUTE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MedicationListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [selectedMed, setSelectedMed] = useState<MedicationOrderResponse | null>(null);
  const [createForm, setCreateForm] = useState<MedicationOrderCreate>({
    patient_id: '',
    medication_name: '',
    dosage: '',
    route: 'oral',
    frequency: '',
  });
  const [editForm, setEditForm] = useState<MedicationOrderUpdate>({});
  const [adminForm, setAdminForm] = useState<AdministerMedicationInput>({
    administered_by: '',
    barcode_verified: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const loadMedications = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_medications(filters);
      setMedications(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadPatients = async () => {
    try {
      const data = await list_patients({});
      setPatients(data.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    loadMedications();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_medication_order(createForm);
      setToast('Medication order created');
      setShowCreateModal(false);
      setCreateForm({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '' });
      loadMedications();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedMed) return;
    setSubmitting(true);
    try {
      await update_medication_order(selectedMed.id, editForm);
      setToast('Medication order updated');
      setShowEditModal(false);
      setSelectedMed(null);
      loadMedications();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCancel = async (med: MedicationOrderResponse) => {
    if (!window.confirm(`Cancel order for ${med.medication_name}?`)) return;
    try {
      await cancel_medication_order(med.id);
      setToast('Order cancelled');
      loadMedications();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAdminister = async () => {
    if (!selectedMed) return;
    setSubmitting(true);
    try {
      await administer_medication(selectedMed.id, adminForm);
      setToast('Medication administered');
      setShowAdminModal(false);
      setSelectedMed(null);
      setAdminForm({ administered_by: '', barcode_verified: false });
      loadMedications();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = (med: MedicationOrderResponse) => {
    setSelectedMed(med);
    setEditForm({ dosage: med.dosage, frequency: med.frequency, instructions: med.instructions, status: med.status });
    setShowEditModal(true);
  };
  const openAdminModal = (med: MedicationOrderResponse) => {
    setSelectedMed(med);
    setAdminForm({ administered_by: '', barcode_verified: false });
    setShowAdminModal(true);
  };
  const openCreateModal = () => {
    loadPatients();
    setShowCreateModal(true);
  };
  const columns: Column<MedicationOrderResponse>[] = [
    { key: 'patient_name', header: 'Patient', render: (val) => val ?? '—' },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route', render: (val) => String(val).toUpperCase() },
    { key: 'frequency', header: 'Frequency' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>,
    },
    { key: 'ordered_by', header: 'Ordered By', render: (val) => val ?? '—' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          {(row.status === 'pending' || row.status === 'verified') && (
            <>
              <button className="icon-btn success" title="Administer" onClick={() => openAdminModal(row)}>💉</button>
              <button className="icon-btn danger" title="Cancel" onClick={() => handleCancel(row)}>❌</button>
            </>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medications</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Order</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as MedicationListParams['status'], page: 1 }))}
        >
          <option value="">All Statuses</option>
          {MEDICATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading medications...</div>
      ) : medications.length === 0 ? (
        <div className="empty-state">No medication orders</div>
      ) : (
        <>
          <div className="card">
            <DataTable data={medications} columns={columns} keyField="id" />
          </div>
          <div className="pagination">
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === 1}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >
              Previous
            </button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size ?? 20))}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={(filters.page ?? 1) * (filters.page_size ?? 20) >= total}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >
              Next
            </button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Medication Order</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select
                  className="form-select"
                  value={createForm.patient_id}
                  onChange={(e) => setCreateForm((f) => ({ ...f, patient_id: e.target.value }))}
                >
                  <option value="">Select patient...</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Medication Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.medication_name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, medication_name: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Dosage</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.dosage}
                    onChange={(e) => setCreateForm((f) => ({ ...f, dosage: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Route</label>
                  <select
                    className="form-select"
                    value={createForm.route}
                    onChange={(e) => setCreateForm((f) => ({ ...f, route: e.target.value as MedicationOrderCreate['route'] }))}
                  >
                    {ROUTE_OPTIONS.map((r) => (
                      <option key={r} value={r}>{r.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Frequency</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.frequency}
                  onChange={(e) => setCreateForm((f) => ({ ...f, frequency: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Instructions</label>
                <textarea
                  className="form-textarea"
                  value={createForm.instructions ?? ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, instructions: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ordered By</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.ordered_by ?? ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, ordered_by: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Medication Order</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Dosage</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.dosage ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, dosage: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Frequency</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.frequency ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, frequency: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Instructions</label>
                <textarea
                  className="form-textarea"
                  value={editForm.instructions ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, instructions: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: (e.target.value || undefined) as MedicationOrderUpdate['status'] }))}
                >
                  {MEDICATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showAdminModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowAdminModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Administer Medication</h2>
              <button className="modal-close" onClick={() => setShowAdminModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'var(--bg)', padding: '1rem', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
                <strong>{selectedMed.medication_name}</strong> - {selectedMed.dosage} ({selectedMed.route.toUpperCase()})
              </div>
              <div className="form-group">
                <label className="form-label required">Administered By</label>
                <input
                  type="text"
                  className="form-input"
                  value={adminForm.administered_by}
                  onChange={(e) => setAdminForm((f) => ({ ...f, administered_by: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={adminForm.barcode_verified}
                    onChange={(e) => setAdminForm((f) => ({ ...f, barcode_verified: e.target.checked }))}
                  />
                  Barcode Verified
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={adminForm.notes ?? ''}
                  onChange={(e) => setAdminForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAdminModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleAdminister} disabled={submitting || !adminForm.administered_by}>
                {submitting ? 'Recording...' : 'Confirm Administration'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}