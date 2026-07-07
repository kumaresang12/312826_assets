import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_training_assignments, create_training_assignment, update_training_progress } from '../api-client';
import type { TrainingAssignmentResponse, TrainingAssignmentRequest, TrainingAssignmentListParams, TrainingStatus } from '../types';
import { TRAINING_STATUS_OPTIONS } from '../types';

export default function TrainingAssignmentsPage() {
  const [assignments, setAssignments] = useState<TrainingAssignmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TrainingAssignmentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<TrainingAssignmentResponse | null>(null);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [createForm, setCreateForm] = useState<TrainingAssignmentRequest>({
    employee_id: '',
    module_id: '',
    due_date: null
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadAssignments = async (params: TrainingAssignmentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_training_assignments(params);
      setAssignments(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TrainingAssignmentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_training_assignment(createForm);
      setShowCreateModal(false);
      setCreateForm({
        employee_id: '',
        module_id: '',
        due_date: null
      });
      setToast('Training assignment created successfully');
      loadAssignments(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleProgressClick = (assignment: TrainingAssignmentResponse) => {
    setSelectedAssignment(assignment);
    setProgressPercentage(assignment.progress_percentage);
    setShowProgressModal(true);
  };

  const handleProgressSubmit = async () => {
    if (!selectedAssignment) return;
    
    try {
      const status = progressPercentage >= 100 ? 'COMPLETED' : 'IN_PROGRESS';
      await update_training_progress(selectedAssignment.id, { 
        progress_percentage: progressPercentage,
        status
      });
      setShowProgressModal(false);
      setSelectedAssignment(null);
      setToast('Progress updated successfully');
      loadAssignments(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getStatusClass = (status: TrainingStatus) => {
    switch (status) {
      case 'NOT_STARTED': return 'status-pending';
      case 'IN_PROGRESS': return 'status-in-progress';
      case 'COMPLETED': return 'status-completed';
      default: return 'status-pending';
    }
  };

  const columns: Column<TrainingAssignmentResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'module_title', header: 'Module' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(value as TrainingStatus)}`}>
          {value as string}
        </span>
      )
    },
    { 
      key: 'progress_percentage', 
      header: 'Progress',
      render: (value, row) => (
        <div 
          className="progress-bar" 
          style={{ cursor: 'pointer' }}
          onClick={() => handleProgressClick(row)}
          title="Click to update progress"
        >
          <div className="progress-fill" style={{ width: `${value}%` }}></div>
        </div>
      )
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'No due date'
    },
    { 
      key: 'started_at', 
      header: 'Started',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'Not started'
    },
    { 
      key: 'completed_at', 
      header: 'Completed',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'Not completed'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Training Assignments</h1>
        <p>Manage employee training assignments and progress</p>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label>Employee ID</label>
            <input
              type="text"
              className="form-control"
              placeholder="Employee ID"
              value={filters.employee_id || ''}
              onChange={(e) => handleFilterChange('employee_id', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Module ID</label>
            <input
              type="text"
              className="form-control"
              placeholder="Module ID"
              value={filters.module_id || ''}
              onChange={(e) => handleFilterChange('module_id', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Status</label>
            <select
              className="form-control"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {TRAINING_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label></label>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Assign Training
            </button>
          </div>
        </div>
      </div>

      <DataTable
        data={assignments}
        columns={columns}
        loading={loading}
        emptyMessage="No training assignments found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Assign Training</h2>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Employee ID*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.employee_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, employee_id: e.target.value }))}
                      placeholder="Enter employee ID"
                    />
                  </div>
                  <div className="form-group">
                    <label>Module ID*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.module_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, module_id: e.target.value }))}
                      placeholder="Enter module ID"
                    />
                  </div>
                  <div className="form-group">
                    <label>Due Date</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={createForm.due_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Assign Training
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showProgressModal && selectedAssignment && (
        <div className="modal-overlay" onClick={() => setShowProgressModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Progress</h2>
              <button className="btn btn-secondary" onClick={() => setShowProgressModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Training Module</label>
                <p>{selectedAssignment.module_title} - {selectedAssignment.employee_name}</p>
              </div>
              <div className="form-group">
                <label>Progress Percentage</label>
                <input
                  type="range"
                  className="form-control"
                  min="0"
                  max="100"
                  value={progressPercentage}
                  onChange={(e) => setProgressPercentage(Number(e.target.value))}
                />
                <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                  {progressPercentage}%
                </div>
              </div>
              <div className="progress-bar" style={{ marginTop: '1rem' }}>
                <div className="progress-fill" style={{ width: `${progressPercentage}%` }}></div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowProgressModal(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleProgressSubmit}>
                Update Progress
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