import { useState, useEffect } from 'react';
import { get_enrollments, update_enrollment } from '../api-client';
import type { EnrollmentResponse, EnrollmentsListParams, EnrollmentUpdateRequest } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<EnrollmentResponse | null>(null);
  const [filters, setFilters] = useState<EnrollmentsListParams>({});

  const [editForm, setEditForm] = useState<EnrollmentUpdateRequest | null>(null);

  useEffect(() => {
    loadEnrollments();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadEnrollments = async () => {
    setLoading(true);
    try {
      const response = await get_enrollments(filters);
      setEnrollments(response.enrollments);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnrollment || !editForm) return;
    
    try {
      const updatedEnrollment = await update_enrollment(editingEnrollment.id, editForm);
      setEnrollments(enrollments.map(e => e.id === updatedEnrollment.id ? updatedEnrollment : e));
      setShowEditModal(false);
      setEditingEnrollment(null);
      setEditForm(null);
      setToast('Enrollment updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (enrollment: EnrollmentResponse) => {
    setEditingEnrollment(enrollment);
    setEditForm({
      status: enrollment.status,
      progress: enrollment.progress
    });
    setShowEditModal(true);
  };

  const columns: Column<EnrollmentResponse>[] = [
    { 
      key: 'course', 
      header: 'Course',
      render: (_, row) => String(row.course?.title || 'N/A')
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { 
      key: 'progress', 
      header: 'Progress',
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="progress-bar" style={{ width: '100px' }}>
            <div 
              className="progress-fill" 
              style={{ width: `${value}%` }}
            ></div>
          </div>
          <span>{value}%</span>
        </div>
      )
    },
    { 
      key: 'enrolled_at', 
      header: 'Enrolled',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All statuses</option>
            {ENROLLMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={enrollments} columns={columns} onRowClick={openEditModal} />
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Update Enrollment Progress</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {ENROLLMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="100"
                  value={editForm.progress}
                  onChange={(e) => setEditForm({ ...editForm, progress: Number(e.target.value) })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Progress
                </button>
              </div>
            </form>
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