import { useState, useEffect } from 'react';
import { get_today_appointments, update_appointment_status } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Appointment, AppointmentStatus } from '../types';
import { APPOINTMENT_STATUS_OPTIONS } from '../types';
export default function TodayAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_today_appointments();
        setAppointments(res.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      const updated = await update_appointment_status(id, status);
      setAppointments((d) => d.map((x) => (x.id === updated.id ? updated : x)));
      setToast('Status updated successfully');
    } catch (e) { setToast((e as Error).message); }
    setStatusDropdown(null);
  };
  const getStatusClass = (status: AppointmentStatus) => {
    switch (status) {
      case 'scheduled': return 'pill-blue';
      case 'confirmed': return 'pill-green';
      case 'completed': return 'pill-gray';
      case 'cancelled': return 'pill-red';
      case 'no_show': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const columns: Column<Appointment>[] = [
    { key: 'appointment_number', header: 'Appt #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusClass(row.status)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  useEffect(() => {
    const handleClick = () => setStatusDropdown(null);
    if (statusDropdown) document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [statusDropdown]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Today's Appointments</h1>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <div className="empty-state-text">No appointments scheduled for today</div>
          </div>
        ) : (
          <DataTable data={appointments} columns={columns} keyField="id" />
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}