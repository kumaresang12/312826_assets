import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_medications, create_medication_order, update_medication_order, delete_medication_order, administer_medication, list_patients } from '../api-client';
import type { MedicationOrderResponse, MedicationOrderCreate, MedicationOrderUpdate, MedicationListParams, MedicationStatus, MedicationRoute, PatientResponse } from '../types';
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MedicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<MedicationListParams>({
    status: (searchParams.get('status') as MedicationStatus) || undefined,
    patient_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<MedicationOrderResponse | null>(null);
  const [showAdminister, setShowAdminister] = useState<MedicationOrderResponse | null>(null);
  const [form, setForm] = useState<MedicationOrderCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', ordered_by: '', notes: '' });
  const [editForm, setEditForm] = useState<MedicationOrderUpdate>({});
  const [adminForm, setAdminForm] = useState({ administered_by: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const [medsRes, patientsRes] = await Promise.all([
        list_medications(filters),
        list_patients({ page_size: 100 }),
      ]);
      setMedications(medsRes.items);
      setTotal(medsRes.total);
      setPatients(patientsRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_medication_order(form);
      showToast('Medication order created', 'success');
      setShowCreate(false);
      setForm({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', ordered_by: '', notes: '' });
      loadData();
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
      await update_medication_order(showEdit.id, editForm);
      showToast('Order updated', 'success');
      setShowEdit(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleCancel = async (m: MedicationOrderResponse) => {
    if (!window.confirm('Cancel this medication order?')) return;
    try {
      await delete_medication_order(m.id);
      showToast('Order cancelled', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAdminister = async () => {
    if (!showAdminister) return;
    setSubmitting(true);
    try {
      await administer_medication(showAdminister.id, adminForm);
      showToast('Medication administered', 'success');
      setShowAdminister(null);
      setAdminForm({ administered_by: '', notes: '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = (m: MedicationOrderResponse) => {
    setEditForm({ dosage: m.dosage, route: m.route, frequency: m.frequency, status: m.status, notes: m.notes });
    setShowEdit(m);
  };
  const columns: Column<MedicationOrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    {
      key: 'patient_name',
      header: 'Patient',
      render: (val, row) => (
        <span className="link" onClick={e => { e.stopPropagation(); navigate(`/patients/${row.patient_id}`); }}>{val}</span>
      ),
    },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route' },
    { key: 'frequency', header: 'Frequency' },
    {
      key: 'status',
      header: 'Status',
      render: val => <span className={`pill pill-${val}`}>{String(val)}</span>,
    },
    { key: 'ordered_by', header: 'Ordered By' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-row" onClick={e => e.stopPropagation()}>
          {row.status === 'pending' && (
            <button className="btn btn-sm btn-success" onClick={() => setShowAdminister(row)}>Administer</button>
          )}
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          {row.status !== 'cancelled' && row.status !== 'administered' && (
            <button className="icon-btn danger" onClick={() => handleCancel(row)}>❌</button>
          )}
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
              <label className="filter-label">Patient</label>
              <select value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
                <option value="">All Patients</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as MedicationStatus) || undefined, page: 1 }))}>
                <option value="">All</option>
                {MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Order</button>
        </div>
        <DataTable
          data={medications}
          columns={columns}
          loading={loading}
          emptyMessage="No medication orders found"
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {medications.length} of {total}</span>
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
              <h2 className="modal-title">New Medication Order</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Patient</label>
                <select className="form-input" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                  <option value="">Select Patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Medication Name</label>
                <input className="form-input" value={form.medication_name} onChange={e => setForm(f => ({ ...f, medication_name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Dosage</label>
                  <input className="form-input" value={form.dosage} onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Route</label>
                  <select className="form-input" value={form.route} onChange={e => setForm(f => ({ ...f, route: e.target.value as MedicationRoute }))}>
                    {MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Frequency</label>
                <input className="form-input" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Ordered By</label>
                <input className="form-input" value={form.ordered_by || ''} onChange={e => setForm(f => ({ ...f, ordered_by: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create Order'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Order</h2>
              <button className="modal-close" onClick={() => setShowEdit(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Dosage</label>
                  <input className="form-input" value={editForm.dosage || ''} onChange={e => setEditForm(f => ({ ...f, dosage: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Route</label>
                  <select className="form-input" value={editForm.route || ''} onChange={e => setEditForm(f => ({ ...f, route: e.target.value as MedicationRoute }))}>
                    {MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Frequency</label>
                <input className="form-input" value={editForm.frequency || ''} onChange={e => setEditForm(f => ({ ...f, frequency: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as MedicationStatus }))}>
                  {MEDICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showAdminister && (
        <div className="modal-overlay" onClick={() => setShowAdminister(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Administer Medication</h2>
              <button className="modal-close" onClick={() => setShowAdminister(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>
                <strong>{showAdminister.medication_name}</strong> — {showAdminister.dosage} ({showAdminister.route})
              </p>
              <div className="form-group">
                <label className="form-label required">Administered By</label>
                <input className="form-input" value={adminForm.administered_by} onChange={e => setAdminForm(f => ({ ...f, administered_by: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={adminForm.notes} onChange={e => setAdminForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAdminister(null)}>Cancel</button>
              <button className="btn btn-success" onClick={handleAdminister} disabled={submitting || !adminForm.administered_by}>{submitting ? 'Recording...' : 'Record Administration'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}