import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_today_appointments, get_recent_patients, create_patient, create_appointment, list_patients } from '../api-client';
import type { DashboardStats, Appointment, Patient, PatientCreate, AppointmentCreate } from '../types';
import { GENDER_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatTime = (t: string) => { const [h, m] = t.split(':'); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`; };
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusPill = (s: string) => {
  const map: Record<string, string> = { scheduled: 'pill-blue', checked_in: 'pill-yellow', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray' };
  return map[s] || 'pill-gray';
};
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todayAppts, setTodayAppts] = useState<Appointment[]>([]);
  const [recentPatients, setRecentPatients] = useState<Patient[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [showApptModal, setShowApptModal] = useState(false);
  const [patientForm, setPatientForm] = useState<PatientCreate>({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', email: '', phone: '', address: '' });
  const [apptForm, setApptForm] = useState<AppointmentCreate>({ patient_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, appointment_type: 'in_person', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, ta, rp, pl] = await Promise.all([get_dashboard_stats(), get_today_appointments(10), get_recent_patients(5), list_patients({ page_size: 100 })]);
        setStats(s); setTodayAppts(ta.items); setRecentPatients(rp.items); setPatients(pl.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreatePatient = async () => {
    setSubmitting(true);
    try {
      await create_patient(patientForm);
      setShowPatientModal(false);
      setPatientForm({ first_name: '', last_name: '', date_of_birth: '', gender: 'male', email: '', phone: '', address: '' });
      setToast('Patient created successfully');
      const rp = await get_recent_patients(5);
      setRecentPatients(rp.items);
      const s = await get_dashboard_stats();
      setStats(s);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCreateAppt = async () => {
    setSubmitting(true);
    try {
      await create_appointment(apptForm);
      setShowApptModal(false);
      setApptForm({ patient_id: '', appointment_date: '', appointment_time: '', duration_minutes: 30, appointment_type: 'in_person', reason: '' });
      setToast('Appointment scheduled successfully');
      const ta = await get_today_appointments(10);
      setTodayAppts(ta.items);
      const s = await get_dashboard_stats();
      setStats(s);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowPatientModal(true)}>+ New Patient</button>
          <button className="btn btn-primary" onClick={() => setShowApptModal(true)}>+ New Appointment</button>
        </div>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/patients')}>
            <div className="stat-icon blue"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg></div>
            <div className="stat-label">Total Patients</div>
            <div className="stat-value">{stats.total_patients}</div>
          </div>
          <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
            <div className="stat-icon green"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></div>
            <div className="stat-label">Today's Appointments</div>
            <div className="stat-value">{stats.todays_appointments}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/invoices?status=pending')}>
            <div className="stat-icon yellow"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg></div>
            <div className="stat-label">Pending Invoices</div>
            <div className="stat-value">{stats.pending_invoices}</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
            <div className="stat-label">Outstanding Balance</div>
            <div className="stat-value">{formatCurrency(stats.outstanding_balance)}</div>
          </div>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Today's Appointments</h2>
            <button className="link" onClick={() => navigate('/appointments')}>View All</button>
          </div>
          {todayAppts.length === 0 ? (
            <div className="empty-state"><p>No appointments today</p></div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Time</th><th>Patient</th><th>Type</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>
                {todayAppts.map(a => (
                  <tr key={a.id} className="clickable" onClick={() => navigate('/appointments')}>
                    <td>{formatTime(a.appointment_time)}</td>
                    <td>{a.patient_name}</td>
                    <td><span className={`pill ${a.appointment_type === 'in_person' ? 'pill-blue' : 'pill-purple'}`}>{a.appointment_type.replace('_', ' ')}</span></td>
                    <td>{a.reason.length > 30 ? a.reason.slice(0, 30) + '...' : a.reason}</td>
                    <td><span className={`pill ${getStatusPill(a.status)}`}>{a.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Recent Patients</h2>
            <button className="link" onClick={() => navigate('/patients')}>View All</button>
          </div>
          {recentPatients.length === 0 ? (
            <div className="empty-state"><p>No patients yet</p></div>
          ) : (
            <div>
              {recentPatients.map(p => (
                <div key={p.id} style={{ padding: '0.75rem 0', borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} onClick={() => navigate(`/patients/${p.id}`)}>
                  <div style={{ fontWeight: 500, color: 'var(--gray-900)' }}>{p.first_name} {p.last_name}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>{p.email}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showPatientModal && (
        <div className="modal-overlay" onClick={() => setShowPatientModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Patient</h3>
              <button className="modal-close" onClick={() => setShowPatientModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name <span className="required">*</span></label><input className="form-input" value={patientForm.first_name} onChange={e => setPatientForm({ ...patientForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name <span className="required">*</span></label><input className="form-input" value={patientForm.last_name} onChange={e => setPatientForm({ ...patientForm, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth <span className="required">*</span></label><input type="date" className="form-input" value={patientForm.date_of_birth} onChange={e => setPatientForm({ ...patientForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gender <span className="required">*</span></label><select className="form-select" value={patientForm.gender} onChange={e => setPatientForm({ ...patientForm, gender: e.target.value as typeof patientForm.gender })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={patientForm.email} onChange={e => setPatientForm({ ...patientForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone <span className="required">*</span></label><input className="form-input" value={patientForm.phone} onChange={e => setPatientForm({ ...patientForm, phone: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={patientForm.address || ''} onChange={e => setPatientForm({ ...patientForm, address: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPatientModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreatePatient} disabled={submitting}>{submitting ? 'Creating...' : 'Create Patient'}</button>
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
              <div className="form-group"><label className="form-label">Patient <span className="required">*</span></label><select className="form-select" value={apptForm.patient_id} onChange={e => setApptForm({ ...apptForm, patient_id: e.target.value })}><option value="">Select patient...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date <span className="required">*</span></label><input type="date" className="form-input" value={apptForm.appointment_date} onChange={e => setApptForm({ ...apptForm, appointment_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Time <span className="required">*</span></label><input type="time" className="form-input" value={apptForm.appointment_time} onChange={e => setApptForm({ ...apptForm, appointment_time: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Duration (min) <span className="required">*</span></label><select className="form-select" value={apptForm.duration_minutes} onChange={e => setApptForm({ ...apptForm, duration_minutes: Number(e.target.value) })}>{[15, 30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="form-select" value={apptForm.appointment_type} onChange={e => setApptForm({ ...apptForm, appointment_type: e.target.value as typeof apptForm.appointment_type })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Reason <span className="required">*</span></label><textarea className="form-textarea" value={apptForm.reason} onChange={e => setApptForm({ ...apptForm, reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApptModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateAppt} disabled={submitting}>{submitting ? 'Scheduling...' : 'Schedule Appointment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}