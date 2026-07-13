import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_bills, create_bill, update_bill, get_patients, get_appointments } from '../api-client';
import type { BillResponse, BillRequest, BillListParams, PatientResponse, AppointmentResponse } from '../types';
import { BILL_STATUS_OPTIONS } from '../types';

export default function BillsPage() {
  const [bills, setBills] = useState<BillResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BillListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingBill, setEditingBill] = useState<BillResponse | null>(null);
  const [form, setForm] = useState<BillRequest>({
    patient_id: '',
    appointment_id: '',
    service_description: '',
    amount: 0,
    insurance_amount: 0,
    patient_amount: 0,
    due_date: '',
    status: 'pending'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: BillListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_bills(params);
      setBills(response.bills);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients();
      setPatients(response.patients);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadAppointments = async () => {
    try {
      const response = await get_appointments();
      setAppointments(response.appointments);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadPatients();
    loadAppointments();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBill) {
        const updated = await update_bill(editingBill.id, form);
        setBills(bills.map(b => b.id === updated.id ? updated : b));
        setToast('Bill updated successfully');
      } else {
        const created = await create_bill(form);
        setBills([...bills, created]);
        setToast('Bill created successfully');
      }
      setShowModal(false);
      setEditingBill(null);
      setForm({
        patient_id: '',
        appointment_id: '',
        service_description: '',
        amount: 0,
        insurance_amount: 0,
        patient_amount: 0,
        due_date: '',
        status: 'pending'
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (bill: BillResponse) => {
    setEditingBill(bill);
    setForm({
      patient_id: bill.patient_id,
      appointment_id: bill.appointment_id,
      service_description: bill.service_description,
      amount: bill.amount,
      insurance_amount: bill.insurance_amount,
      patient_amount: bill.patient_amount,
      due_date: bill.due_date,
      notes: bill.notes,
      status: bill.status
    });
    setShowModal(true);
  };

  const columns: Column<BillResponse>[] = [
    { key: 'bill_number', header: 'Bill #', render: (value) => <span className="monospace">{value}</span> },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'service_description', header: 'Service' },
    { key: 'amount', header: 'Amount', render: (value) => `$${Number(value).toFixed(2)}` },
    { key: 'due_date', header: 'Due Date' },
    { key: 'status', header: 'Status', render: (value) => <span className={`status-pill status-${value}`}>{value}</span> },
    { 
      key: 'is_overdue', 
      header: 'Overdue', 
      render: (value) => value ? <span className="status-pill status-overdue">Yes</span> : null 
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-secondary btn-sm">Edit</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <p className="page-subtitle">Manage patient bills</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {BILL_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          Create Bill
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading bills...</div>
      ) : (
        <DataTable data={bills} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingBill ? 'Edit Bill' : 'Create Bill'}</h2>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      required
                      value={form.patient_id}
                      onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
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
                    <label className="form-label">Appointment *</label>
                    <select
                      className="form-select"
                      required
                      value={form.appointment_id}
                      onChange={(e) => setForm({ ...form, appointment_id: e.target.value })}
                    >
                      <option value="">Select Appointment</option>
                      {appointments.map(appointment => (
                        <option key={appointment.id} value={appointment.id}>
                          {appointment.appointment_number} - {appointment.patient_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Service Description *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.service_description}
                      onChange={(e) => setForm({ ...form, service_description: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      step="0.01"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Amount</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      step="0.01"
                      value={form.insurance_amount}
                      onChange={(e) => setForm({ ...form, insurance_amount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Patient Amount</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      step="0.01"
                      value={form.patient_amount}
                      onChange={(e) => setForm({ ...form, patient_amount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.due_date}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={form.notes || ''}
                      onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    >
                      {BILL_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">{editingBill ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}