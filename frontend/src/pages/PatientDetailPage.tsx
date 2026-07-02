import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_appointments, list_invoices, create_appointment, create_invoice } from '../api-client';
import type { Patient, PatientUpdate, Appointment, Invoice, AppointmentCreate, InvoiceCreate } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatTime = (t: string) => { const [h, m] = t.split(':'); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`; };
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getApptStatusPill = (s: string) => {
  const map: Record<string, string> = { scheduled: 'pill-blue', checked_in: 'pill-yellow', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray' };
  return map[s] || 'pill-gray';
};
const getInvoiceStatusPill = (s: string) => {
  const map: Record<string, string> = { draft: 'pill-gray', pending: 'pill-yellow', paid: 'pill-green', partially_paid: 'pill-blue', overdue: 'pill-red', cancelled: 'pill-gray' };
  return map[s] || 'pill-gray';
};
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApptModal, setShowApptModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [apptForm, setApptForm] = useState<AppointmentCreate>({ patient_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, appointment_type: 'in_person', reason: '' });
  const [invoiceForm, setInvoiceForm] = useState<InvoiceCreate>({ patient_id: '', invoice_date: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [p, a, i] = await Promise.all([get_patient(id), list_appointments({ patient_id: id, page_size: 100 }), list_invoices({ patient_id: id, page_size: 100 })]);
        setPatient(p);
        setAppointments(a.items);
        setInvoices(i.items);
        setApptForm(prev => ({ ...prev, patient_id: id }));
        setInvoiceForm(prev => ({ ...prev, patient_id: id }));
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!patient) return;
    setForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, email: patient.email, phone: patient.phone, address: patient.address, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, status: patient.status, notes: patient.notes });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const p = await update_patient(id, form);
      setPatient(p);
      setShowEditModal(false);
      setToast('Patient updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCreateAppt = async () => {
    setSubmitting(true);
    try {
      await create_appointment(apptForm);
      setShowApptModal(false);
      setApptForm({ patient_id: id || '', appointment_date: '', appointment_time: '', duration_minutes: 30, appointment_type: 'in_person', reason: '' });
      setToast('Appointment scheduled');
      const a = await list_appointments({ patient_id: id, page_size: 100 });
      setAppointments(a.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCreateInvoice = async () => {
    setSubmitting(true);
    try {
      await create_invoice(invoiceForm);
      setShowInvoiceModal(false);
      setInvoiceForm({ patient_id: id || '', invoice_date: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
      setToast('Invoice created');
      const i = await list_invoices({ patient_id: id, page_size: 100 });
      setInvoices(i.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const addInvoiceItem = () => setInvoiceForm({ ...invoiceForm, items: [...invoiceForm.items, { description: '', quantity: 1, unit_price: 0 }] });
  const removeInvoiceItem = (idx: number) => setInvoiceForm({ ...invoiceForm, items: invoiceForm.items.filter((_, i) => i !== idx) });
  const updateInvoiceItem = (idx: number, field: string, value: string | number) => {
    const items = [...invoiceForm.items];
    items[idx] = { ...items[idx], [field]: field === 'description' ? value : Number(value) };
    setInvoiceForm({ ...invoiceForm, items });
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!patient) return <div className="empty-state"><p>Patient not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          <span className={`pill ${patient.status === 'active' ? 'pill-green' : 'pill-gray'}`}>{patient.status}</span>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Patient</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><label>Patient #</label><p>{patient.patient_number}</p></div>
          <div className="detail-item"><label>Date of Birth</label><p>{formatDate(patient.date_of_birth)}</p></div>
          <div className="detail-item"><label>Gender</label><p>{patient.gender}</p></div>
          <div className="detail-item"><label>Email</label><p>{patient.email}</p></div>
          <div className="detail-item"><label>Phone</label><p>{patient.phone}</p></div>
          <div className="detail-item"><label>Address</label><p>{patient.address || '-'}</p></div>
          <div className="detail-item"><label>Emergency Contact</label><p>{patient.emergency_contact_name || '-'} {patient.emergency_contact_phone ? `(${patient.emergency_contact_phone})` : ''}</p></div>
          <div className="detail-item"><label>Insurance</label><p>{patient.insurance_provider || '-'} {patient.insurance_policy_number ? `#${patient.insurance_policy_number}` : ''}</p></div>
        </div>
        {patient.notes && <div className="detail-item"><label>Notes</label><p>{patient.notes}</p></div>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Appointments</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setShowApptModal(true)}>+ New Appointment</button>
          </div>
          {appointments.length === 0 ? <div className="empty-state"><p>No appointments</p></div> : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Time</th><th>Type</th><th>Status</th></tr></thead>
              <tbody>
                {appointments.map(a => (
                  <tr key={a.id}>
                    <td>{formatDate(a.appointment_date)}</td>
                    <td>{formatTime(a.appointment_time)}</td>
                    <td><span className={`pill ${a.appointment_type === 'in_person' ? 'pill-blue' : 'pill-purple'}`}>{a.appointment_type.replace('_', ' ')}</span></td>
                    <td><span className={`pill ${getApptStatusPill(a.status)}`}>{a.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Invoices</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setShowInvoiceModal(true)}>+ New Invoice</button>
          </div>
          {invoices.length === 0 ? <div className="empty-state"><p>No invoices</p></div> : (
            <table className="data-table">
              <thead><tr><th>Invoice #</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {invoices.map(i => (
                  <tr key={i.id} className="clickable" onClick={() => navigate(`/invoices/${i.id}`)}>
                    <td>{i.invoice_number}</td>
                    <td>{formatDate(i.invoice_date)}</td>
                    <td>{formatCurrency(i.total_amount)}</td>
                    <td><span className={`pill ${getInvoiceStatusPill(i.status)}`}>{i.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as PatientUpdate['gender'] })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PatientUpdate['status'] })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showApptModal && (
        <div className="modal-overlay" onClick={() => setShowApptModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Appointment</h3>
              <button className="modal-close" onClick={() => setShowApptModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date <span className="required">*</span></label><input type="date" className="form-input" value={apptForm.appointment_date} onChange={e => setApptForm({ ...apptForm, appointment_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Time <span className="required">*</span></label><input type="time" className="form-input" value={apptForm.appointment_time} onChange={e => setApptForm({ ...apptForm, appointment_time: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Duration (min)</label><select className="form-select" value={apptForm.duration_minutes} onChange={e => setApptForm({ ...apptForm, duration_minutes: Number(e.target.value) })}>{[15, 30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={apptForm.appointment_type} onChange={e => setApptForm({ ...apptForm, appointment_type: e.target.value as AppointmentCreate['appointment_type'] })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Reason <span className="required">*</span></label><textarea className="form-textarea" value={apptForm.reason} onChange={e => setApptForm({ ...apptForm, reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApptModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateAppt} disabled={submitting}>{submitting ? 'Creating...' : 'Schedule'}</button>
            </div>
          </div>
        </div>
      )}
      {showInvoiceModal && (
        <div className="modal-overlay" onClick={() => setShowInvoiceModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Invoice</h3>
              <button className="modal-close" onClick={() => setShowInvoiceModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Invoice Date <span className="required">*</span></label><input type="date" className="form-input" value={invoiceForm.invoice_date} onChange={e => setInvoiceForm({ ...invoiceForm, invoice_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Due Date <span className="required">*</span></label><input type="date" className="form-input" value={invoiceForm.due_date} onChange={e => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })} /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Line Items <span className="required">*</span></label>
                {invoiceForm.items.map((item, idx) => (
                  <div key={idx} className="item-row">
                    <div className="form-group"><input className="form-input" placeholder="Description" value={item.description} onChange={e => updateInvoiceItem(idx, 'description', e.target.value)} /></div>
                    <div className="form-group"><input type="number" className="form-input" placeholder="Qty" min="1" value={item.quantity} onChange={e => updateInvoiceItem(idx, 'quantity', e.target.value)} /></div>
                    <div className="form-group"><input type="number" className="form-input" placeholder="Price" min="0" step="0.01" value={item.unit_price} onChange={e => updateInvoiceItem(idx, 'unit_price', e.target.value)} /></div>
                    {invoiceForm.items.length > 1 && <button type="button" className="remove-item-btn" onClick={() => removeInvoiceItem(idx)}>✕</button>}
                  </div>
                ))}
                <button type="button" className="add-item-btn" onClick={addInvoiceItem}>+ Add Item</button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowInvoiceModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateInvoice} disabled={submitting}>{submitting ? 'Creating...' : 'Create Invoice'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}