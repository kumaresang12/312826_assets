import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  Users,
  Clock,
  Ticket,
  Edit,
  Eye,
  X,
} from 'lucide-react';
import { getEmployees, createEmployee, updateEmployee } from '../api-client';
import type {
  EmployeeWithStats,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeAvailability,
  EmployeeFilters,
} from '../types';

const AVAILABILITY_OPTIONS: { value: EmployeeAvailability | ''; label: string }[] = [
  { value: '', label: 'All Status' },
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'unavailable', label: 'Unavailable' },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface EmployeeModalProps {
  employee: EmployeeWithStats | null;
  onClose: () => void;
  onSave: (data: EmployeeCreate | EmployeeUpdate) => Promise<void>;
  mode: 'view' | 'edit' | 'create';
}

function EmployeeModal({ employee, onClose, onSave, mode }: EmployeeModalProps) {
  const [formData, setFormData] = useState({
    full_name: employee?.full_name || '',
    email: employee?.email || '',
    role: employee?.role || '',
    skills: employee?.skills.join(', ') || '',
    availability: employee?.availability || 'available' as EmployeeAvailability,
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'view') return;

    setSaving(true);
    try {
      const data = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        role: formData.role.trim(),
        skills: formData.skills.split(',').map((s) => s.trim()).filter(Boolean),
        availability: formData.availability,
      };
      await onSave(data);
      onClose();
    } catch (err) {
      console.error('Failed to save employee:', err);
      alert('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const isReadOnly = mode === 'view';
  const title = mode === 'create' ? 'Add Employee' : mode === 'edit' ? 'Edit Employee' : 'Employee Details';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {mode === 'view' && employee && (
              <div className="flex items-center gap-4 mb-6">
                <div className="avatar avatar-xl">
                  {getInitials(employee.full_name)}
                </div>
                <div>
                  <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
                    {employee.full_name}
                  </h3>
                  <p style={{ color: 'var(--color-gray-500)' }}>{employee.role}</p>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label form-label-required">Full Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label form-label-required">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label form-label-required">Role</label>
              <input
                type="text"
                className="form-input"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                disabled={isReadOnly}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Skills (comma separated)</label>
              <input
                type="text"
                className="form-input"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                disabled={isReadOnly}
                placeholder="e.g., Linux, Networking, AWS"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Availability</label>
              <select
                className="form-select"
                value={formData.availability}
                onChange={(e) => setFormData({ ...formData, availability: e.target.value as EmployeeAvailability })}
                disabled={isReadOnly}
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="on_leave">On Leave</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>

            {mode === 'view' && employee && (
              <>
                <div className="form-group">
                  <label className="form-label">Join Date</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formatDate(employee.join_date)}
                    disabled
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-4)', marginTop: 'var(--spacing-4)' }}>
                  <div className="stat-card" style={{ padding: 'var(--spacing-3)', textAlign: 'center' }}>
                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)' }}>
                      {employee.active_tickets}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                      Active
                    </div>
                  </div>
                  <div className="stat-card" style={{ padding: 'var(--spacing-3)', textAlign: 'center' }}>
                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)' }}>
                      {employee.resolved_this_month}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                      Resolved
                    </div>
                  </div>
                  <div className="stat-card" style={{ padding: 'var(--spacing-3)', textAlign: 'center' }}>
                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)' }}>
                      {employee.avg_resolution_time_hours}h
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                      Avg Time
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnly && (
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : mode === 'create' ? 'Add Employee' : 'Save Changes'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EmployeeProfiles() {
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [availability, setAvailability] = useState<EmployeeAvailability | ''>('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'create'>('view');
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeWithStats | null>(null);

  // Summary stats
  const [summary, setSummary] = useState({
    total: 0,
    onLeave: 0,
    avgTickets: 0,
    avgResolveTime: 0,
  });

  useEffect(() => {
    loadEmployees();
  }, [search, availability, page]);

  async function loadEmployees() {
    setLoading(true);
    try {
      const filters: EmployeeFilters = {
        page,
        limit: 10,
      };

      if (search) {
        filters.search = search;
      }
      if (availability) {
        filters.availability = availability;
      }

      const data = await getEmployees(filters);
      setEmployees(data.items);
      setTotal(data.total);
      setPages(data.pages);

      // Calculate summary
      const allData = await getEmployees({ limit: 100 });
      const allEmployees = allData.items;
      const onLeaveCount = allEmployees.filter((e) => e.availability === 'on_leave').length;
      const totalTickets = allEmployees.reduce((sum, e) => sum + e.active_tickets, 0);
      const totalResolveTime = allEmployees.reduce((sum, e) => sum + e.avg_resolution_time_hours, 0);

      setSummary({
        total: allEmployees.length,
        onLeave: onLeaveCount,
        avgTickets: allEmployees.length ? Math.round(totalTickets / allEmployees.length * 10) / 10 : 0,
        avgResolveTime: allEmployees.length ? Math.round(totalResolveTime / allEmployees.length * 10) / 10 : 0,
      });
    } catch (err) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoading(false);
    }
  }

  function openModal(mode: 'view' | 'edit' | 'create', employee?: EmployeeWithStats) {
    setModalMode(mode);
    setSelectedEmployee(employee || null);
    setModalOpen(true);
  }

  async function handleSaveEmployee(data: EmployeeCreate | EmployeeUpdate) {
    if (modalMode === 'create') {
      await createEmployee(data as EmployeeCreate);
    } else if (selectedEmployee) {
      await updateEmployee(selectedEmployee.id, data as EmployeeUpdate);
    }
    loadEmployees();
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Employee Profiles</h1>
            <p className="page-subtitle">
              Manage service desk team members and their workload
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => openModal('create')}>
            <Plus size={18} />
            Add Employee
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="stats-grid mb-6" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Employees</span>
            <Users size={20} color="var(--color-primary-600)" />
          </div>
          <div className="stat-card-value">{summary.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">On Leave</span>
            <Users size={20} color="var(--color-gray-400)" />
          </div>
          <div className="stat-card-value">{summary.onLeave}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Avg Tickets/Person</span>
            <Ticket size={20} color="var(--color-warning-500)" />
          </div>
          <div className="stat-card-value">{summary.avgTickets}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Team Avg Resolve Time</span>
            <Clock size={20} color="var(--color-success-500)" />
          </div>
          <div className="stat-card-value">{summary.avgResolveTime}h</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-input-icon" />
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search by name or skill..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ width: 280 }}
          />
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value as EmployeeAvailability | '');
              setPage(1);
            }}
          >
            {AVAILABILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : employees.length === 0 ? (
          <div className="empty-state">
            <Users size={64} className="empty-state-icon" />
            <h3 className="empty-state-title">No employees found</h3>
            <p className="empty-state-description">
              {search || availability
                ? 'Try adjusting your filters'
                : 'Add your first team member to get started'}
            </p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Role / Skills</th>
                    <th>Active Tickets</th>
                    <th>Resolved (Month)</th>
                    <th>Avg Time</th>
                    <th>Availability</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="avatar avatar-lg">
                            {getInitials(employee.full_name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                              {employee.full_name}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                              {employee.email}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-400)' }}>
                              Joined {formatDate(employee.join_date)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ marginBottom: 'var(--spacing-1)' }}>{employee.role}</div>
                        <div className="skill-tags">
                          {employee.skills.slice(0, 3).map((skill) => (
                            <span key={skill} className="skill-tag">
                              {skill}
                            </span>
                          ))}
                          {employee.skills.length > 3 && (
                            <span className="skill-tag">+{employee.skills.length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                          {employee.active_tickets}
                        </span>
                      </td>
                      <td>{employee.resolved_this_month}</td>
                      <td>{employee.avg_resolution_time_hours}h</td>
                      <td>
                        <span className={`availability-badge availability-${employee.availability}`}>
                          {employee.availability.replace('_', ' ')}
                        </span>
                        {employee.leave_start && employee.leave_end && (
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', marginTop: 'var(--spacing-1)' }}>
                            {formatDate(employee.leave_start)} - {formatDate(employee.leave_end)}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openModal('view', employee)}
                            title="View"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openModal('edit', employee)}
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, total)} of {total} employees
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm">
                  Page {page} of {pages}
                </span>
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= pages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <EmployeeModal
          employee={selectedEmployee}
          mode={modalMode}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveEmployee}
        />
      )}
    </div>
  );
}
