import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search, Check, AlertTriangle } from 'lucide-react';
import { getRequest, getEmployees, assignRequest, updateRequestStatus, addNote } from '../api-client';
import type { Request, Employee, RequestStatus } from '../types';

function getAvatarColor(name: string): string {
  const colors = ['avatar-indigo', 'avatar-green', 'avatar-pink', 'avatar-orange', 'avatar-blue'];
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
}

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return parts[0][0] + parts[1][0];
  }
  return name.substring(0, 2).toUpperCase();
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatActivityTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function AssignEmployee() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<Request | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<RequestStatus>('open');
  const [note, setNote] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!requestId) return;
      setLoading(true);
      try {
        const [req, emps] = await Promise.all([
          getRequest(requestId),
          getEmployees(),
        ]);
        setRequest(req);
        setEmployees(emps.items);
        setSelectedEmployee(req.assignee_id);
        setNewStatus(req.status);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [requestId]);

  const filteredEmployees = employees.filter((emp) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      emp.name.toLowerCase().includes(query) ||
      emp.specialty.toLowerCase().includes(query) ||
      emp.skills.some((s) => s.toLowerCase().includes(query))
    );
  });

  const handleAssign = async () => {
    if (!requestId || !selectedEmployee) return;
    setSaving(true);
    try {
      // Assign employee
      await assignRequest(requestId, selectedEmployee);
      
      // Update status if changed
      if (newStatus !== request?.status) {
        await updateRequestStatus(requestId, newStatus);
      }

      // Add note if provided
      if (note.trim()) {
        await addNote(requestId, note.trim());
      }

      navigate('/');
    } catch (error) {
      console.error('Failed to update request:', error);
      alert('Failed to update request. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <p>Request not found</p>
          <Link to="/" className="btn btn-primary mt-4">Back to Requests</Link>
        </div>
      </div>
    );
  }

  const slaDeadline = new Date(request.sla_deadline);
  const now = new Date();
  const hoursRemaining = Math.max(0, Math.round((slaDeadline.getTime() - now.getTime()) / (1000 * 60 * 60)));

  return (
    <div className="main-content">
      {/* Header */}
      <header className="page-header">
        <div className="page-header-breadcrumb">
          <Link to="/">Requests</Link>
          <span className="separator">/</span>
          <span className="current">#{request.id} — Assign Employee</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="assign-panel">
        {/* Request Details */}
        <div className="request-details">
          <div className="request-header">
            <span className="request-id-badge">#{request.id}</span>
            <span className={`badge badge-${request.priority}`}>
              {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
            </span>
            <span className={`badge badge-${request.status.replace('_', '-')}`}>
              {request.status === 'in_progress' ? 'In Progress' : 
               request.status.charAt(0).toUpperCase() + request.status.slice(1)}
            </span>
          </div>

          <h2 className="request-title-large">{request.title}</h2>

          <div className="request-info-grid">
            <div className="request-info-item">
              <span className="request-info-label">Reported by</span>
              <span className="request-info-value">{request.reporter.name}</span>
            </div>
            <div className="request-info-item">
              <span className="request-info-label">Category</span>
              <span className="request-info-value">{request.category_name}</span>
            </div>
            <div className="request-info-item">
              <span className="request-info-label">Created</span>
              <span className="request-info-value">{formatDateTime(request.created_at)}</span>
            </div>
            <div className="request-info-item">
              <span className="request-info-label">SLA deadline</span>
              <span className="request-info-value">{formatDateTime(request.sla_deadline)}</span>
            </div>
            {request.affected_service && (
              <div className="request-info-item">
                <span className="request-info-label">Affected service</span>
                <span className="request-info-value">{request.affected_service}</span>
              </div>
            )}
            {request.location && (
              <div className="request-info-item">
                <span className="request-info-label">Location</span>
                <span className="request-info-value">{request.location}</span>
              </div>
            )}
          </div>

          <div className="request-description">
            <p className="request-description-label">Description</p>
            <p className="request-description-text">{request.description}</p>
          </div>

          {/* Update Status */}
          <div className="form-group mt-4">
            <label className="form-label">Update status</label>
            <select
              className="form-select"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as RequestStatus)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Internal Note */}
          <div className="form-group">
            <label className="form-label">Internal note</label>
            <textarea
              className="form-textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note visible only to the team…"
              rows={3}
            />
          </div>

          {/* Activity Timeline */}
          {request.activity_log.length > 0 && (
            <div className="activity-section">
              <h3 className="activity-title">Activity</h3>
              {request.activity_log.map((activity) => (
                <div key={activity.id} className="activity-item">
                  <div className="activity-dot" />
                  <div className="activity-content">
                    <p className="activity-text">{activity.description}</p>
                    <p className="activity-time">{formatActivityTime(activity.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Employee Panel */}
        <div className="employee-panel">
          <div className="employee-panel-header">
            <h3 className="employee-panel-title">Assign Employee</h3>
            <div className="employee-search">
              <Search size={14} className="search-icon" />
              <input
                type="text"
                placeholder="🔍 Search by name or skill…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="employee-list">
            {filteredEmployees.map((emp) => (
              <div 
                key={emp.id}
                className="employee-card"
                onClick={() => emp.availability !== 'on_leave' && setSelectedEmployee(emp.id)}
                style={{ cursor: emp.availability === 'on_leave' ? 'not-allowed' : 'pointer' }}
              >
                <div className={`avatar avatar-lg ${getAvatarColor(emp.name)}`}>
                  {getInitials(emp.name)}
                </div>
                <div className="employee-card-info">
                  <div className="employee-card-name">{emp.name}</div>
                  <div className="employee-card-role">
                    {emp.specialty} · {emp.role}
                  </div>
                  <div className="employee-card-stats">
                    {emp.availability === 'on_leave' ? (
                      `On leave until ${emp.leave_end_date ? new Date(emp.leave_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD'}`
                    ) : (
                      `${emp.stats.active_tickets} active tickets · Avg resolve: ${emp.stats.avg_resolve_time_hours}h`
                    )}
                  </div>
                </div>
                <div className="employee-card-action">
                  {selectedEmployee === emp.id ? (
                    <span className="assigned-badge">
                      <Check size={14} /> Assigned
                    </span>
                  ) : emp.availability !== 'on_leave' && (
                    <button 
                      className="btn btn-sm btn-secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEmployee(emp.id);
                      }}
                    >
                      Assign
                    </button>
                  )}
                  <span className={`availability-badge ${emp.availability.replace('_', '-')}`}>
                    {emp.availability === 'on_leave' ? 'Unavailable' : 
                     emp.availability.charAt(0).toUpperCase() + emp.availability.slice(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* SLA Reminder */}
          {request.priority === 'critical' && (
            <div className="sla-reminder">
              <div className="sla-reminder-title">
                <AlertTriangle size={16} /> SLA reminder
              </div>
              <p className="sla-reminder-text">
                This is a <strong>Critical</strong> ticket. Response required by{' '}
                {formatDateTime(request.sla_deadline)}.
              </p>
              <p className="sla-reminder-text">
                Resolution deadline: {formatDateTime(request.sla_deadline)} — {hoursRemaining} hours remaining.
              </p>
            </div>
          )}

          {/* Override Section */}
          <div className="override-section">
            <label className="override-label">Override due date (optional)</label>
            <input
              type="datetime-local"
              className="form-input"
              defaultValue={request.sla_deadline.slice(0, 16)}
            />
          </div>

          {/* Footer */}
          <div className="employee-panel-footer">
            <Link to="/" className="btn btn-secondary" style={{ flex: 1 }}>Cancel</Link>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={!selectedEmployee || saving}
              onClick={handleAssign}
            >
              {saving ? 'Saving...' : 'Confirm assignment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
