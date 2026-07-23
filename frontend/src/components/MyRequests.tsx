import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';
import type { RequestListItem, RequestFilters, RequestStatus } from '../types';
import { listMyRequests } from '../api-client';

export default function MyRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState<RequestListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'open' | 'resolved'>('all');
  const [filters] = useState<RequestFilters>({});

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const statusFilter: RequestStatus[] | undefined = 
        activeTab === 'open' ? ['open', 'in_progress', 'pending'] :
        activeTab === 'resolved' ? ['resolved', 'closed'] :
        undefined;

      const result = await listMyRequests(
        { ...filters, status: statusFilter, search: search || undefined },
        page,
        pageSize
      );
      setRequests(result.items);
      setTotal(result.total);
      setTotalPages(result.total_pages);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, search, page, pageSize, activeTab]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchRequests();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchRequests]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Requests</h1>
          <p className="page-subtitle">
            {total} {total === 1 ? 'request' : 'requests'} submitted by you
          </p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          {/* Tabs */}
          <div className="tabs" style={{ padding: '0 var(--spacing-6)' }}>
            <button
              className={`tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => { setActiveTab('all'); setPage(1); }}
            >
              All
            </button>
            <button
              className={`tab ${activeTab === 'open' ? 'active' : ''}`}
              onClick={() => { setActiveTab('open'); setPage(1); }}
            >
              Open
            </button>
            <button
              className={`tab ${activeTab === 'resolved' ? 'active' : ''}`}
              onClick={() => { setActiveTab('resolved'); setPage(1); }}
            >
              Resolved
            </button>
          </div>

          {/* Search Bar */}
          <div className="filters-bar">
            <div className="search-bar">
              <div className="search-bar-icon">
                <Search />
              </div>
              <input
                type="text"
                placeholder="Search your requests..."
                value={search}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                      <div className="loading-state" style={{ padding: 'var(--spacing-4)' }}>
                        <div className="loading-spinner"></div>
                        <p className="loading-text">Loading your requests...</p>
                      </div>
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                      <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
                        <div className="empty-state-icon">
                          <FileText />
                        </div>
                        <p className="empty-state-title">No requests found</p>
                        <p className="empty-state-text">
                          {search
                            ? 'Try a different search term'
                            : 'You haven\'t submitted any requests yet'}
                        </p>
                        {!search && (
                          <Link to="/requests/new" className="btn btn-primary">
                            <Plus size={18} />
                            Submit a Request
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  requests.map((request: RequestListItem) => (
                    <tr
                      key={request.id}
                      className="clickable"
                      onClick={() => navigate(`/requests/${request.id}`)}
                    >
                      <td className="primary">{request.request_number}</td>
                      <td className="truncate" style={{ maxWidth: '300px' }}>{request.subject}</td>
                      <td>{request.category?.name || '-'}</td>
                      <td>
                        <span className={`badge badge-${request.priority}`}>
                          {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${request.status}`}>
                          {formatStatusLabel(request.status)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${request.sla_status}`}>
                          {formatStatusLabel(request.sla_status)}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDate(request.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} requests
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage((p: number) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  className="pagination-btn"
                  onClick={() => setPage((p: number) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
