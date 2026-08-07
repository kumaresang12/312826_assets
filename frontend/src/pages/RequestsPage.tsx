import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_requests, get_categories, get_users, bulk_update_requests } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RequestResponse, RequestListParams, CategoryResponse, UserResponse, Status } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function RequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [filters, setFilters] = useState<RequestListParams>({ page: 1, page_size: 10 });
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<'status' | 'assignee' | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [cats, usersRes] = await Promise.all([get_categories(), get_users({ page_size: 100 })]);
        setCategories(cats);
        setUsers(usersRes.items.filter(u => u.role === 'agent' || u.role === 'admin'));
      } catch (e) {
        console.error(e);
      }
    };
    loadMeta();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params: RequestListParams = { ...filters };
        if (selectedStatuses.length > 0) {
          selectedStatuses.forEach(s => {
            if (!params.status) params.status = s;
          });
        }
        const res = await get_requests({
          ...params,
          ...(selectedStatuses.length > 0 && { status: selectedStatuses.join(',') }),
          ...(selectedPriorities.length > 0 && { priority: selectedPriorities.join(',') })
        });
        setRequests(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, selectedStatuses, selectedPriorities]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounce(timeout);
  };
  const toggleStatus = (status: string) => {
    setSelectedStatuses(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
    setFilters({ ...filters, page: 1 });
  };
  const togglePriority = (priority: string) => {
    setSelectedPriorities(prev =>
      prev.includes(priority) ? prev.filter(p => p !== priority) : [...prev, priority]
    );
    setFilters({ ...filters, page: 1 });
  };
  const handleBulkUpdate = async (status?: Status, assignee_id?: string) => {
    if (selectedIds.length === 0) return;
    try {
      await bulk_update_requests({ request_ids: selectedIds, status, assignee_id });
      setToast({ type: 'success', message: `Updated ${selectedIds.length} requests` });
      setSelectedIds([]);
      setBulkAction(null);
      setFilters({ ...filters });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const columns: Column<RequestResponse>[] = [
    { key: 'ticket_id', header: 'Ticket ID', render: v => <span style={{ fontWeight: 500, color: 'var(--primary)' }}>{String(v)}</span> },
    { key: 'title', header: 'Title' },
    { key: 'category_name', header: 'Category' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assignee_name', header: 'Assignee', render: v => v ? String(v) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      {toast && (
        <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>
          {toast.message}
        </div>
      )}
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="form-input"
            placeholder="Search requests..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            style={{ maxWidth: 250 }}
          />
          <select
            className="form-select"
            value={filters.category_id || ''}
            onChange={e => setFilters({ ...filters, category_id: e.target.value || undefined, page: 1 })}
            style={{ maxWidth: 150 }}
          >
            <option value="">All Categories</option>
            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>
          <select
            className="form-select"
            value={filters.assignee_id || ''}
            onChange={e => setFilters({ ...filters, assignee_id: e.target.value || undefined, page: 1 })}
            style={{ maxWidth: 150 }}
          >
            <option value="">All Assignees</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <input
            type="date"
            className="form-input"
            value={filters.created_from || ''}
            onChange={e => setFilters({ ...filters, created_from: e.target.value || undefined, page: 1 })}
            style={{ maxWidth: 140 }}
          />
          <input
            type="date"
            className="form-input"
            value={filters.created_to || ''}
            onChange={e => setFilters({ ...filters, created_to: e.target.value || undefined, page: 1 })}
            style={{ maxWidth: 140 }}
          />
        </div>
        <div className="filters">
          <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Status:</span>
          {STATUS_OPTIONS.map(status => (
            <button
              key={status}
              className={`pill pill-${status}`}
              onClick={() => toggleStatus(status)}
              style={{ cursor: 'pointer', opacity: selectedStatuses.includes(status) ? 1 : 0.5 }}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="filters">
          <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Priority:</span>
          {PRIORITY_OPTIONS.map(priority => (
            <button
              key={priority}
              className={`pill pill-${priority}`}
              onClick={() => togglePriority(priority)}
              style={{ cursor: 'pointer', opacity: selectedPriorities.includes(priority) ? 1 : 0.5 }}
            >
              {priority}
            </button>
          ))}
        </div>
        {(selectedStatuses.length > 0 || selectedPriorities.length > 0 || filters.category_id || filters.assignee_id || filters.created_from || filters.created_to) && (
          <div className="filter-chips">
            {selectedStatuses.map(s => (
              <span key={s} className="filter-chip">
                {s.replace('_', ' ')}
                <button onClick={() => toggleStatus(s)}>×</button>
              </span>
            ))}
            {selectedPriorities.map(p => (
              <span key={p} className="filter-chip">
                {p}
                <button onClick={() => togglePriority(p)}>×</button>
              </span>
            ))}
            {filters.category_id && (
              <span className="filter-chip">
                {categories.find(c => c.id === filters.category_id)?.name}
                <button onClick={() => setFilters({ ...filters, category_id: undefined })}>×</button>
              </span>
            )}
            {filters.assignee_id && (
              <span className="filter-chip">
                {users.find(u => u.id === filters.assignee_id)?.name}
                <button onClick={() => setFilters({ ...filters, assignee_id: undefined })}>×</button>
              </span>
            )}
            {filters.created_from && (
              <span className="filter-chip">
                From: {filters.created_from}
                <button onClick={() => setFilters({ ...filters, created_from: undefined })}>×</button>
              </span>
            )}
            {filters.created_to && (
              <span className="filter-chip">
                To: {filters.created_to}
                <button onClick={() => setFilters({ ...filters, created_to: undefined })}>×</button>
              </span>
            )}
          </div>
        )}
        {selectedIds.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.875rem' }}>{selectedIds.length} selected</span>
            <div style={{ position: 'relative' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setBulkAction(bulkAction === 'status' ? null : 'status')}>
                Change Status ▾
              </button>
              {bulkAction === 'status' && (
                <div style={{ position: 'absolute', top: '100%', left: 0, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', zIndex: 10, minWidth: 120 }}>
                  {STATUS_OPTIONS.map(s => (
                    <button key={s} onClick={() => handleBulkUpdate(s)} style={{ display: 'block', width: '100%', padding: '0.5rem 1rem', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer' }}>
                      {s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setBulkAction(bulkAction === 'assignee' ? null : 'assignee')}>
                Assign ▾
              </button>
              {bulkAction === 'assignee' && (
                <div style={{ position: 'absolute', top: '100%', left: 0, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', zIndex: 10, minWidth: 150 }}>
                  {users.map(u => (
                    <button key={u.id} onClick={() => handleBulkUpdate(undefined, u.id)} style={{ display: 'block', width: '100%', padding: '0.5rem 1rem', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer' }}>
                      {u.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        <DataTable
          data={requests}
          columns={columns}
          loading={loading}
          onRowClick={row => navigate(`/requests/${row.id}`)}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
        <div className="pagination">
          <div className="pagination-info">
            Showing {((filters.page || 1) - 1) * (filters.page_size || 10) + 1} to{' '}
            {Math.min((filters.page || 1) * (filters.page_size || 10), total)} of {total} results
          </div>
          <div className="pagination-controls">
            <select
              className="form-select"
              value={filters.page_size || 10}
              onChange={e => setFilters({ ...filters, page_size: Number(e.target.value), page: 1 })}
              style={{ width: 80 }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <button
              className="btn btn-secondary btn-sm"
              disabled={(filters.page || 1) <= 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >
              Previous
            </button>
            <span style={{ fontSize: '0.875rem' }}>
              Page {filters.page || 1} of {totalPages}
            </span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={(filters.page || 1) >= totalPages}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}