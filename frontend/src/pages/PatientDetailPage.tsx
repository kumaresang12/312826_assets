import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, delete_patient, list_appointments, list_invoices, create_appointment, create_invoice } from '../api-client';
import type { Patient, PatientUpdate, Appointment, Invoice, AppointmentCreate, InvoiceCreate, LineItem } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';

function formatDate(d: string): string { return new Date(d).toLocaleDateString('en-US'); }
function formatDateTime(d: string): string { const dt = new Date(d); return dt.toLocaleDateString('en-US') + ' ' + dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
function formatCurrency(v: number): string { return '$' + v.toFixed(2); }
function capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
function getStatusClass(s: string): string {
  if (s === 'active' || s === 'completed' || s === 'paid') return 'pill-green';
  if (s === 'inactive' || s === 'cancelled' || s === 'draft') return 'pill-gray';
  if (s === 'deceased') return 'pill-black';
  if (s === 'scheduled' || s === 'pending') return 'pill-blue';
  if (s === 'checked_in') return 'pill-cyan';
  if (s === 'in_progress' || s === 'partially_paid') return 'pill-yellow';
  if (s === 'no_show' || s === 'overdue') return 'pill-red';
  return 'pill-gray';
}

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [apptForm, setApptForm] = useState<AppointmentCreate>({ patient_id: '', appointment_type: 'consultation', scheduled_time: '', duration_minutes: 30, reason: '' });
  const [invForm, setInvForm] = useState<InvoiceCreate>({ patient_id: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, a, i] = await Promise.all([
          get_patient(id),
          list_appointments({ patient_id: id }),
          list_invoices({ patient_id: id }),
        ]);
        setPatient(p);
        setAppointments(a.items);
        setInvoices(i.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!patient) return;
    setForm({ ...patient });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    if (!patient) return;
    setSaving(true);
    try {
      const updated = await update_patient(patient.id, form);
      setPatient(updated);
      setShowEditModal(false);
      setToast('Patient updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!patient || !window.confirm('Delete this patient?')) return;
    try {
      await delete_patient(patient.id);
      navigate('/patients');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openAppointmentModal = () => {
    if (!patient) return;
    setApptForm({ patient_id: patient.id, appointment_type: 'consultation', scheduled_time: '', duration_minutes: 30, reason: '' });
    setShowAppointmentModal(true);
  };

  const handleApptSubmit = async () => {
    setSaving(true);
    try {
      await create_appointment(apptForm);
      const res = await list_appointments({ patient_id: id });
      setAppointments(res.items);
      setShowAppointmentModal(false);
      setToast('Appointment scheduled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openInvoiceModal = () => {
    if (!patient) return;
    setInvForm({ patient_id: patient.id, line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
    setShowInvoiceModal(true);
  };

  const handleInvSubmit = async () => {
    setSaving(true);
    try {
      await create_invoice(invForm);
      const res = await list_invoices({ patient_id: id });
      setInvoices(res.items);
      setShowInvoiceModal(false);
      setToast('Invoice created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const addLineItem = () => {
    setInvForm(f => ({ ...f, line_items: [...f.line_items, { description: '', quantity: 1, unit_price: 0 }] }));
  };

  const updateLineItem = (idx: number, field: keyof LineItem, value: string | number) => {
    setInvForm(f => ({
      ...f,
      line_items: f.line_items.map((li, i) => i === idx ? { ...li, [field]: value } : li)
    }));
  };

  const removeLineItem = (idx: number) => {
    setInvForm(f => ({ ...f, line_items: f.line_items.filter((_, i) => i !== idx) }));
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!patient) return <div className="card">Patient not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/patients')}>← Back to Patients</button>
      <div className="page-header">
        <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{patient.mrn}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(patient.date_of_birth)}</div></div>
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{capitalize(patient.gender)}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusClass(patient.status)}`}>{capitalize(patient.status)}</span></div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{patient.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{patient.email || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{patient.address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{patient.emergency_contact_name || '-'} {patient.emergency_contact_phone ? `(${patient.emergency_contact_phone})` : ''}</div></div>
          <div className="detail-item"><div className="detail-label">Insurance</div><div className="detail-value">{patient.insurance_provider || '-'} {patient.insurance_policy_number ? `#${patient.insurance_policy_number}` : ''}</div></div>
          <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || '-'}</div></div>
        </div>
        {patient.notes && <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{patient.notes}</div></div>}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Appointments</h3>
          <button className="btn btn-sm btn-primary" onClick={openAppointmentModal}>+ New Appointment</button>
        </div>
        {appointments.length === 0 ? <div className="empty-state">No appointments</div> : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Date/Time</th><th>Type</th><th>Provider</th><th>Status</th></tr></thead>
              <tbody>
                {appointments.map(a => (
                  <tr key={a.id} className="table-row-clickable" onClick={() => navigate(`/appointments/${a.id}`)}>
                    <td>{formatDateTime(a.scheduled_time)}</td>
                    <td>{capitalize(a.appointment_type.replace('_', ' '))}</td>
                    <td>{a.provider_name || '-'}</td>
                    <td><span className={`pill ${getStatusClass(a.status)}`}>{capitalize(a.status.replace('_', ' '))}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Invoices</h3>
          <button className="btn btn-sm btn-primary" onClick={openInvoiceModal}>+ New Invoice</button>
        </div>
        {invoices.length === 0 ? <div className="empty-state">No invoices</div> : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Invoice #</th><th>Date</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id} className="table-row-clickable" onClick={() => navigate(`/billing/${inv.id}`)}>
                    <td>{inv.invoice_number}</td>
                    <td>{formatDate(inv.invoice_date)}</td>
                    <td>{formatCurrency(inv.total_amount)}</td>
                    <td>{formatCurrency(inv.balance_due)}</td>
                    <td><span className={`pill ${getStatusClass(inv.status)}`}>{capitalize(inv.status.replace('_', ' '))}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Patient</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as any }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{capitalize(g)}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Allergies</label><textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showAppointmentModal && (
        <div className="modal-overlay" onClick={() => setShowAppointmentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Appointment</h2><button className="modal-close" onClick={() => setShowAppointmentModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="form-select" value={apptForm.appointment_type} onChange={e => setApptForm(f => ({ ...f, appointment_type: e.target.value as any }))}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{capitalize(t.replace('_', ' '))}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date/Time <span className="required">*</span></label><input type="datetime-local" className="form-input" value={apptForm.scheduled_time} onChange={e => setApptForm(f => ({ ...f, scheduled_time: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Duration (min) <span className="required">*</span></label><input type="number" className="form-input" value={apptForm.duration_minutes} onChange={e => setApptForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Reason <span className="required">*</span></label><textarea className="form-textarea" value={apptForm.reason} onChange={e => setApptForm(f => ({ ...f, reason: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={apptForm.department || ''} onChange={e => setApptForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Provider</label><input className="form-input" value={apptForm.provider_name || ''} onChange={e => setApptForm(f => ({ ...f, provider_name: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={apptForm.notes || ''} onChange={e => setApptForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAppointmentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleApptSubmit} disabled={saving}>{saving ? 'Saving...' : 'Schedule'}</button></div>
          </div>
        </div>
      )}
      {showInvoiceModal && (
        <div className="modal-overlay" onClick={() => setShowInvoiceModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header"><h2 className="modal-title">New Invoice</h2><button className="modal-close" onClick={() => setShowInvoiceModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={invForm.due_date || ''} onChange={e => setInvForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Line Items <span className="required">*</span></label>
                <div className="line-items-list">
                  {invForm.line_items.map((li, idx) => (
                    <div key={idx} className="line-item-row">
                      <input className="form-input" placeholder="Description" value={li.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} />
                      <input className="form-input" placeholder="CPT" value={li.cpt_code || ''} onChange={e => updateLineItem(idx, 'cpt_code', e.target.value)} style={{ width: 80 }} />
                      <input type="number" className="form-input" placeholder="Qty" value={li.quantity} onChange={e => updateLineItem(idx, 'quantity', Number(e.target.value))} style={{ width: 60 }} />
                      <input type="number" step="0.01" className="form-input" placeholder="Price" value={li.unit_price} onChange={e => updateLineItem(idx, 'unit_price', Number(e.target.value))} style={{ width: 80 }} />
                      <button type="button" className="action-btn danger" onClick={() => removeLineItem(idx)} disabled={invForm.line_items.length === 1}>✕</button>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-sm btn-secondary add-line-btn" onClick={addLineItem}>+ Add Line</button>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={invForm.notes || ''} onChange={e => setInvForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowInvoiceModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleInvSubmit} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}