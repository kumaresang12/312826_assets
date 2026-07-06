import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_appeals, create_appeal, update_appeal, get_users } from '../api-client';
import type { AppealResponse, CreateAppealRequest, UpdateAppealRequest, AppealListParams, UserResponse } from '../types';
import { APPEAL_STATUS_OPTIONS, APPROVAL_STATUS_OPTIONS } from '../types';

export default function AppealsPage() {
  const [appeals, setAppeals] = useState<AppealResponse[]>([]);
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AppealListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updatingAppeal, setUpdatingAppeal] = useState<AppealResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateAppealRequest>({
    session_id: '',
    student_id: '',
    reason: ''
  });
  const [updateForm, setUpdateForm] = useState<UpdateAppealRequest>({
    status: 'approved'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadAppeals = async (searchParams = filters) => {
    try {
      setLoading(true);
      const response = await get_appeals(searchParams);
      setAppeals(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_users({ role: 'student' });
      setStudents(response.items);
    } catch (err) {
      console.error('Failed to load students:', err);
    }
  };

  useEffect(() => {
    loadAppeals();
    loadStudents();
  }, []);

  useEffect(() => {
    loadAppeals(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAppeal = await create_appeal(createForm);
      setAppeals(prev => [...prev, newAppeal]);
      setShowCreateModal(false);
      setCreateForm({
        session_id: '',
        student_id: '',
        reason: ''
      });
      setToast('Appeal created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingAppeal) return;
    
    try {
      const updated = await update_appeal(updatingAppeal.id, updateForm);
      setAppeals(prev => prev.map(a => a.id === updated.id ? updated : a));
      setShowUpdateModal(false);
      setUpdatingAppeal(null);
      setUpdateForm({ status: 'approved' });
      setToast('Appeal updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openUpdateModal = (appeal: AppealResponse) => {
    setUpdatingAppeal(appeal);
    setUpdateForm({
      status: appeal.status === 'pending' ? 'approved' : appeal.status as any,
      reviewer_notes: appeal.reviewer_notes
    });
    setShowUpdateModal(true);
  };

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const newStatuses = checked
      ? [...(filters.status || []), status]
      : (filters.status || []).filter(s => s !== status);
    
    setFilters(prev => ({ ...prev, status: newStatuses.length > 0 ? newStatuses as any : undefined }));
  };

  const openEvidenceLink = (url: string) => {
    window.open(url, '_blank');
  };

  const getStatusBadge = (status: string) => (
    <span className={`status-badge status-${status}`}>
      {status}
    </span>
  );

  const columns: Column<AppealResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'session_title', header: 'Session' },
    { key: 'class_name', header: 'Class' },
    { 
      key: 'reason', 
      header: 'Reason',
      render: (value) => (
        <span title={String(value)}>
          {String(value).length > 50 ? `${String(value).substring(0, 50)}...` : String(value)}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          {row.status === 'pending' && (
            <button 
              className="action-btn edit" 
              onClick={() => openUpdateModal(row)}
              title="Review"
            >
              ⚖️
            </button>
          )}
          {row.evidence_url && (
            <button 
              className="action-btn" 
              onClick={() => openEvidenceLink(row.evidence_url!)}
              title="View Evidence"
            >
              🔗
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1>Appeals Management</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Appeal
          </button>
        </div>
      </div>

      <div className="card filters-card">
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Student</label>
              <select 
                className="form-select"
                value={filters.student_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
              >
                <option value="">All Students</option>
                {students.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.full_name || `${student.first_name} ${student.last_name}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Status Filter</label>
              <div className="checkbox-group">
                {APPEAL_STATUS_OPTIONS.map(status => (
                  <div key={status} className="checkbox-item">
                    <input
                      type="checkbox"
                      id={`status-${status}`}
                      checked={(filters.status || []).includes(status as any)}
                      onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                    />
                    <label htmlFor={`status-${status}`}>{status}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={appeals}
          columns={columns}
          loading={loading}
          emptyMessage="No appeals found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Appeal</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Session ID *</label>
                  <input
                    className="form-input"
                    value={createForm.session_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, session_id: e.target.value }))}
                    placeholder="Enter session ID"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.full_name || `${student.first_name} ${student.last_name}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, reason: e.target.value }))}
                    placeholder="Explain why this appeal should be considered..."
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Evidence URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={createForm.evidence_url || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, evidence_url: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Appeal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showUpdateModal && updatingAppeal && (
        <div className="modal-overlay" onClick={() => setShowUpdateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Review Appeal</h2>
              <button className="modal-close" onClick={() => setShowUpdateModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Student</label>
                  <input
                    className="form-input"
                    value={updatingAppeal.student_name || ''}
                    readOnly
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Original Reason</label>
                  <textarea
                    className="form-textarea"
                    value={updatingAppeal.reason}
                    readOnly
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Decision *</label>
                  <select
                    className="form-select"
                    value={updateForm.status}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {APPROVAL_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Reviewer Notes</label>
                  <textarea
                    className="form-textarea"
                    value={updateForm.reviewer_notes || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, reviewer_notes: e.target.value }))}
                    placeholder="Add notes about your decision..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowUpdateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Appeal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}