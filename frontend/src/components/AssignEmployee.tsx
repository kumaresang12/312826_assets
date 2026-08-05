import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  Calendar,
  Tag,
  MapPin,
  FileText,
  Activity,
  MessageSquare,
  Check,
  ArrowLeft,
} from 'lucide-react';
import {
  getTicket,
  getTicketActivities,
  getTicketNotes,
  getAvailableEmployees,
  assignTicket,
  updateTicketStatus,
  createNote,
  getTickets,
} from '../api-client';
import type {
  TicketWithDetails,
  EmployeeWithStats,
  Activity as ActivityType,
  Note,
  TicketStatus,
} from '../types';

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays > 0) return `${diffDays}d ago`;
  if (diffHours > 0) return `${diffHours}h ago`;
  return `${diffMins}m ago`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function SlaStatusBadge({ ticket }: { ticket: TicketWithDetails }) {
  if (ticket.sla_status === 'done') {
    return (
      <span className="sla-badge sla-done">
        <CheckCircle size={14} />
        Completed
      </span>
    );
  }
  if (ticket.sla_status === 'breached') {
    return (
      <span className="sla-badge sla-breached">
        <XCircle size={14} />
        {ticket.overdue_duration} overdue
      </span>
    );
  }
  if (ticket.sla_status === 'at_risk') {
    return (
      <span className="sla-badge sla-at_risk">
        <AlertTriangle size={14} />
        {ticket.time_remaining} left
      </span>
    );
  }
  return (
    <span className="sla-badge sla-within">
      <Clock size={14} />
      {ticket.time_remaining} left
    </span>
  );
}

export default function AssignEmployee() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<TicketWithDetails | null>(null);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [activities, setActivities] = useState<ActivityType[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [allTickets, setAllTickets] = useState<TicketWithDetails[]>([]);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [newNote, setNewNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);

  const [activeTab, setActiveTab] = useState<'activity' | 'notes'>('activity');

  useEffect(() => {
    loadAllTickets();
    loadEmployees();
  }, []);

  useEffect(() => {
    if (ticketId) {
      loadTicketData(ticketId);
    } else if (allTickets.length > 0) {
      // Auto-select first ticket if none specified
      navigate(`/assign/${allTickets[0].id}`, { replace: true });
    }
  }, [ticketId, allTickets]);

  async function loadAllTickets() {
    try {
      const data = await getTickets({ limit: 50, sort_by: 'created', sort_order: 'desc' });
      setAllTickets(data.items);
    } catch (err) {
      console.error('Failed to load tickets:', err);
    }
  }

  async function loadEmployees() {
    try {
      const data = await getAvailableEmployees();
      setEmployees(data);
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  }

  async function loadTicketData(id: string) {
    setLoading(true);
    try {
      const [ticketData, activityData, notesData] = await Promise.all([
        getTicket(id),
        getTicketActivities(id),
        getTicketNotes(id),
      ]);
      setTicket(ticketData);
      setActivities(activityData);
      setNotes(notesData);
      setSelectedEmployeeId(ticketData.assignee_id);
    } catch (err) {
      console.error('Failed to load ticket:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAssign() {
    if (!ticket || !selectedEmployeeId) return;

    setAssigning(true);
    try {
      await assignTicket(ticket.id, {
        assignee_id: selectedEmployeeId,
        internal_note: newNote || undefined,
      });

      // Reload ticket data
      await loadTicketData(ticket.id);
      setNewNote('');
      alert('Ticket assigned successfully!');
    } catch (err) {
      console.error('Failed to assign ticket:', err);
      alert('Failed to assign ticket. Please try again.');
    } finally {
      setAssigning(false);
    }
  }

  async function handleStatusChange(newStatus: TicketStatus) {
    if (!ticket) return;

    try {
      await updateTicketStatus(ticket.id, { status: newStatus });
      await loadTicketData(ticket.id);
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Failed to update status. Please try again.');
    }
  }

  async function handleAddNote() {
    if (!ticket || !newNote.trim()) return;

    try {
      await createNote(ticket.id, { content: newNote.trim() });
      await loadTicketData(ticket.id);
      setNewNote('');
    } catch (err) {
      console.error('Failed to add note:', err);
      alert('Failed to add note. Please try again.');
    }
  }

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.skills.some((skill) => skill.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (!ticketId && allTickets.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Assign Employee</h1>
          <p className="page-subtitle">No tickets available to assign</p>
        </div>
        <div className="card">
          <div className="empty-state">
            <User size={64} className="empty-state-icon" />
            <h3 className="empty-state-title">No Tickets Found</h3>
            <p className="empty-state-description">
              There are no tickets in the system. Create a new request first.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/requests')}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Assign Employee</h1>
            <p className="page-subtitle">
              Select an employee to handle this request
            </p>
          </div>
        </div>
      </div>

      <div className="two-panel-layout">
        {/* Left Panel - Ticket Details */}
        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center justify-between">
              <h2 className="card-title">Ticket Details</h2>
              {ticket && (
                <select
                  className="form-select"
                  style={{ width: 'auto' }}
                  value={ticket.id}
                  onChange={(e) => navigate(`/assign/${e.target.value}`)}
                >
                  {allTickets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} - {t.title.slice(0, 30)}...
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner" />
            </div>
          ) : ticket ? (
            <div className="panel-body">
              {/* Ticket Header */}
              <div className="ticket-detail-header">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="ticket-id">{ticket.id}</span>
                    <span className={`priority-badge priority-${ticket.priority}`}>
                      {ticket.priority}
                    </span>
                    <span className={`status-badge status-${ticket.status}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h2 className="ticket-detail-title">{ticket.title}</h2>
                </div>
                <SlaStatusBadge ticket={ticket} />
              </div>

              {/* Ticket Info Grid */}
              <div className="ticket-detail-section">
                <h4 className="ticket-detail-section-title">Information</h4>
                <div className="ticket-info-grid">
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">
                      <User size={12} style={{ display: 'inline', marginRight: 4 }} />
                      Reporter
                    </span>
                    <span className="ticket-info-value">{ticket.reporter_name}</span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">
                      <Tag size={12} style={{ display: 'inline', marginRight: 4 }} />
                      Category
                    </span>
                    <span className="ticket-info-value">{ticket.category_name}</span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">
                      <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} />
                      Created
                    </span>
                    <span className="ticket-info-value">{formatDateTime(ticket.created_at)}</span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">
                      <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                      SLA Deadline
                    </span>
                    <span className="ticket-info-value">{formatDateTime(ticket.sla_resolve_due)}</span>
                  </div>
                  {ticket.location && (
                    <div className="ticket-info-item">
                      <span className="ticket-info-label">
                        <MapPin size={12} style={{ display: 'inline', marginRight: 4 }} />
                        Location
                      </span>
                      <span className="ticket-info-value">{ticket.location}</span>
                    </div>
                  )}
                  {ticket.affected_service && (
                    <div className="ticket-info-item">
                      <span className="ticket-info-label">
                        <FileText size={12} style={{ display: 'inline', marginRight: 4 }} />
                        Affected Service
                      </span>
                      <span className="ticket-info-value">{ticket.affected_service}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="ticket-detail-section">
                <h4 className="ticket-detail-section-title">Description</h4>
                <p className="ticket-detail-description">{ticket.description}</p>
              </div>

              {/* Status Update */}
              <div className="ticket-detail-section">
                <h4 className="ticket-detail-section-title">Update Status</h4>
                <div className="flex gap-2">
                  {(['open', 'in_progress', 'resolved', 'closed'] as TicketStatus[]).map((status) => (
                    <button
                      key={status}
                      className={`btn ${ticket.status === status ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleStatusChange(status)}
                      disabled={ticket.status === status}
                    >
                      {status.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity / Notes Tabs */}
              <div className="ticket-detail-section">
                <div className="tabs">
                  <button
                    className={`tab ${activeTab === 'activity' ? 'active' : ''}`}
                    onClick={() => setActiveTab('activity')}
                  >
                    <Activity size={14} style={{ marginRight: 4 }} />
                    Activity ({activities.length})
                  </button>
                  <button
                    className={`tab ${activeTab === 'notes' ? 'active' : ''}`}
                    onClick={() => setActiveTab('notes')}
                  >
                    <MessageSquare size={14} style={{ marginRight: 4 }} />
                    Notes ({notes.length})
                  </button>
                </div>

                {activeTab === 'activity' ? (
                  <div className="activity-feed">
                    {activities.length === 0 ? (
                      <p className="text-gray-500 text-sm">No activity yet</p>
                    ) : (
                      activities.map((activity) => (
                        <div key={activity.id} className="activity-item">
                          <div className="activity-icon">
                            <Activity size={16} />
                          </div>
                          <div className="activity-content">
                            <div className="activity-title">{activity.description}</div>
                            <div className="activity-time">
                              {activity.actor_name} • {formatTimeAgo(activity.timestamp)}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="activity-feed mb-4">
                      {notes.length === 0 ? (
                        <p className="text-gray-500 text-sm">No internal notes</p>
                      ) : (
                        notes.map((note) => (
                          <div key={note.id} className="activity-item">
                            <div className="activity-icon">
                              <MessageSquare size={16} />
                            </div>
                            <div className="activity-content">
                              <div className="activity-title">{note.content}</div>
                              <div className="activity-time">
                                {note.author_name} • {formatTimeAgo(note.created_at)}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Add internal note..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                      />
                      <button className="btn btn-primary" onClick={handleAddNote} disabled={!newNote.trim()}>
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <FileText size={64} className="empty-state-icon" />
              <h3 className="empty-state-title">Ticket Not Found</h3>
            </div>
          )}
        </div>

        {/* Right Panel - Employee Selection */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="card-title">Select Employee</h2>
          </div>

          <div className="panel-body">
            {/* Search */}
            <div className="search-input-wrapper mb-4">
              <Search size={18} className="search-input-icon" />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search by name or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Employee List */}
            <div className="employee-list" style={{ maxHeight: 400, overflowY: 'auto' }}>
              {filteredEmployees.map((employee) => {
                const isDisabled =
                  employee.availability === 'on_leave' ||
                  employee.availability === 'unavailable';
                const isSelected = selectedEmployeeId === employee.id;

                return (
                  <div
                    key={employee.id}
                    className={`employee-card ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}`}
                    onClick={() => !isDisabled && setSelectedEmployeeId(employee.id)}
                  >
                    <div className="avatar avatar-lg">
                      {getInitials(employee.full_name)}
                    </div>
                    <div className="employee-card-info">
                      <div className="employee-card-name">
                        {employee.full_name}
                        {isSelected && (
                          <Check
                            size={16}
                            color="var(--color-primary-600)"
                            style={{ marginLeft: 8 }}
                          />
                        )}
                      </div>
                      <div className="employee-card-role">{employee.role}</div>
                      <div className="skill-tags mt-2">
                        {employee.skills.slice(0, 3).map((skill) => (
                          <span key={skill} className="skill-tag">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="employee-card-stats">
                      <div className="employee-card-stat">
                        <span className="employee-card-stat-value">
                          {employee.active_tickets}
                        </span>
                        <span className="employee-card-stat-label">Active</span>
                      </div>
                      <div className="employee-card-stat">
                        <span className="employee-card-stat-value">
                          {employee.avg_resolution_time_hours}h
                        </span>
                        <span className="employee-card-stat-label">Avg Time</span>
                      </div>
                      <div>
                        <span className={`availability-badge availability-${employee.availability}`}>
                          {employee.availability.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Assignment Note */}
            <div className="mt-4">
              <label className="form-label">Internal Note (Optional)</label>
              <textarea
                className="form-textarea"
                placeholder="Add a note for the assigned employee..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                rows={3}
              />
            </div>

            {/* Assign Button */}
            <button
              className="btn btn-primary btn-lg w-full mt-4"
              onClick={handleAssign}
              disabled={!selectedEmployeeId || assigning}
            >
              {assigning ? (
                <>
                  <span className="loading-spinner" style={{ width: 18, height: 18 }} />
                  Assigning...
                </>
              ) : (
                <>
                  <User size={18} />
                  {ticket?.assignee_id === selectedEmployeeId
                    ? 'Update Assignment'
                    : 'Assign Employee'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
