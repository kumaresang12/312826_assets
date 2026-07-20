import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_appointment_requests, get_departments, get_doctors } from '../api-client';
import DataTable from '../components/DataTable';
import type { AppointmentRequest, AppointmentRequestListParams, Department, Doctor } from '../types';
import { APPOINTMENT_REQUEST_STATUS_OPTIONS } from '../types';

interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

export default function AppointmentRequestsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState<AppointmentRequest[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AppointmentRequestListParams>({
    status: searchParams.get('status') || undefined,
    page: 1,
    page_size: 20
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
    loadDepartments();
    loadDoctors();
  }, []);

  useEffect(() => {
    loadRequests();
  }, [filters]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await get_appointment_requests(filters);
      setRequests(data.items);
      setTotalPages(data.total_pages);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await get_departments();
      setDepartments(data);
    } catch (error) {
      console.error('Failed to load departments:', error);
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
    loadRequests();
  };

  const handleExport = async () => {
    try {
      const data = await get_appointment_requests({ ...filters, page_size: 1000 });
      const csv = [
        'Reference ID,Patient Name,Department,Doctor,Date,Time,Status,Created',
        ...data.items.map(req => 
          `${req.reference_id},"${req.patient_first_name} ${req.patient_last_name}",${req.department_name},${req.doctor_name},${req.requested_date},${req.requested_time},${req.status},${req.created_at}`
        )
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'appointment-requests.csv';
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

  const columns: Column<AppointmentRequest>[] = [
    {
      key: 'reference_id',
      header: 'Reference ID',
      render: (value: AppointmentRequest[keyof AppointmentRequest], row: AppointmentRequest) => (
        <span 
          className="link" 
          onClick={() => navigate(`/appointment-requests/${row.id}`)}
        >
          {String(value)}
        </span>
      )
    },
    { key: 'patient_first_name', header: 'First Name' },
    { key: 'patient_last_name', header: 'Last Name' },
    { key: 'department_name', header: 'Department' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'requested_date', header: 'Date' },
    { key: 'requested_time', header: 'Time' },
    {
      key: 'status',
      header: 'Status',
      render: (value: AppointmentRequest[keyof AppointmentRequest]) => getStatusPill(String(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value: AppointmentRequest[keyof AppointmentRequest]) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: AppointmentRequest[keyof AppointmentRequest], row: AppointmentRequest) => (
        <button
          onClick={() => navigate(`/appointment-requests/${row.id}`)}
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
        <h1 className="page-title">Appointment Requests</h1>
        <p className="page-description">Manage patient appointment requests</p>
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
            <button onClick={() => navigate('/book-appointment')} className="btn btn-primary">
              +New Request
            </button>
          </div>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
              >
                <option value="">All</option>
                {APPOINTMENT_REQUEST_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Department</label>
              <select
                className="select"
                value={filters.department_id || ''}
                onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}
              >
                <option value="">All</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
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
          <h2 className="card-title">Requests ({requests.length})</h2>
        </div>
        <div className="card-content">
          <DataTable
            data={requests}
            columns={columns}
            loading={loading}
            emptyMessage="No appointment requests found"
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