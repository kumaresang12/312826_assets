import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { getRequests, getCategories, getEmployees } from '../api-client';
import type { Request, RequestListResponse, Category, Employee, RequestStatus } from '../types';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'closed', label: 'Closed' },
];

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

function formatSlaTime(deadline: string, status: RequestStatus): { text: string; className: string } {
  if (status === 'resolved') {
    return { text: '✓ Done', className: 'sla-done' };
  }
  if (status === 'closed') {
    return { text: 'Closed', className: 'sla-closed' };
  }

  const now = new Date();
  const sla = new Date(deadline);
  const diffMs = sla.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours < 0) {
    const overdue = Math.abs(Math.round(diffHours));
    return { text: `⚠ ${overdue}h overdue`, className: 'sla-critical' };
  }

  if (diffHours < 2) {
    return { text: `⚠ ${Math.round(diffHours)}h left`, className: 'sla-critical' };
  }

  if (diffHours < 8) {
    return { text: `${Math.round(diffHours)}h left`, className: 'sla-warning' };
  }

  if (diffHours < 24) {
    return { text: `${Math.round(diffHours)}h left`, className: 'sla-normal' };
  }

  const days = Math.round(diffHours / 24);
  return { text: `${days}d left`, className: 'sla-normal' };
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false 
  }).replace(',', '');
}

function formatTimeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

  if (diffHours < 1) return 'just now';
  if (diffHours < 24) return `${diffHours} hrs ago`;
  const days = Math.floor(diffHours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function RequestsList() {
  const navigate = useNavigate();
  const [data, setData] = useState<RequestListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedPriority, setSelectedPriority] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (activeTab !== 'all') {
        filters.status = activeTab;
      }
      if (searchQuery) {
        filters.search = searchQuery;
      }
      if (selectedPriority) {
        filters.priority = selectedPriority;
      }
      if (selectedCategory) {
        filters.category = selectedCategory;
      }
      if (selectedAssignee) {
        filters.assignee = selectedAssignee;
      }

      const response = await getRequests(filters);
      setData(response);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, selectedPriority, selectedCategory, selectedAssignee]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const [cats, emps] = await Promise.all([getCategories(), getEmployees()]);
        setCategories(cats);
        setEmployees(emps.items);
      } catch (error) {
        console.error('Failed to load filters:', error);
      }
    };
    loadFilters();
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, loadData]);

  const handleRowClick = (request: Request) => {
    navigate(`/requests/${request.id}/assign`);
  };

  return (
    <div className="main-content">
      {/* Header */}
      <header className="page-header">
        <h1 className="page-header-title">All Requests</h1>
        <div className="page-header-actions">
          <div className="search-input">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="🔍 Search tickets…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={14} />
            Raise request
          </Link>
        </div>
      </header>

      {/* Tabs & Filters */}
      <div className="tabs">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
        <div className="tabs-filters">
          <select
            className="filter-dropdown"
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
          >
            <option value="">Priority ▾</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            className="filter-dropdown"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">Category ▾</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <select
            className="filter-dropdown"
            value={selectedAssignee}
            onChange={(e) => setSelectedAssignee(e.target.value)}
          >
            <option value="">Assignee ▾</option>
            <option value="unassigned">Unassigned</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        {loading ? (
          <div className="loading">Loading requests...</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>TICKET ID</th>
                <th>TITLE</th>
                <th>CATEGORY</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>ASSIGNEE</th>
                <th>CREATED</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((request) => {
                const sla = formatSlaTime(request.sla_deadline, request.status);
                const isCritical = request.priority === 'critical' && request.status !== 'resolved' && request.status !== 'closed';
                return (
                  <tr
                    key={request.id}
                    className={`priority-${request.priority} ${isCritical ? 'critical' : ''}`}
                    onClick={() => handleRowClick(request)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <span className="ticket-id">#{request.id}</span>
                    </td>
                    <td>
                      <div className="ticket-title">{request.title}</div>
                      <div className="ticket-meta">
                        Reported by: {request.reporter.name} · {formatTimeAgo(request.created_at)}
                      </div>
                    </td>
                    <td>
                      <span className="ticket-category">{request.category_name}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${request.priority}`}>
                        {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${request.status.replace('_', '-')}`}>
                        {request.status === 'in_progress' ? 'In Progress' : 
                         request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </td>
                    <td>
                      {request.assignee_name ? (
                        <div className="assignee-cell">
                          <div className={`avatar ${getAvatarColor(request.assignee_name)}`}>
                            {getInitials(request.assignee_name)}
                          </div>
                          <span>{request.assignee_name}</span>
                        </div>
                      ) : (
                        <span className="assignee-cell unassigned">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <span className="ticket-date">{formatDate(request.created_at)}</span>
                    </td>
                    <td>
                      <span className={`sla-indicator ${sla.className}`}>
                        {sla.text}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer Summary */}
      {data && (
        <div className="table-footer">
          <div className="footer-stat">
            <span className="footer-stat-label">Total tickets</span>
            <span className="footer-stat-value">{data.summary.total}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Open</span>
            <span className="footer-stat-value primary">{data.summary.open}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">In Progress</span>
            <span className="footer-stat-value warning">{data.summary.in_progress}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Resolved</span>
            <span className="footer-stat-value success">{data.summary.resolved}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">Critical</span>
            <span className="footer-stat-value error">{data.summary.critical}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-stat-label">SLA breached</span>
            <span className="footer-stat-value error">{data.summary.sla_breached}</span>
          </div>
        </div>
      )}
    </div>
  );
}
