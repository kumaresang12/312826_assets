import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search, Check } from 'lucide-react';
import { getRequest, getAvailableEmployees, assignRequest, updateRequestStatus, addInternalNote } from '../api-client';
import type { RequestWithActivity, EmployeeWithMetrics, Status } from '../types';
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS, ROLE_LABELS } from '../types';

function AssignEmployee() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<RequestWithActivity | null>(null);
  const [employees, setEmployees] = useState<EmployeeWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<Status>('open');
  const [internalNote, setInternalNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  useEffect(() => {
    loadEmployees();
  }, [searchQuery]);

  const loadData = async () => {
    try {
      const reqData = await getRequest(id!);
      setRequest(reqData);
      setNewStatus(reqData.status);
      setSelectedEmployeeId(reqData.assignee_id);
    } catch (error) {
      console.error('Failed to load request:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const data = await getAvailableEmployees(searchQuery || undefined);
      setEmployees(data);
    } catch (error) {
      console.error('Failed to load employees:', error);
    }
  };

  const handleConfirmAssignment = async () => {
    if (!request) return;

    setSubmitting(true);
    try {
      // Update status if changed
      if (newStatus !== request.status) {
        await updateRequestStatus(request.id, { status: newStatus });
      }

      // Assign employee if selected
      if (selectedEmployeeId && selectedEmployeeId !== request.assignee_id) {
        await assignRequest(request.id, { assignee_id: selectedEmployeeId });
      }

      // Add internal note if provided
      if (internalNote.trim()) {
        await addInternalNote(request.id, { content: internalNote });
      }

      navigate('/');
    } catch (error) {
      console.error('Failed to update request:', error);
      alert('Failed to update request');
    } finally {
      setSubmitting(false);
    }
  };

  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (name: string): string => {
    const colors = ['avatar-purple', 'avatar-green', 'avatar-pink', 'avatar-blue'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const formatDateTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) + ' ' + date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatActivityTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }) + ', ' + date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <div className="main-header-breadcrumb">
            <Link to="/" style={{ textDecoration: 'none', color: 'var(--color-text-light)' }}>
              Requests
            </Link>
            <span>/</span>
            <strong>Loading...</strong>
          </div>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Loading...
        </div>
      </>
    );
  }

  if (!request) {
    return (
      <>
        <header className="main-header">
          <div className="main-header-breadcrumb">
            <Link to="/" style={{ textDecoration: 'none', color: 'var(--color-text-light)' }}>
              Requests
            </Link>
            <span>/</span>
            <strong>Not Found</strong>
          </div>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Request not found
        </div>
      </>
    );
  }

  const slaDeadline = new Date(request.sla_deadline);
  const slaResponse = new Date(request.sla_response_deadline);
  const now = new Date();
  const hoursRemaining = Math.max(0, Math.floor((slaDeadline.getTime() - now.getTime()) / (1000 * 60 * 60)));

  return (
    <>
      <header className="main-header">
        <div className="main-header-breadcrumb">
          <Link to="/" style={{ textDecoration: 'none', color: 'var(--color-text-light)' }}>
            Requests
          </Link>
          <span>/</span>
          <strong>{request.ticket_id} — Assign Employee</strong>
        </div>
      </header>

      <div className="assign-panel">
        {/* Left: Ticket Details */}
        <div className="assign-details">
          {/* Priority stripe at top */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '6px',
              background: request.priority === 'critical' ? 'var(--color-critical)' :
                request.priority === 'high' ? 'var(--color-high)' :
                  request.priority === 'medium' ? 'var(--color-medium)' :
                    'var(--color-low)',
            }}
          />

          <div className="ticket-header" style={{ marginTop: 'var(--spacing-md)' }}>
            <span className="ticket-id">{request.ticket_id}</span>
            <span className={`badge badge-${request.priority}`}>
              {PRIORITY_LABELS[request.priority]}
            </span>
            <span className={`badge badge-${request.status.replace('_', '-')}`}>
              {STATUS_LABELS[request.status]}
            </span>
          </div>

          <h2 className="ticket-title">{request.title}</h2>

          <div className="ticket-meta">
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">Reported by</span>
              <span className="ticket-meta-value">{request.reporter_name}</span>
            </div>
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">Category</span>
              <span className="ticket-meta-value">{CATEGORY_LABELS[request.category]}</span>
            </div>
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">Created</span>
              <span className="ticket-meta-value">{formatDateTime(request.created_at)}</span>
            </div>
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">SLA deadline</span>
              <span className="ticket-meta-value" style={{ color: 'var(--color-critical)' }}>
                {formatDateTime(request.sla_deadline)}
              </span>
            </div>
            {request.affected_service && (
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Affected service</span>
                <span className="ticket-meta-value">{request.affected_service}</span>
              </div>
            )}
            {request.location && (
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Location</span>
                <span className="ticket-meta-value">{request.location}</span>
              </div>
            )}
          </div>

          <div className="ticket-description">
            <div className="ticket-description-title">Description</div>
            <div className="ticket-description-text">{request.description}</div>
          </div>

          {/* Update status */}
          <div style={{ marginBottom: 'var(--spacing-xl)' }}>
            <label className="form-label">Update status</label>
            <select
              className="form-input form-select"
              style={{ width: '240px' }}
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as Status)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Internal note */}
          <div style={{ marginBottom: 'var(--spacing-xl)' }}>
            <label className="form-label">Internal note</label>
            <textarea
              className="form-input form-textarea"
              placeholder="Add a note visible only to the team…"
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              style={{ height: '80px' }}
            />
          </div>

          {/* Activity log */}
          <div className="ticket-section-title">Activity</div>
          <div
            style={{
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--spacing-md)',
              maxHeight: '200px',
              overflowY: 'auto',
            }}
          >
            <div className="activity-list">
              {request.activities.map((activity) => (
                <div key={activity.id} className="activity-item">
                  <div className="activity-text">{activity.description}</div>
                  <div className="activity-time">{formatActivityTime(activity.created_at)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Employee Assignment */}
        <div className="assign-sidebar">
          <div className="employee-list-title">Assign Employee</div>

          {/* Search */}
          <div className="search-input" style={{ marginBottom: 'var(--spacing-lg)', width: '100%' }}>
            <Search className="icon-sm" style={{ color: 'var(--color-text-light)' }} />
            <input
              type="text"
              placeholder="🔍 Search by name or skill…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Employee list */}
          <div className="employee-list">
            {employees.map((emp) => {
              const isAssigned = emp.id === selectedEmployeeId;
              const isOnLeave = emp.availability === 'on_leave' || emp.availability === 'unavailable';

              return (
                <div
                  key={emp.id}
                  className={`employee-card ${isAssigned ? 'assigned' : ''}`}
                  style={{ opacity: isOnLeave ? 0.7 : 1 }}
                >
                  <div className={`employee-card-avatar ${getAvatarColor(emp.name)}`}>
                    {getInitials(emp.name)}
                  </div>
                  <div className="employee-card-info">
                    <div className="employee-card-name">{emp.name}</div>
                    <div className="employee-card-role">
                      {emp.specialization} · {ROLE_LABELS[emp.role].replace(' Engineer', '')}
                    </div>
                    <div className="employee-card-stats">
                      {isOnLeave && emp.leave_end ? (
                        `On leave until ${new Date(emp.leave_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                      ) : (
                        `${emp.active_tickets} active tickets · Avg resolve: ${emp.avg_resolve_time_hours}h`
                      )}
                    </div>
                  </div>
                  <div className="employee-card-action">
                    {isAssigned ? (
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Check className="icon-sm" /> Assigned
                      </button>
                    ) : isOnLeave ? (
                      <button className="btn btn-secondary btn-sm" disabled>
                        Unavailable
                      </button>
                    ) : (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedEmployeeId(emp.id)}
                      >
                        Assign
                      </button>
                    )}
                    <span className={`availability-badge ${emp.availability.replace('_', '-')}`}>
                      {emp.availability === 'available' ? 'Available' :
                        emp.availability === 'busy' ? 'Busy' :
                          emp.availability === 'on_leave' ? 'On leave' : 'Unavailable'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* SLA Reminder */}
          {request.priority === 'critical' && (
            <div className="sla-reminder">
              <div className="sla-reminder-title">SLA reminder</div>
              <div className="sla-reminder-text">
                This is a Critical ticket. Response required by {
                  slaResponse.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
                } today.
                <br />
                Resolution deadline: {
                  slaDeadline.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
                } — {hoursRemaining} hours remaining.
              </div>
            </div>
          )}

          {/* Override due date */}
          <div style={{ marginTop: 'var(--spacing-lg)' }}>
            <label className="form-label">
              Override due date <span style={{ color: 'var(--color-text-light)' }}>(optional)</span>
            </label>
            <input
              type="text"
              className="form-input"
              defaultValue={formatDateTime(request.sla_deadline)}
              style={{ width: '260px' }}
            />
          </div>

          {/* Action buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 'var(--spacing-xl)',
              paddingTop: 'var(--spacing-lg)',
              borderTop: '1px solid var(--color-border)',
            }}
          >
            <Link to="/" className="btn btn-secondary">Cancel</Link>
            <button
              className="btn btn-primary"
              onClick={handleConfirmAssignment}
              disabled={submitting}
            >
              {submitting ? 'Saving...' : 'Confirm assignment'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default AssignEmployee;
