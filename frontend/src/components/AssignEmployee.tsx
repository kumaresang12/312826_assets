import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search, Check } from 'lucide-react';
import { getTicket, getTicketActivity, getEmployees, updateTicket, addTicketNote } from '../api-client';
import type { TicketWithDetails, Activity, EmployeeWithStats, TicketStatus } from '../types';

export default function AssignEmployee() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketWithDetails | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [selectedStatus, setSelectedStatus] = useState<TicketStatus>('Open');
  const [internalNote, setInternalNote] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!ticketId) return;

    const decodedId = decodeURIComponent(ticketId);
    
    Promise.all([
      getTicket(decodedId),
      getTicketActivity(decodedId),
      getEmployees(),
    ]).then(([ticketData, activityData, employeesData]) => {
      setTicket(ticketData);
      setActivities(activityData);
      setEmployees(employeesData);
      setSelectedStatus(ticketData.status);
      setSelectedEmployee(ticketData.assignee_id);
      setLoading(false);
    }).catch(err => {
      setError(err.message);
      setLoading(false);
    });
  }, [ticketId]);

  const filteredEmployees = employees.filter(emp => {
    if (!employeeSearch) return true;
    const search = employeeSearch.toLowerCase();
    return (
      emp.name.toLowerCase().includes(search) ||
      emp.role.specialty.toLowerCase().includes(search) ||
      emp.skills.some(skill => skill.toLowerCase().includes(search))
    );
  });

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const day = date.getDate();
    const year = date.getFullYear();
    const hours = date.getHours();
    const mins = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${month} ${day}, ${year} ${displayHours}:${mins} ${ampm}`;
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const day = date.getDate();
    const hours = date.getHours();
    const mins = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${month} ${day}, ${displayHours}:${mins} ${ampm}`;
  };

  const getAvailabilityClass = (status: string) => {
    switch (status) {
      case 'Available': return 'availability-available';
      case 'Busy': return 'availability-busy';
      case 'On leave': return 'availability-on-leave';
      default: return 'availability-unavailable';
    }
  };

  const handleConfirm = async () => {
    if (!ticket || !ticketId) return;

    setSubmitting(true);
    const decodedId = decodeURIComponent(ticketId);

    try {
      // Update ticket
      await updateTicket(decodedId, {
        status: selectedStatus,
        assignee_id: selectedEmployee,
      });

      // Add note if provided
      if (internalNote.trim()) {
        await addTicketNote(decodedId, {
          content: internalNote.trim(),
          actor_name: 'Admin',
        });
      }

      navigate('/');
    } catch (err) {
      console.error('Failed to update ticket:', err);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <div className="main-header-breadcrumb">
            <Link to="/">Requests</Link>
            <span>/</span>
            <strong>Loading...</strong>
          </div>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p>Loading ticket details...</p>
        </div>
      </>
    );
  }

  if (error || !ticket) {
    return (
      <>
        <header className="main-header">
          <div className="main-header-breadcrumb">
            <Link to="/">Requests</Link>
            <span>/</span>
            <strong>Error</strong>
          </div>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p className="text-danger">Error: {error || 'Ticket not found'}</p>
          <Link to="/" className="btn btn-secondary mt-md">Back to Requests</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="main-header">
        <div className="main-header-breadcrumb">
          <Link to="/">Requests</Link>
          <span>/</span>
          <strong>{ticket.id} — Assign Employee</strong>
        </div>
      </header>

      <div className="assign-page">
        {/* Main Content */}
        <div className="assign-main">
          {/* Ticket Header */}
          <div className="ticket-detail-header">
            <span className="ticket-detail-id">{ticket.id}</span>
            <span className={`badge badge-${ticket.priority.toLowerCase()}`}>
              {ticket.priority}
            </span>
            <span className={`badge badge-${ticket.status.toLowerCase().replace(' ', '-')}`}>
              {ticket.status}
            </span>
          </div>

          <h1 className="ticket-detail-title">{ticket.title}</h1>

          {/* Metadata Grid */}
          <div className="ticket-meta-grid">
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">Reported by</span>
              <span className="ticket-meta-value">{ticket.reported_by_name}</span>
            </div>
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">Category</span>
              <span className="ticket-meta-value">{ticket.category_name}</span>
            </div>
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">Created</span>
              <span className="ticket-meta-value">{formatDateTime(ticket.created_at)}</span>
            </div>
            <div className="ticket-meta-item">
              <span className="ticket-meta-label">SLA deadline</span>
              <span className="ticket-meta-value">{formatDateTime(ticket.sla_deadline)}</span>
            </div>
            {ticket.affected_service && (
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Affected service</span>
                <span className="ticket-meta-value">{ticket.affected_service}</span>
              </div>
            )}
            {ticket.location && (
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Location</span>
                <span className="ticket-meta-value">{ticket.location}</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="ticket-description-section">
            <h3 className="section-title">Description</h3>
            <p className="ticket-description-text">{ticket.description}</p>
          </div>

          {/* Update Status */}
          <div className="form-group mt-lg">
            <label className="form-label">Update status</label>
            <select
              className="form-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as TicketStatus)}
              style={{ maxWidth: '300px' }}
            >
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          {/* Internal Note */}
          <div className="form-group mt-lg">
            <label className="form-label">Internal note</label>
            <textarea
              className="form-textarea"
              placeholder="Add a note visible only to the team…"
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              style={{ minHeight: '80px' }}
            />
          </div>

          {/* Activity Timeline */}
          <div className="activity-section">
            <h3 className="section-title">Activity</h3>
            <div className="activity-list">
              {activities.map(activity => (
                <div key={activity.id} className="activity-item">
                  <span className="activity-text">{activity.description}</span>
                  <span className="activity-time">{formatTime(activity.timestamp)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="assign-sidebar">
          <div className="assign-sidebar-header">
            <h2 className="assign-sidebar-title">Assign Employee</h2>
            <div className="search-input" style={{ width: '100%' }}>
              <Search size={14} color="#9CA3AF" />
              <input
                type="text"
                placeholder="Search by name or skill…"
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div className="employee-list">
            {filteredEmployees.map(emp => (
              <div key={emp.id} className="employee-card">
                <span 
                  className="avatar avatar-lg"
                  style={{ backgroundColor: emp.avatar_color }}
                >
                  {emp.initials}
                </span>
                <div className="employee-card-info">
                  <div className="employee-card-name">{emp.name}</div>
                  <div className="employee-card-role">
                    {emp.role.specialty} · {emp.role.level} {emp.role.title}
                  </div>
                  {emp.availability !== 'On leave' && emp.availability !== 'Unavailable' && (
                    <div className="employee-card-stats">
                      {emp.active_tickets} active tickets · Avg resolve: {emp.avg_resolve_time}h
                    </div>
                  )}
                  {emp.availability === 'On leave' && emp.leave_end && (
                    <div className="employee-card-stats">
                      On leave until {emp.leave_end.split('-').slice(1).join('/')}
                    </div>
                  )}
                </div>
                <div className="employee-card-action">
                  <span className={`availability-badge ${getAvailabilityClass(emp.availability)}`}>
                    {emp.availability}
                  </span>
                  {selectedEmployee === emp.id ? (
                    <span className="assigned-badge">
                      <Check size={14} />
                      Assigned
                    </span>
                  ) : emp.availability === 'Available' || emp.availability === 'Busy' ? (
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setSelectedEmployee(emp.id)}
                    >
                      Assign
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* SLA Reminder */}
          <div className="sla-reminder">
            <div className="sla-reminder-title">SLA reminder</div>
            <div className="sla-reminder-text">
              This is a {ticket.priority} ticket. Response required soon.
              <br />
              Resolution deadline: {formatDateTime(ticket.sla_deadline)} — {ticket.sla_status}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="assign-footer">
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              className="btn btn-primary"
              onClick={handleConfirm}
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
