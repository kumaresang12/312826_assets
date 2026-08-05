import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_purchase_requests, create_purchase_request, update_purchase_request, approve_purchase_request, reject_purchase_request, get_inventory_items } from '../api-client';
import type { PurchaseRequestResponse, PurchaseRequestListParams, CreatePurchaseRequestInput, InventoryItemResponse } from '../types';
import { PRIORITY_OPTIONS, REQUEST_STATUS_OPTIONS } from '../types';

function PurchaseRequestsPage() {
  const [requests, setRequests] = useState<PurchaseRequestResponse[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PurchaseRequestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PurchaseRequestResponse | null>(null);
  const [showApproveModal, setShowApproveModal] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [approvalComments, setApprovalComments] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [form, setForm] = useState<CreatePurchaseRequestInput>({
    inventory_item_id: '',
    requested_qty: 1,
    cost_center: '',
    justification: '',
    priority: 'normal'
  });

  const loadData = async (params: PurchaseRequestListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_purchase_requests(params);
      setRequests(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadInventoryItems = async () => {
    try {
      const data = await get_inventory_items();
      setInventoryItems(data.items);
    } catch (err) {
      console.error('Failed to load inventory items:', err);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadInventoryItems();
  }, []);

  const handleFilterChange = (key: keyof PurchaseRequestListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' || value === 'all' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRequest) {
        const updated = await update_purchase_request(editingRequest.id, form);
        setRequests(requests.map(req => req.id === editingRequest.id ? updated : req));
        setToast('Request updated successfully');
      } else {
        const created = await create_purchase_request(form);
        setRequests([...requests, created]);
        setToast('Request created successfully');
      }
      closeModal();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const updated = await approve_purchase_request(id, approvalComments);
      setRequests(requests.map(req => req.id === id ? updated : req));
      setToast('Request approved successfully');
      setShowApproveModal(null);
      setApprovalComments('');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleReject = async (id: string) => {
    try {
      const updated = await reject_purchase_request(id, rejectionReason);
      setRequests(requests.map(req => req.id === id ? updated : req));
      setToast('Request rejected');
      setShowRejectModal(null);
      setRejectionReason('');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (request: PurchaseRequestResponse) => {
    setEditingRequest(request);
    setForm({
      inventory_item_id: request.inventory_item_id,
      requested_qty: request.requested_qty,
      cost_center: request.cost_center,
      justification: request.justification || '',
      priority: request.priority
    });
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingRequest(null);
    setForm({
      inventory_item_id: '',
      requested_qty: 1,
      cost_center: '',
      justification: '',
      priority: 'normal'
    });
  };

  const getPriorityPill = (priority: string) => {
    const classes = {
      critical: 'pill pill-red',
      high: 'pill pill-orange',
      normal: 'pill pill-blue',
      low: 'pill pill-gray'
    };
    return <span className={classes[priority as keyof typeof classes]}>{priority}</span>;
  };

  const getStatusPill = (status: string) => {
    const classes = {
      pending: 'pill pill-yellow',
      approved: 'pill pill-green',
      rejected: 'pill pill-red',
      released: 'pill pill-blue'
    };
    return <span className={classes[status as keyof typeof classes]}>{status}</span>;
  };

  const columns: Column<PurchaseRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'sku_code', header: 'SKU Code' },
    { key: 'requested_qty', header: 'Qty' },
    { key: 'priority', header: 'Priority', render: (value) => getPriorityPill(String(value)) },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
    { key: 'total_amount', header: 'Amount', render: (value) => `$${Number(value).toLocaleString()}` },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => handleEdit(row)}>✏️</button>
          {row.status === 'pending' && (
            <>
              <button 
                className="btn btn-success"
                onClick={() => setShowApproveModal(row.id)}
              >
                Approve
              </button>
              <button 
                className="btn btn-danger"
                onClick={() => setShowRejectModal(row.id)}
              >
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Purchase Requests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Create Request
        </button>
      </div>

      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || 'all'}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="all">All Status</option>
          {REQUEST_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.priority || 'all'}
          onChange={(e) => handleFilterChange('priority', e.target.value)}
        >
          <option value="all">All Priorities</option>
          {PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          🔄
        </button>
      </div>

      {error && (
        <div className="toast toast-error">
          {error}
        </div>
      )}

      <DataTable 
        data={requests}
        columns={columns}
        loading={loading}
        emptyMessage="No purchase requests found."
      />

      {(showCreateModal || editingRequest) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRequest ? 'Edit Request' : 'Create Request'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Inventory Item *</label>
                  <select
                    className="form-select"
                    required
                    value={form.inventory_item_id}
                    onChange={(e) => setForm({...form, inventory_item_id: e.target.value})}
                  >
                    <option value="">Select item...</option>
                    {inventoryItems.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.sku_code} - {item.description}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Qty *</label>
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    required
                    value={form.requested_qty}
                    onChange={(e) => setForm({...form, requested_qty: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Center *</label>
                  <input
                    className="form-input"
                    required
                    value={form.cost_center}
                    onChange={(e) => setForm({...form, cost_center: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Justification</label>
                  <textarea
                    className="form-textarea"
                    value={form.justification}
                    onChange={(e) => setForm({...form, justification: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({...form, priority: e.target.value as 'critical' | 'high' | 'normal' | 'low'})}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingRequest ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Request</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Comments *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={approvalComments}
                  onChange={(e) => setApprovalComments(e.target.value)}
                  placeholder="Enter approval comments..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(null)}>
                Cancel
              </button>
              <button 
                className="btn btn-success"
                onClick={() => handleApprove(showApproveModal)}
                disabled={!approvalComments.trim()}
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Request</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter rejection reason..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(null)}>
                Cancel
              </button>
              <button 
                className="btn btn-danger"
                onClick={() => handleReject(showRejectModal)}
                disabled={!rejectionReason.trim()}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default PurchaseRequestsPage;