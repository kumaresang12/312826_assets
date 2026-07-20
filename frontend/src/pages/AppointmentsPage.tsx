import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_appointments, get_doctors } from '../api-client';
import DataTable from '../components/DataTable';
import type { Appointment, AppointmentListParams, Doctor } from '../types';
import { APPOINTMENT_STATUS_OPTIONS } from '../types';

interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AppointmentListParams>({
    page: 1,
    page_size: 20
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const statusParam = searchParams.get('status');
    if (statusParam && APPOINTMENT_STATUS_OPTIONS.includes(statusParam as any)) {
      setFilters(prev => ({ ...prev, doctor_id: undefined })); // Reset other filters when coming from dashboard
    }
    loadAppointments();
    loadDoctors();
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [filters]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await get_appointments(filters);
      setAppointments(data.items);
      setTotalPages(data.total_pages);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDoctors = async () => {
    try {
      const data = await get_doctors();
      setDoctors(data);
    } catch (error) {
      console.error('Failed to load doctors:', error);
    }
  };

  const handleRefresh = () => {
    loadAppointments();
  };

  const handleExport = async () => {
    try {
      const data = await get_appointments({ ...filters, page_size: 1000 });
      const csv = [
        'Patient Name,Department,Doctor,Date,Time,Status,Created',
        ...data.items.map(apt => 
          `"${apt.patient_first_name} ${apt.patient_last_name}",${apt.department_name},${apt.doctor_name},${apt.appointment_date},${apt.appointment_time},${apt.status},${apt.created_at}`
        )
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'appointments.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getStatusPill = (status: string) => {
    const statusClass = `status-${status.toLowerCase()}`;
    return <span className={`status-pill ${statusClass}`}>{status}</span>;
  };

  const columns: Column<Appointment>[] = [
    {
      key: 'patient_first_name',
      header: 'First Name',
      render: (_: Appointment[keyof Appointment], row: Appointment) => (
        <span 
          className="link" 
          onClick={() => navigate(`/appointments/${row.id}`)}
        >
          {row.patient_first_name}
        </span>
      )
    },
    { key: 'patient_last_name', header: 'Last Name' },
    { key: 'department_name', header: 'Department' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    {
      key: 'status',
      header: 'Status',
      render: (value: Appointment[keyof Appointment]) => getStatusPill(String(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value: Appointment[keyof Appointment]) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: Appointment[keyof Appointment], row: Appointment) => (
        <button
          onClick={() => navigate(`/appointments/${row.id}`)}
          className="btn btn-secondary btn-sm"
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <p className="page-description">Confirmed appointments schedule</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
          <div className="actions">
            <button onClick={handleRefresh} className="btn btn-secondary btn-sm">
              Refresh
            </button>
            <button onClick={handleExport} className="btn btn-secondary btn-sm">
              Export
            </button>
          </div>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Doctor</label>
              <select
                className="select"
                value={filters.doctor_id || ''}
                onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value || undefined })}
              >
                <option value="">All</option>
                {doctors.map(doctor => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.first_name} {doctor.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">From Date</label>
              <input
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">To Date</label>
              <input
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Appointments ({appointments.length})</h2>
        </div>
        <div className="card-content">
          <DataTable
            data={appointments}
            columns={columns}
            loading={loading}
            emptyMessage="No appointments scheduled"
          />
          
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem', gap: '0.5rem' }}>
              <button
                onClick={() => setFilters({ ...filters, page: Math.max(1, (filters.page || 1) - 1) })}
                disabled={filters.page === 1}
                className="btn btn-secondary btn-sm"
              >
                Previous
              </button>
              <span style={{ padding: '0.5rem 1rem' }}>
                Page {filters.page || 1} of {totalPages}
              </span>
              <button
                onClick={() => setFilters({ ...filters, page: Math.min(totalPages, (filters.page || 1) + 1) })}
                disabled={filters.page === totalPages}
                className="btn btn-secondary btn-sm"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast error">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}