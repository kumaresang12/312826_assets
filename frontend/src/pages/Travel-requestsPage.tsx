import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_travel_requests, create_travel_request, update_travel_request, delete_travel_request, list_employees } from '../api-client';
import type { TravelRequestResponse, TravelRequestCreate, TravelRequestUpdate, TravelRequestListParams, EmployeeResponse, FlightPreference } from '../types';
import { TRAVEL_REQUEST_STATUS_OPTIONS, FLIGHT_PREFERENCE_OPTIONS } from '../types';
const formatDate = (d: string) => { const dt = new Date(d); return `${String(dt.getMonth()+1).padStart(2,'0')}/${String(dt.getDate()).padStart(2,'0')}/${dt.getFullYear()}`; };
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (s: string) => {
  if (s === 'DRAFT') return 'status-pill status-draft';
  if (s.startsWith('PENDING')) return 'status-pill status-pending';
  if (s === 'APPROVED') return 'status-pill status-approved';
  if (s === 'REJECTED') return 'status-pill status-rejected';
  if (s === 'CANCELLED') return 'status-pill status-cancelled';
  return 'status-pill';
};
export default function TravelRequestsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<TravelRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TravelRequestListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TravelRequestResponse | null>(null);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<TravelRequestCreate>({
    employee_id: '', departure_date: '', return_date: '', origin_city: '', origin_state: '', destination_city: '', destination_state: '', business_purpose: '', cost_center: '', project_code: '', estimated_flight_cost: 0, estimated_hotel_cost: 0, estimated_car_cost: 0, flight_preference: 'ECONOMY', hotel_required: true, car_required: false
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = useCallback(async (params: TravelRequestListParams) => {
    setLoading(true);
    try {
      const res = await list_travel_requests(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => {
    list_employees({ page_size: 100 }).then(r => setEmployees(r.items)).catch(() => {});
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: v, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ employee_id: '', departure_date: '', return_date: '', origin_city: '', origin_state: '', destination_city: '', destination_state: '', business_purpose: '', cost_center: '', project_code: '', estimated_flight_cost: 0, estimated_hotel_cost: 0, estimated_car_cost: 0, flight_preference: 'ECONOMY', hotel_required: true, car_required: false });
    setShowModal(true);
  };
  const openEdit = (item: TravelRequestResponse) => {
    setEditItem(item);
    setForm({ employee_id: item.employee_id, departure_date: item.departure_date, return_date: item.return_date, origin_city: item.origin_city, origin_state: item.origin_state, destination_city: item.destination_city, destination_state: item.destination_state, business_purpose: item.business_purpose, cost_center: item.cost_center, project_code: item.project_code || '', estimated_flight_cost: item.estimated_flight_cost, estimated_hotel_cost: item.estimated_hotel_cost, estimated_car_cost: item.estimated_car_cost || 0, flight_preference: item.flight_preference, hotel_required: item.hotel_required, car_required: item.car_required });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: TravelRequestUpdate = { ...form };
        const updated = await update_travel_request(editItem.id, updateData);
        setData(d => d.map(x => x.id === updated.id ? updated : x));
        setToast('Request updated');
      } else {
        const created = await create_travel_request(form);
        setData(d => [created, ...d]);
        setToast('Request created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (item: TravelRequestResponse) => {
    if (!window.confirm('Are you sure you want to delete this request?')) return;
    try {
      await delete_travel_request(item.id);
      setData(d => d.filter(x => x.id !== item.id));
      setToast('Request deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<TravelRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'destination_city', header: 'Destination', render: (_, r) => `${r.destination_city}, ${r.destination_state}` },
    { key: 'departure_date', header: 'Departure', render: v => formatDate(String(v)) },
    { key: 'return_date', header: 'Return', render: v => formatDate(String(v)) },
    { key: 'estimated_total', header: 'Total', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'status', header: 'Status', render: v => <span className={getStatusClass(String(v))}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Travel Requests</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Request</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" className="filter-input" placeholder="Name or destination..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof f.status || undefined, page: 1 }))}>
              <option value="">All</option>
              {TRAVEL_REQUEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>From Date</label>
            <input type="date" className="filter-input" value={filters.departure_date_from || ''} onChange={e => setFilters(f => ({ ...f, departure_date_from: e.target.value || undefined, page: 1 }))} />
          </div>
          <div className="filter-group">
            <label>To Date</label>
            <input type="date" className="filter-input" value={filters.departure_date_to || ''} onChange={e => setFilters(f => ({ ...f, departure_date_to: e.target.value || undefined, page: 1 }))} />
          </div>
        </div>
        <DataTable<TravelRequestResponse>
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No travel requests found."
          actions={(row) => (
            <div className="actions">
              <button className="action-btn" title="View" onClick={() => navigate(`/requests/${row.id}`)}>👁</button>
              <button className="action-btn" title="Edit" disabled={row.status !== 'DRAFT'} onClick={() => openEdit(row)}>✏️</button>
              <button className="action-btn" title="Delete" disabled={row.status !== 'DRAFT'} onClick={() => handleDelete(row)}>🗑️</button>
            </div>
          )}
        />
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Request' : 'New Travel Request'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">Employee <span className="required">*</span></label>
                  <select className="form-select" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                    <option value="">Select employee...</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Departure Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.departure_date} onChange={e => setForm(f => ({ ...f, departure_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Return Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.return_date} onChange={e => setForm(f => ({ ...f, return_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Origin City <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.origin_city} onChange={e => setForm(f => ({ ...f, origin_city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Origin State <span className="required">*</span></label>
                  <input type="text" className="form-input" maxLength={2} value={form.origin_state} onChange={e => setForm(f => ({ ...f, origin_state: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination City <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.destination_city} onChange={e => setForm(f => ({ ...f, destination_city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination State <span className="required">*</span></label>
                  <input type="text" className="form-input" maxLength={2} value={form.destination_state} onChange={e => setForm(f => ({ ...f, destination_state: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Business Purpose <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.business_purpose} onChange={e => setForm(f => ({ ...f, business_purpose: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Center <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.cost_center} onChange={e => setForm(f => ({ ...f, cost_center: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Project Code</label>
                  <input type="text" className="form-input" value={form.project_code || ''} onChange={e => setForm(f => ({ ...f, project_code: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Flight Cost <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.estimated_flight_cost} onChange={e => setForm(f => ({ ...f, estimated_flight_cost: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Hotel Cost <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.estimated_hotel_cost} onChange={e => setForm(f => ({ ...f, estimated_hotel_cost: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Car Cost</label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.estimated_car_cost || 0} onChange={e => setForm(f => ({ ...f, estimated_car_cost: Number(e.target.value) || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Flight Preference</label>
                  <select className="form-select" value={form.flight_preference} onChange={e => setForm(f => ({ ...f, flight_preference: e.target.value as FlightPreference }))}>
                    {FLIGHT_PREFERENCE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.hotel_required} onChange={e => setForm(f => ({ ...f, hotel_required: e.target.checked }))} />
                    Hotel Required
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.car_required} onChange={e => setForm(f => ({ ...f, car_required: e.target.checked }))} />
                    Car Required
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}