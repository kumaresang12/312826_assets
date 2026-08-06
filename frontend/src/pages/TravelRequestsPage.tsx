import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_travel_requests, 
  create_travel_request, 
  update_travel_request, 
  delete_travel_request,
  submit_travel_request 
} from '../api-client';
import type { 
  TravelRequestResponse, 
  TravelRequestListParams, 
  TravelRequestCreate,
  TravelRequestUpdate,
  TravelRequestStatus,
  FlightClass
} from '../types';
import { TRAVEL_REQUEST_STATUS_OPTIONS, FLIGHT_CLASS_OPTIONS } from '../types';

function TravelRequestsPage() {
  const [requests, setRequests] = useState<TravelRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState<TravelRequestResponse | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<TravelRequestListParams>({
    status: searchParams.get('status') as TravelRequestStatus || undefined,
    traveler_email: searchParams.get('traveler_email') || undefined,
    department: searchParams.get('department') || undefined,
    destination: searchParams.get('destination') || undefined,
    page: 1,
    page_size: 20
  });

  const [createForm, setCreateForm] = useState<TravelRequestCreate>({
    traveler_email: '',
    traveler_name: '',
    purpose: '',
    departure_date: '',
    return_date: '',
    origin: '',
    destination: '',
    department: '',
    cost_center: '',
    flight_class: 'economy',
    hotel_rating: 3,
    estimated_cost: 0,
    notes: ''
  });

  const [editForm, setEditForm] = useState<TravelRequestUpdate>({});

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await get_travel_requests(filters);
      setRequests(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateFilters = (newFilters: Partial<TravelRequestListParams>) => {
    const updated = { ...filters, ...newFilters, page: 1 };
    setFilters(updated);
    
    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value && value !== '') {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRequest = await create_travel_request(createForm);
      setRequests([newRequest, ...requests]);
      setShowCreateModal(false);
      setCreateForm({
        traveler_email: '',
        traveler_name: '',
        purpose: '',
        departure_date: '',
        return_date: '',
        origin: '',
        destination: '',
        department: '',
        cost_center: '',
        flight_class: 'economy',
        hotel_rating: 3,
        estimated_cost: 0,
        notes: ''
      });
      setToast('Travel request created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    
    try {
      const updated = await update_travel_request(editingRequest.id, editForm);
      setRequests(requests.map(r => r.id === updated.id ? updated : r));
      setShowEditModal(false);
      setEditingRequest(null);
      setEditForm({});
      setToast('Travel request updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this travel request?')) return;
    
    try {
      await delete_travel_request(id);
      setRequests(requests.filter(r => r.id !== id));
      setToast('Travel request deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSubmit = async (id: string) => {
    setSubmitting(id);
    try {
      const updated = await submit_travel_request(id);
      setRequests(requests.map(r => r.id === updated.id ? updated : r));
      setToast('Travel request submitted for approval');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(null);
    }
  };

  const openEditModal = (request: TravelRequestResponse) => {
    setEditingRequest(request);
    setEditForm({
      purpose: request.purpose,
      departure_date: request.departure_date,
      return_date: request.return_date,
      origin: request.origin,
      destination: request.destination,
      flight_class: request.flight_class,
      hotel_rating: request.hotel_rating,
      estimated_cost: request.estimated_cost,
      notes: request.notes || ''
    });
    setShowEditModal(true);
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  const columns: Column<TravelRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'traveler_name', header: 'Traveler' },
    { key: 'destination', header: 'Destination' },
    { 
      key: 'departure_date', 
      header: 'Departure',
      render: (value) => formatDate(value as string)
    },
    { 
      key: 'return_date', 
      header: 'Return',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'estimated_cost',
      header: 'Estimated Cost',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            onClick={() => navigate(`/requests/${row.id}`)}
            className="btn btn-sm btn-secondary"
          >
            Details
          </button>
          <button 
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button 
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
          {row.status === 'draft' && (
            <button 
              onClick={() => handleSubmit(row.id)}
              disabled={submitting === row.id}
              className="btn btn-sm btn-primary"
            >
              {submitting === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Travel Requests</h3>
        <div className="filters">
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Request
          </button>
          <button onClick={loadRequests} className="btn btn-secondary">
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              value={filters.status || ''}
              onChange={(e) => updateFilters({ status: e.target.value as TravelRequestStatus || undefined })}
              className="form-select"
            >
              <option value="">All</option>
              {TRAVEL_REQUEST_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Traveler Email</label>
            <input
              type="email"
              value={filters.traveler_email || ''}
              onChange={(e) => updateFilters({ traveler_email: e.target.value || undefined })}
              className="form-input"
              placeholder="Enter email..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department</label>
            <input
              type="text"
              value={filters.department || ''}
              onChange={(e) => updateFilters({ department: e.target.value || undefined })}
              className="form-input"
              placeholder="Enter department..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Destination</label>
            <input
              type="text"
              value={filters.destination || ''}
              onChange={(e) => updateFilters({ destination: e.target.value || undefined })}
              className="form-input"
              placeholder="Enter destination..."
            />
          </div>
        </div>

        {error && <div className="error">Error: {error}</div>}

        <DataTable
          data={requests}
          columns={columns}
          loading={loading}
          emptyMessage="No travel requests found."
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Travel Request</h3>
            </div>
            
            <form onSubmit={handleCreate}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Traveler Email *</label>
                  <input
                    type="email"
                    required
                    value={createForm.traveler_email}
                    onChange={(e) => setCreateForm({...createForm, traveler_email: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Traveler Name *</label>
                  <input
                    type="text"
                    required
                    value={createForm.traveler_name}
                    onChange={(e) => setCreateForm({...createForm, traveler_name: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Departure Date *</label>
                  <input
                    type="date"
                    required
                    value={createForm.departure_date}
                    onChange={(e) => setCreateForm({...createForm, departure_date: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Return Date *</label>
                  <input
                    type="date"
                    required
                    value={createForm.return_date}
                    onChange={(e) => setCreateForm({...createForm, return_date: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Origin *</label>
                  <input
                    type="text"
                    required
                    value={createForm.origin}
                    onChange={(e) => setCreateForm({...createForm, origin: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Destination *</label>
                  <input
                    type="text"
                    required
                    value={createForm.destination}
                    onChange={(e) => setCreateForm({...createForm, destination: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    required
                    value={createForm.department}
                    onChange={(e) => setCreateForm({...createForm, department: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Cost Center *</label>
                  <input
                    type="text"
                    required
                    value={createForm.cost_center}
                    onChange={(e) => setCreateForm({...createForm, cost_center: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Flight Class</label>
                  <select
                    value={createForm.flight_class}
                    onChange={(e) => setCreateForm({...createForm, flight_class: e.target.value as FlightClass})}
                    className="form-select"
                  >
                    {FLIGHT_CLASS_OPTIONS.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Hotel Rating</label>
                  <select
                    value={createForm.hotel_rating}
                    onChange={(e) => setCreateForm({...createForm, hotel_rating: Number(e.target.value)})}
                    className="form-select"
                  >
                    {[1, 2, 3, 4, 5].map(rating => (
                      <option key={rating} value={rating}>{rating} Star</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Cost</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={createForm.estimated_cost}
                    onChange={(e) => setCreateForm({...createForm, estimated_cost: Number(e.target.value)})}
                    className="form-input"
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Purpose *</label>
                  <textarea
                    required
                    value={createForm.purpose}
                    onChange={(e) => setCreateForm({...createForm, purpose: e.target.value})}
                    className="form-textarea"
                    rows={3}
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea
                    value={createForm.notes}
                    onChange={(e) => setCreateForm({...createForm, notes: e.target.value})}
                    className="form-textarea"
                    rows={3}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRequest && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Travel Request</h3>
            </div>
            
            <form onSubmit={handleEdit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Departure Date</label>
                  <input
                    type="date"
                    value={editForm.departure_date || ''}
                    onChange={(e) => setEditForm({...editForm, departure_date: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Return Date</label>
                  <input
                    type="date"
                    value={editForm.return_date || ''}
                    onChange={(e) => setEditForm({...editForm, return_date: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Origin</label>
                  <input
                    type="text"
                    value={editForm.origin || ''}
                    onChange={(e) => setEditForm({...editForm, origin: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Destination</label>
                  <input
                    type="text"
                    value={editForm.destination || ''}
                    onChange={(e) => setEditForm({...editForm, destination: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Flight Class</label>
                  <select
                    value={editForm.flight_class || ''}
                    onChange={(e) => setEditForm({...editForm, flight_class: e.target.value as FlightClass})}
                    className="form-select"
                  >
                    <option value="">Select...</option>
                    {FLIGHT_CLASS_OPTIONS.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Hotel Rating</label>
                  <select
                    value={editForm.hotel_rating || ''}
                    onChange={(e) => setEditForm({...editForm, hotel_rating: Number(e.target.value)})}
                    className="form-select"
                  >
                    <option value="">Select...</option>
                    {[1, 2, 3, 4, 5].map(rating => (
                      <option key={rating} value={rating}>{rating} Star</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Cost</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editForm.estimated_cost || ''}
                    onChange={(e) => setEditForm({...editForm, estimated_cost: Number(e.target.value)})}
                    className="form-input"
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Purpose</label>
                  <textarea
                    value={editForm.purpose || ''}
                    onChange={(e) => setEditForm({...editForm, purpose: e.target.value})}
                    className="form-textarea"
                    rows={3}
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                    className="form-textarea"
                    rows={3}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default TravelRequestsPage;