import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  getTicket,
  getEmployeesBrief,
  getTicketActivity,
  assignTicket,
  updateTicket,
} from '../api-client';
import type { Ticket, EmployeeBrief, Activity, TicketStatus } from '../types';

const STATUSES: { value: TicketStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export default function AssignEmployee() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [employees, setEmployees] = useState<EmployeeBrief[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<TicketStatus>('in_progress');
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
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
    if (!id) return;
    try {
      const [ticketData, activityData] = await Promise.all([
        getTicket(id),
        getTicketActivity(id),
      ]);
      setTicket(ticketData);
      setSelectedStatus(ticketData.status);
      setSelectedEmployee(ticketData.assignee_id);
      setActivities(activityData);
    } catch (error) {
      console.error('Failed to load ticket:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const data = await getEmployeesBrief(searchQuery || undefined);
      setEmployees(data);
    } catch (error) {
      console.error('Failed to load employees:', error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatActivityTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTimeRemaining = () => {
    if (!ticket) return '';
    const deadline = new Date(ticket.sla_resolve_due);
    const now = new Date();
    const diff = deadline.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 0) return `${Math.abs(hours)} hours overdue`;
    return `${hours} hours remaining`;
  };

  const handleAssign = async () => {
    if (!id || !selectedEmployee) return;
    setSubmitting(true);
    try {
      await assignTicket(id, {
        assignee_id: selectedEmployee,
        status: selectedStatus,
        internal_note: internalNote || undefined,
      });
      navigate('/requests');
    } catch (error) {
      console.error('Failed to assign ticket:', error);
      alert('Failed to assign ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (status: TicketStatus) => {
    if (!id) return;
    setSelectedStatus(status);
    try {
      await updateTicket(id, { status });
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const getAvailabilityClass = (availability: string) => {
    return `availability-badge ${availability}`;
  };

  const getAvatarClass = (name: string): string => {
    const colors = ['avatar-primary', 'avatar-success', 'avatar-pink'];
    const index = name.charCodeAt(0) % colors.length;
    return `avatar avatar-lg ${colors[index]}`;
  };

  if (loading || !ticket) {
    return <div className="loading">Loading ticket...</div>;
  }

  return (
    <>
      <header className="page-header">
        <div className="breadcrumb">
          <Link to="/requests" className="breadcrumb-item">Requests</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-item active">{ticket.ticket_number} — Assign Employee</span>
        </div>
      </header>

      <div className="assign-layout">
        <div className="assign-main">
          <div className="ticket-detail-card">
            <div className="ticket-detail-header">
              <span className="ticket-detail-number">{ticket.ticket_number}</span>
              <span className={`badge badge-${ticket.priority}`}>
                {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
              </span>
              <span className={`badge badge-${ticket.status.replace('_', '-')}`}>
                {ticket.status === 'in_progress' ? 'In Progress' : ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
              </span>
            </div>
            <h2 className="ticket-detail-title">{ticket.title}</h2>

            <div className="ticket-meta">
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Reported by</span>
                <span className="ticket-meta-value">{ticket.reporter_name}</span>
              </div>
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Category</span>
                <span className="ticket-meta-value">{ticket.category}</span>
              </div>
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">Created</span>
                <span className="ticket-meta-value">{formatDate(ticket.created_at)}</span>
              </div>
              <div className="ticket-meta-item">
                <span className="ticket-meta-label">SLA deadline</span>
                <span className="ticket-meta-value">{formatDate(ticket.sla_resolve_due)}</span>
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

            <div>
              <div className="ticket-meta-label" style={{ marginBottom: 8 }}>Description</div>
              <p className="ticket-description">{ticket.description}</p>
            </div>
          </div>

          <div className="ticket-detail-card">
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <label className="form-label">Update status</label>
                <select
                  className="form-select"
                  value={selectedStatus}
                  onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                >
                  {STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">Internal note</label>
              <textarea
                className="form-textarea"
                placeholder="Add a note visible only to the team…"
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                style={{ minHeight: 80 }}
              />
            </div>
          </div>

          <div className="ticket-detail-card">
            <h3 className="dashboard-card-title">Activity</h3>
            <div className="activity-list">
              {activities.map(activity => (
                <div key={activity.id} className="activity-item">
                  <div>{activity.details}</div>
                  <div className="activity-time">{formatActivityTime(activity.created_at)}</div>
                </div>
              ))}
              {activities.length === 0 && (
                <div className="text-muted">No activity yet</div>
              )}
            </div>
          </div>
        </div>

        <div className="assign-sidebar">
          <h3 className="dashboard-card-title">Assign Employee</h3>
          <div className="search-input" style={{ marginBottom: 16 }}>
            <Search size={14} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search by name or skill…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="employee-list">
            {employees.map(emp => (
              <div
                key={emp.id}
                className={`employee-card ${selectedEmployee === emp.id ? 'assigned' : ''}`}
                onClick={() => setSelectedEmployee(emp.id)}
                style={{ cursor: 'pointer' }}
              >
                <span className={getAvatarClass(emp.name)}>{emp.initials}</span>
                <div className="employee-info">
                  <div className="employee-name">{emp.name}</div>
                  <div className="employee-role">{emp.department} · {emp.role}</div>
                  {emp.availability === 'on_leave' && emp.leave_info ? (
                    <div className="employee-stats">{emp.leave_info}</div>
                  ) : (
                    <div className="employee-stats">
                      {emp.active_tickets} active tickets · Avg resolve: {emp.avg_resolve_time}h
                    </div>
                  )}
                </div>
                <div className="employee-action">
                  <span className={getAvailabilityClass(emp.availability)}>
                    {emp.availability === 'available' ? 'Available' :
                     emp.availability === 'busy' ? 'Busy' :
                     emp.availability === 'on_leave' ? 'On leave' : 'Unavailable'}
                  </span>
                  {selectedEmployee === emp.id ? (
                    <span className="text-primary" style={{ fontSize: 12 }}>✓ Assigned</span>
                  ) : (
                    <button className="btn btn-sm btn-secondary">Assign</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {ticket.priority === 'critical' && (
            <div className="sla-reminder">
              <div className="sla-reminder-title">SLA reminder</div>
              <div>This is a Critical ticket. {getTimeRemaining()}.</div>
              <div>Resolution deadline: {formatDate(ticket.sla_resolve_due)}</div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <Link to="/requests" className="btn btn-secondary btn-lg" style={{ flex: 1 }}>
              Cancel
            </Link>
            <button
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
              onClick={handleAssign}
              disabled={!selectedEmployee || submitting}
            >
              {submitting ? 'Saving...' : 'Confirm assignment'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
