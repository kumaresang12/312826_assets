import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_medication_orders, create_medication_order, update_medication_order, update_medication_order_status, get_patients } from '../api-client';
import type { MedicationOrderResponse, MedicationOrderRequest, MedicationOrderListParams, PatientResponse, MedicationStatus } from '../types';
import { MEDICATION_STATUS_OPTIONS } from '../types';

export default function MedicationOrdersPage() {
  const [orders, setOrders] = useState<MedicationOrderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<MedicationOrderResponse | null>(null);
  const [filters, setFilters] = useState<MedicationOrderListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<MedicationStatus[]>([]);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);
  const [form, setForm] = useState<MedicationOrderRequest>({
    patient_id: '',
    medication_name: '',
    dosage: '',
    frequency: '',
    ordered_by: ''
  });

  const loadData = async (params: MedicationOrderListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_medication_orders(params);
      setOrders(response.orders);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 });
      setPatients(response.patients);
    } catch (e) {
      console.error('Failed to load patients:', e);
    }
  };

  useEffect(() => {
    const filtersWithStatus = {
      ...filters,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined
    };
    loadData(filtersWithStatus);
    loadPatients();
  }, [filters, selectedStatuses]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (field: keyof MedicationOrderListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }));
  };

  const handleStatusFilterChange = (status: MedicationStatus) => {
    setSelectedStatuses(prev => 
      prev.includes(status) 
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingOrder) {
        const updated = await update_medication_order(editingOrder.id, form);
        setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
        setToast('Medication order updated successfully');
      } else {
        const created = await create_medication_order(form);
        setOrders(prev => [created, ...prev]);
        setToast('Medication order created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusUpdate = async (id: string, status: MedicationStatus) => {
    try {
      setStatusUpdating(id);
      const updated = await update_medication_order_status(id, { status });
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      setToast('Status updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setStatusUpdating(null);
    }
  };

  const openCreateModal = () => {
    setEditingOrder(null);
    setForm({
      patient_id: '',
      medication_name: '',
      dosage: '',
      frequency: '',
      ordered_by: ''
    });
    setShowModal(true);
  };

  const openEditModal = (order: MedicationOrderResponse) => {
    setEditingOrder(order);
    setForm({
      patient_id: order.patient_id,
      medication_name: order.medication_name,
      rxnorm_code: order.rxnorm_code || '',
      dosage: order.dosage,
      frequency: order.frequency,
      route: order.route || '',
      instructions: order.instructions || '',
      indication: order.indication || '',
      start_date: order.start_date || '',
      end_date: order.end_date || '',
      ordered_by: order.ordered_by,
      status: order.status
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingOrder(null);
  };

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient';
  };

  const columns: Column<MedicationOrderResponse>[] = [
    {
      key: 'order_number',
      header: 'Order Number'
    },
    {
      key: 'patient_id',
      header: 'Patient Name',
      render: (value) => getPatientName(String(value))
    },
    {
      key: 'medication_name',
      header: 'Medication'
    },
    {
      key: 'dosage',
      header: 'Dosage'
    },
    {
      key: 'frequency',
      header: 'Frequency'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <select
            className="status-pill"
            style={{ 
              appearance: 'none', 
              border: 'none', 
              background: 'transparent',
              cursor: 'pointer'
            }}
            value={String(value)}
            onChange={(e) => handleStatusUpdate(row.id, e.target.value as MedicationStatus)}
            disabled={statusUpdating === row.id}
          >
            {MEDICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <span className={`status-pill status-${value}`}>
            {statusUpdating === row.id ? 'Updating...' : String(value)}
          </span>
        </div>
      )
    },
    {
      key: 'ordered_by',
      header: 'Ordered By'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medication Orders</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Order
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="select"
            value={filters.patient_id || ''}
            onChange={(e) => handleFilterChange('patient_id', e.target.value)}
          >
            <option value="">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {MEDICATION_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={() => handleStatusFilterChange(status)}
                />
                <span style={{ textTransform: 'capitalize' }}>{status}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        emptyMessage="No medication orders found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingOrder ? 'Edit Medication Order' : 'Add Medication Order'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select
                      className="select"
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Medication Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.medication_name}
                      onChange={(e) => setForm(prev => ({ ...prev, medication_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">RxNorm Code</label>
                    <input
                      type="text"
                      className="input"
                      value={form.rxnorm_code || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, rxnorm_code: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Dosage</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., 500mg"
                      value={form.dosage}
                      onChange={(e) => setForm(prev => ({ ...prev, dosage: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Frequency</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., twice daily"
                      value={form.frequency}
                      onChange={(e) => setForm(prev => ({ ...prev, frequency: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Route</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="e.g., oral, IV"
                      value={form.route || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, route: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={form.start_date || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="datetime-local"
                      className="input"
                      value={form.end_date || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Ordered By</label>
                    <input
                      type="text"
                      className="input"
                      value={form.ordered_by}
                      onChange={(e) => setForm(prev => ({ ...prev, ordered_by: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Indication</label>
                    <input
                      type="text"
                      className="input"
                      value={form.indication || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, indication: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Instructions</label>
                    <textarea
                      className="input"
                      rows={3}
                      value={form.instructions || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, instructions: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingOrder ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}