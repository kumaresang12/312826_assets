import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_travel_requests, create_travel_request, delete_travel_request, list_employees } from '../api-client';
import { STATUS_OPTIONS, COMPLIANCE_STATUS_OPTIONS, PURPOSE_CATEGORY_OPTIONS, HOTEL_TIER_OPTIONS, ROOM_TYPE_OPTIONS } from '../types';
import type { TravelRequestResponse, TravelRequestListParams, TravelRequestCreate, EmployeeResponse, Status, ComplianceStatus, PurposeCategory, HotelTier, RoomType } from '../types';
export default function TravelRequestsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TravelRequestResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [creating, setCreating] = useState(false);
  const initialStatus = searchParams.get('status') as Status | null;
  const [filters, setFilters] = useState<TravelRequestListParams>({
    status: initialStatus || undefined,
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<TravelRequestCreate>({
    employee_id: '',
    purpose_category: 'client_meeting',
    purpose_description: '',
    business_justification: '',
    cost_center: '',
    hotel_tier: null,
    location_preference: null,
    room_type: null,
    special_requests: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: TravelRequestListParams) => {
    setLoading(true);
    try {
      const res = await list_travel_requests(p);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (location.state?.openCreate) {
      openCreateModal();
      window.history.replaceState({}, '');
    }
  }, [location.state]);
  const openCreateModal = async () => {
    try {
      const empRes = await list_employees({ page_size: 100 });
      setEmployees(empRes.items);
      setForm({
        employee_id: empRes.items[0]?.id || '',
        purpose_category: 'client_meeting',
        purpose_description: '',
        business_justification: '',
        cost_center: empRes.items[0]?.cost_center || '',
        hotel_tier: null,
        location_preference: null,
        room_type: null,
        special_requests: null
      });
      setShowModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreate = async () => {
    setCreating(true);
    try {
      await create_travel_request(form);
      setShowModal(false);
      setToast('Travel request created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreating(false);
    }
  };
  const handleDelete = async (id: string, status: Status) => {
    if (status !== 'draft') {
      setToast('Only draft requests can be deleted');
      return;
    }
    if (!window.confirm('Delete this travel request?')) return;
    try {
      await delete_travel_request(id);
      setToast('Request deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleFilterChange = (key: keyof TravelRequestListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handleDepartmentChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, department: value || undefined, page: 1 }));
    }, 400);
    setDebounce(t);
  };
  const getStatusPill = (status: Status) => {
    const colors: Record<Status, string> = {
      draft: 'pill-gray', pending_validation: 'pill-blue', pending_approval: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', cancelled: 'pill-gray'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const getCompliancePill = (cs: ComplianceStatus | null) => {
    if (!cs) return '-';
    const colors: Record<ComplianceStatus, string> = {
      compliant: 'pill-green', non_compliant: 'pill-red', requires_exception: 'pill-orange'
    };
    return <span className={`pill ${colors[cs]}`}>{cs.replace(/_/g, ' ')}</span>;
  };
  const getPurposePill = (pc: PurposeCategory) => {
    const colors: Record<PurposeCategory, string> = {
      client_meeting: 'pill-blue', conference: 'pill-purple', training: 'pill-teal',
      site_visit: 'pill-indigo', other: 'pill-gray'
    };
    return <span className={`pill ${colors[pc]}`}>{pc.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<TravelRequestResponse>[] = [
    { key: 'request_id', header: 'Request ID' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'department', header: 'Department' },
    { key: 'purpose_category', header: 'Purpose', render: (v) => getPurposePill(v as PurposeCategory) },
    { key: 'departure_date', header: 'Departure', render: (v) => v ? String(v) : '-' },
    { key: 'destination_count', header: 'Destinations', render: (v) => String(v) },
    { key: 'estimated_total_cost', header: 'Est. Cost', render: (v) => v ? `$${Number(v).toLocaleString()}` : '-' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as Status) },
    { key: 'compliance_status', header: 'Compliance', render: (v) => getCompliancePill(v as ComplianceStatus | null) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/travel-requests/${row.id}`)}>View</button>
        {row.status === 'draft' && (
          <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id, row.status)}>🗑️</button>
        )}
      </div>
    )}
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Travel Requests</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Request</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Compliance</label>
          <select value={filters.compliance_status || ''} onChange={e => handleFilterChange('compliance_status', e.target.value)}>
            <option value="">All</option>
            {COMPLIANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Purpose</label>
          <select value={filters.purpose_category || ''} onChange={e => handleFilterChange('purpose_category', e.target.value)}>
            <option value="">All</option>
            {PURPOSE_CATEGORY_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input type="text" placeholder="Search..." onChange={e => handleDepartmentChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No travel requests found</div>
          <p>Create your first request to get started</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={openCreateModal}>Create Request</button>
        </div>
      ) : (
        <>
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/travel-requests/${row.id}`)} keyField="id" />
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} requests</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Travel Request</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Employee <span className="required">*</span></label>
                <select className="form-input" value={form.employee_id} onChange={e => {
                  const emp = employees.find(em => em.id === e.target.value);
                  setForm(f => ({ ...f, employee_id: e.target.value, cost_center: emp?.cost_center || f.cost_center }));
                }}>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.department})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose Category <span className="required">*</span></label>
                <select className="form-input" value={form.purpose_category} onChange={e => setForm(f => ({ ...f, purpose_category: e.target.value as PurposeCategory }))}>
                  {PURPOSE_CATEGORY_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose Description <span className="required">*</span></label>
                <input className="form-input" type="text" maxLength={500} value={form.purpose_description} onChange={e => setForm(f => ({ ...f, purpose_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Business Justification <span className="required">*</span></label>
                <textarea className="form-input" maxLength={2000} value={form.business_justification} onChange={e => setForm(f => ({ ...f, business_justification: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Cost Center <span className="required">*</span></label>
                <input className="form-input" type="text" maxLength={20} value={form.cost_center} onChange={e => setForm(f => ({ ...f, cost_center: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Hotel Tier</label>
                  <select className="form-input" value={form.hotel_tier || ''} onChange={e => setForm(f => ({ ...f, hotel_tier: (e.target.value || null) as HotelTier | null }))}>
                    <option value="">-- Select --</option>
                    {HOTEL_TIER_OPTIONS.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Room Type</label>
                  <select className="form-input" value={form.room_type || ''} onChange={e => setForm(f => ({ ...f, room_type: (e.target.value || null) as RoomType | null }))}>
                    <option value="">-- Select --</option>
                    {ROOM_TYPE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Location Preference</label>
                <input className="form-input" type="text" maxLength={200} value={form.location_preference || ''} onChange={e => setForm(f => ({ ...f, location_preference: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Special Requests</label>
                <textarea className="form-input" maxLength={1000} value={form.special_requests || ''} onChange={e => setForm(f => ({ ...f, special_requests: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={creating || !form.employee_id || !form.purpose_description || !form.business_justification || !form.cost_center} onClick={handleCreate}>
                {creating ? 'Creating...' : 'Create Request'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}