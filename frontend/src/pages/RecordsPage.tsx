import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_records, create_attendance_record, get_classes } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AttendanceRecordResponse, AttendanceRecordListParams, AttendanceRecordCreateRequest, ClassResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';

export default function RecordsPage() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceRecordListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<AttendanceRecordCreateRequest>({
    class_id: '',
    date: new Date().toISOString().split('T')[0]
  });
  const navigate = useNavigate();

  const loadRecords = async (params: AttendanceRecordListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_attendance_records(params);
      setRecords(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  useEffect(() => {
    loadRecords(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_attendance_record(createForm);
      setToast('Attendance record created successfully');
      setShowCreateModal(false);
      setCreateForm({
        class_id: '',
        date: new Date().toISOString().split('T')[0]
      });
      loadRecords(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.id === classId);
    return cls ? cls.name : 'Unknown Class';
  };

  const columns: Column<AttendanceRecordResponse>[] = [
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'class_id',
      header: 'Class',
      render: (value) => getClassName(String(value))
    },
    {
      key: 'attendance_details',
      header: 'Total Students',
      render: (value) => Array.isArray(value) ? value.length : 0
    },
    {
      key: 'attendance_details',
      header: 'Marked',
      render: (value) => {
        if (!Array.isArray(value)) return 0;
        return value.filter(detail => detail.status !== 'not_marked').length;
      }
    },
    {
      key: 'submitted',
      header: 'Status',
      render: (value) => (
        <span className={`pill ${value ? 'pill-present' : 'pill-not-marked'}`}>
          {value ? 'Submitted' : 'Draft'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/attendance/records/${row.id}`)}
          >
            View Details
          </button>
          {!row.submitted && (
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => navigate(`/attendance/mark?record_id=${row.id}`)}
            >
              Mark Attendance
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
        <p className="page-subtitle">View and manage attendance records</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            onChange={(e) => {
              const class_id = e.target.value;
              setFilters(prev => ({ ...prev, class_id: class_id || undefined }));
            }}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => {
              const date_from = e.target.value;
              setFilters(prev => ({ ...prev, date_from: date_from || undefined }));
            }}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => {
              const date_to = e.target.value;
              setFilters(prev => ({ ...prev, date_to: date_to || undefined }));
            }}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            onChange={(e) => {
              const status = e.target.value as any;
              setFilters(prev => ({ ...prev, status: status || undefined }));
            }}
          >
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Record
          </button>
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          Error: {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <DataTable
        data={records}
        columns={columns}
        loading={loading}
        emptyMessage="No attendance records found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Attendance Record</h3>
            </div>
            <form onSubmit={handleCreateRecord}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Class *</label>
                  <select
                    className="form-select"
                    value={createForm.class_id}
                    onChange={(e) => setCreateForm({ ...createForm, class_id: e.target.value })}
                    required
                  >
                    <option value="">Select a class</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}