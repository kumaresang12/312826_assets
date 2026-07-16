import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_classes, get_attendance_records, update_attendance_record, export_attendance_csv, export_attendance_pdf } from '../api-client';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import type { ClassResponse, AttendanceListParams, AttendanceResponse, ExportRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AttendancePage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState<'csv' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [exportForm, setExportForm] = useState<ExportRequest>({
    date_from: '',
    date_to: '',
    class_id: '',
    student_id: '',
    status: undefined
  });
  const [showExportModal, setShowExportModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    status: 'present' as 'present' | 'absent' | 'late' | 'excused',
    notes: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      const data = await get_classes();
      setClasses(data.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_attendance_records(params);
      setAttendance(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
    loadAttendance(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = () => {
    loadAttendance(filters);
  };

  const clearFilters = () => {
    setFilters({});
  };

  const handleExportCSV = async () => {
    try {
      setExportLoading('csv');
      const blob = await export_attendance_csv(exportForm);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      setShowExportModal(false);
      setToast('CSV export completed');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setExportLoading(null);
    }
  };

  const handleExportPDF = async () => {
    try {
      setExportLoading('pdf');
      const blob = await export_attendance_pdf(exportForm);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-report.pdf';
      a.click();
      URL.revokeObjectURL(url);
      setShowExportModal(false);
      setToast('PDF export completed');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setExportLoading(null);
    }
  };

  const handleEditRecord = async () => {
    if (!editingRecord) return;
    try {
      const updated = await update_attendance_record(editingRecord.id, editForm);
      setAttendance(attendance.map(a => a.id === editingRecord.id ? updated : a));
      setShowEditModal(false);
      setEditingRecord(null);
      setToast('Attendance record updated');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openEditModal = (record: AttendanceResponse) => {
    setEditingRecord(record);
    setEditForm({
      status: record.status,
      notes: record.notes || ''
    });
    setShowEditModal(true);
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { 
      key: 'attendance_date', 
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'marked_by_name', header: 'Marked By' },
    { 
      key: 'marked_at', 
      header: 'Marked At',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        row.can_edit ? (
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Edit
          </button>
        ) : null
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Reports</h1>
        <p className="page-subtitle">Search and manage attendance records.</p>
      </div>

      {/* Class Cards for Quick Access */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Classes</h2>
          <button 
            onClick={() => navigate('/attendance')}
            className="btn btn-primary"
          >
            Mark Attendance
          </button>
        </div>
        <div className="stats-grid">
          {classes.slice(0, 6).map((cls) => (
            <div 
              key={cls.id} 
              className="stat-card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/attendance/${cls.id}`)}
            >
              <span className="stat-value">{cls.enrollment_count}</span>
              <div className="stat-label">{cls.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: '0.5rem' }}>
                Grade {cls.grade_level} • {cls.teacher_name}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="filters">
        <div className="form-group">
          <label className="form-label">Class</label>
          <select
            className="form-input"
            value={filters.class_id || ''}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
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
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value as 'present' | 'absent' | 'late' | 'excused') || undefined })}
          >
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filters-group">
          <button onClick={handleSearch} className="btn btn-primary">
            Search
          </button>
          <button onClick={clearFilters} className="btn btn-secondary">
            Clear Filters
          </button>
          <button onClick={() => setShowExportModal(true)} className="btn btn-success">
            Export
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="card">
        {error && (
          <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        <DataTable data={attendance} columns={columns} loading={loading} />
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Export Attendance</h2>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Date From *</label>
                <input
                  type="date"
                  className="form-input"
                  value={exportForm.date_from}
                  onChange={(e) => setExportForm({ ...exportForm, date_from: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date To *</label>
                <input
                  type="date"
                  className="form-input"
                  value={exportForm.date_to}
                  onChange={(e) => setExportForm({ ...exportForm, date_to: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Class (Optional)</label>
                <select
                  className="form-input"
                  value={exportForm.class_id || ''}
                  onChange={(e) => setExportForm({ ...exportForm, class_id: e.target.value || undefined })}
                >
                  <option value="">All Classes</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowExportModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={handleExportCSV} 
                className="btn btn-primary"
                disabled={!exportForm.date_from || !exportForm.date_to || exportLoading === 'csv'}
              >
                {exportLoading === 'csv' ? 'Exporting...' : 'Export CSV'}
              </button>
              <button 
                onClick={handleExportPDF} 
                className="btn btn-success"
                disabled={!exportForm.date_from || !exportForm.date_to || exportLoading === 'pdf'}
              >
                {exportLoading === 'pdf' ? 'Exporting...' : 'Export PDF'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingRecord && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance</h2>
            </div>
            <div className="modal-body">
              <p><strong>Student:</strong> {editingRecord.student_name}</p>
              <p><strong>Date:</strong> {editingRecord.attendance_date}</p>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as 'present' | 'absent' | 'late' | 'excused' })}
                >
                  {ATTENDANCE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-input"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  rows={3}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button onClick={handleEditRecord} className="btn btn-primary">
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}