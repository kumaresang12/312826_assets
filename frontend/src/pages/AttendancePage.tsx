import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_attendance_records, create_attendance_record, update_attendance_record, get_employees } from '../api-client';
import type { 
  AttendanceResponse, 
  AttendanceListParams, 
  CreateAttendanceInput,
  EmployeeResponse,
  PunchType,
  AttendanceStatus,
  UpdateAttendanceInput
} from '../types';
import { PUNCH_TYPE_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';

function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<CreateAttendanceInput>({
    employee_id: '',
    punch_type: 'clock_in',
    punch_time: new Date().toISOString().slice(0, 16),
    location_lat: null,
    location_lng: null,
    notes: ''
  });
  const [updateForm, setUpdateForm] = useState<UpdateAttendanceInput>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadRecords = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_attendance_records(params);
      setRecords(response.records);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await get_employees({ page_size: 1000 });
      setEmployees(response.employees);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadRecords(filters);
  }, [filters]);

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleFilterChange = (key: keyof AttendanceListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        const updated = await update_attendance_record(editingRecord.id, updateForm);
        setRecords(prev => prev.map(rec => rec.id === updated.id ? updated : rec));
        setToast('Attendance record updated successfully');
      } else {
        const created = await create_attendance_record(form);
        setRecords(prev => [created, ...prev]);
        setToast('Attendance record created successfully');
      }
      setShowModal(false);
      setEditingRecord(null);
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (record: AttendanceResponse) => {
    setEditingRecord(record);
    setUpdateForm({
      punch_time: record.punch_time,
      notes: record.notes || '',
      approval_reason: record.approval_reason || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      employee_id: '',
      punch_type: 'clock_in',
      punch_time: new Date().toISOString().slice(0, 16),
      location_lat: null,
      location_lng: null,
      notes: ''
    });
    setUpdateForm({});
  };

  const getStatusPill = (status: AttendanceStatus) => {
    const colors: Record<AttendanceStatus, string> = {
      present: 'pill-green',
      late: 'pill-yellow',
      early_departure: 'pill-orange',
      absent: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString();
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { 
      key: 'punch_type', 
      header: 'Punch Type',
      render: (value) => String(value).replace('_', ' ')
    },
    { 
      key: 'punch_time', 
      header: 'Punch Time',
      render: (value) => formatDateTime(String(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(value as AttendanceStatus)
    },
    { 
      key: 'hours_worked', 
      header: 'Hours Worked',
      render: (value) => value ? Number(value).toFixed(2) : '-'
    },
    { 
      key: 'overtime_hours', 
      header: 'Overtime Hours',
      render: (value) => value ? Number(value).toFixed(2) : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <p className="page-subtitle">Track employee attendance and time records</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Attendance Records</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" onClick={() => loadRecords(filters)}>
                Refresh
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => { resetForm(); setShowModal(true); }}
              >
                + Clock In/Out
              </button>
            </div>
          </div>
        </div>

        <div className="card-content">
          <div className="filters-row">
            <div className="filter-group">
              <label className="filter-label">Employee</label>
              <select
                className="form-select"
                value={filters.employee_id || ''}
                onChange={(e) => handleFilterChange('employee_id', e.target.value)}
              >
                <option value="">All Employees</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status?.[0] || ''}
                onChange={(e) => handleFilterChange('status', e.target.value ? [e.target.value as AttendanceStatus] : [])}
              >
                <option value="">All Statuses</option>
                {ATTENDANCE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={records}
            columns={columns}
            loading={loading}
            emptyMessage="No attendance records found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRecord ? 'Edit Attendance Record' : 'Clock In/Out'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => { setShowModal(false); setEditingRecord(null); }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingRecord ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Employee *</label>
                      <select
                        className="form-select"
                        required
                        value={form.employee_id}
                        onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
                      >
                        <option value="">Select Employee</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Punch Type *</label>
                      <select
                        className="form-select"
                        required
                        value={form.punch_type}
                        onChange={(e) => setForm(prev => ({ ...prev, punch_type: e.target.value as PunchType }))}
                      >
                        {PUNCH_TYPE_OPTIONS.map(type => (
                          <option key={type} value={type}>{type.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Punch Time *</label>
                      <input
                        type="datetime-local"
                        className="form-input"
                        required
                        value={form.punch_time}
                        onChange={(e) => setForm(prev => ({ ...prev, punch_time: e.target.value }))}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea
                        className="form-textarea"
                        value={form.notes || ''}
                        onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Punch Time</label>
                      <input
                        type="datetime-local"
                        className="form-input"
                        value={updateForm.punch_time ? new Date(updateForm.punch_time).toISOString().slice(0, 16) : ''}
                        onChange={(e) => setUpdateForm(prev => ({ ...prev, punch_time: e.target.value ? new Date(e.target.value).toISOString() : undefined }))}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea
                        className="form-textarea"
                        value={updateForm.notes || ''}
                        onChange={(e) => setUpdateForm(prev => ({ ...prev, notes: e.target.value }))}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Approval Reason</label>
                      <textarea
                        className="form-textarea"
                        value={updateForm.approval_reason || ''}
                        onChange={(e) => setUpdateForm(prev => ({ ...prev, approval_reason: e.target.value }))}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingRecord(null); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingRecord ? 'Update' : 'Create'} Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default AttendancePage;