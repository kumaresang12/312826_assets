import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_assignments, get_technicians, get_requests, create_assignment, start_assignment, complete_assignment } from '../api-client';
import type { AssignmentResponse, AssignmentListParams, AssignmentCreate, AssignmentComplete, TechnicianResponse, RequestResponse, AssignmentStatus } from '../types';
import { ASSIGNMENT_STATUS_OPTIONS } from '../types';

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<AssignmentResponse[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianResponse[]>([]);
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AssignmentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<AssignmentResponse | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<AssignmentCreate>({
    request_id: '',
    technician_id: '',
    scheduled_date: ''
  });
  const [completeForm, setCompleteForm] = useState<AssignmentComplete>({
    actual_hours: 0,
    photo_urls: []
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [assignmentsRes, techniciansRes, requestsRes] = await Promise.all([
        get_assignments(filters),
        get_technicians({ status: 'active' }),
        get_requests({ status: 'approved' })
      ]);
      setAssignments(assignmentsRes.items);
      setTechnicians(techniciansRes.items);
      setRequests(requestsRes.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAssignment = await create_assignment(createForm);
      setAssignments([newAssignment, ...assignments]);
      setShowCreateModal(false);
      setCreateForm({ request_id: '', technician_id: '', scheduled_date: '' });
      setToast('Assignment created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStartAssignment = async (id: string) => {
    try {
      setProcessing(id);
      const updated = await start_assignment(id);
      setAssignments(assignments.map(a => a.id === updated.id ? updated : a));
      setToast('Assignment started');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    try {
      const updated = await complete_assignment(selectedAssignment.id, completeForm);
      setAssignments(assignments.map(a => a.id === updated.id ? updated : a));
      setShowCompleteModal(false);
      setSelectedAssignment(null);
      setCompleteForm({ actual_hours: 0, photo_urls: [] });
      setToast('Assignment completed');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCompleteModal = (assignment: AssignmentResponse) => {
    setSelectedAssignment(assignment);
    setCompleteForm({
      actual_hours: assignment.estimated_hours || 1,
      completion_notes: '',
      photo_urls: []
    });
    setShowCompleteModal(true);
  };

  const columns: Column<AssignmentResponse>[] = [
    { key: 'request_title', header: 'Request' },
    { key: 'technician_name', header: 'Technician' },
    {
      key: 'scheduled_date',
      header: 'Scheduled Date',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'estimated_hours',
      header: 'Est. Hours',
      render: (value) => value ? `${Number(value)}h` : 'N/A'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'completion_notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          {row.status === 'scheduled' && (
            <button 
              className="btn btn-warning" 
              onClick={() => handleStartAssignment(row.id)}
              disabled={processing === row.id}
            >
              {processing === row.id ? 'Starting...' : 'Start Work'}
            </button>
          )}
          {row.status === 'in_progress' && (
            <button 
              className="btn btn-success" 
              onClick={() => openCompleteModal(row)}
            >
              Complete
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assignments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Assignment
        </button>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label className="form-label">Technician</label>
          <select 
            className="form-select"
            value={filters.technician_id || ''}
            onChange={(e) => setFilters({...filters, technician_id: e.target.value || undefined})}
          >
            <option value="">All</option>
            {technicians.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as AssignmentStatus || undefined})}
          >
            <option value="">All</option>
            {ASSIGNMENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input 
            className="form-input"
            type="date"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({...filters, date_from: e.target.value || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input 
            className="form-input"
            type="date"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({...filters, date_to: e.target.value || undefined})}
          />
        </div>
        <button className="btn btn-secondary" onClick={() => loadData()}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="card">
          <div className="card-body loading-skeleton" style={{height: '200px'}}></div>
        </div>
      ) : error ? (
        <div className="card">
          <div className="card-body">
            <p style={{color: 'var(--error-color)'}}>{error}</p>
          </div>
        </div>
      ) : (
        <DataTable data={assignments} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Assignment</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Request *</label>
                    <select 
                      className="form-select"
                      value={createForm.request_id}
                      onChange={(e) => setCreateForm({...createForm, request_id: e.target.value})}
                      required
                    >
                      <option value="">Select request</option>
                      {requests.map(r => (
                        <option key={r.id} value={r.id}>{r.request_number} - {r.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Technician *</label>
                    <select 
                      className="form-select"
                      value={createForm.technician_id}
                      onChange={(e) => setCreateForm({...createForm, technician_id: e.target.value})}
                      required
                    >
                      <option value="">Select technician</option>
                      {technicians.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled Date *</label>
                    <input 
                      className="form-input"
                      type="datetime-local"
                      value={createForm.scheduled_date}
                      onChange={(e) => setCreateForm({...createForm, scheduled_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input 
                      className="form-input"
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={createForm.estimated_hours || ''}
                      onChange={(e) => setCreateForm({...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCompleteModal && selectedAssignment && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Complete Assignment</h3>
            </div>
            <form onSubmit={handleCompleteSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Actual Hours *</label>
                    <input 
                      className="form-input"
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={completeForm.actual_hours}
                      onChange={(e) => setCompleteForm({...completeForm, actual_hours: Number(e.target.value)})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Completion Notes</label>
                    <textarea 
                      className="form-input"
                      rows={3}
                      value={completeForm.completion_notes || ''}
                      onChange={(e) => setCompleteForm({...completeForm, completion_notes: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Photo URLs (JSON array)</label>
                    <textarea 
                      className="form-input"
                      rows={3}
                      placeholder='["https://example.com/photo1.jpg", "https://example.com/photo2.jpg"]'
                      value={JSON.stringify(completeForm.photo_urls)}
                      onChange={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          setCompleteForm({...completeForm, photo_urls: Array.isArray(parsed) ? parsed : []});
                        } catch {
                          // Invalid JSON, keep current state
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCompleteModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Complete Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}