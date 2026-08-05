import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_warehouse_receipts, create_warehouse_receipt, update_warehouse_receipt, get_purchase_requests } from '../api-client';
import type { WarehouseReceiptResponse, WarehouseReceiptListParams, CreateWarehouseReceiptInput, PurchaseRequestResponse } from '../types';
import { RECEIPT_STATUS_OPTIONS } from '../types';

function WarehouseReceiptsPage() {
  const [receipts, setReceipts] = useState<WarehouseReceiptResponse[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WarehouseReceiptListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<WarehouseReceiptResponse | null>(null);
  const [form, setForm] = useState<CreateWarehouseReceiptInput>({
    purchase_request_id: '',
    expected_date: '',
    received_qty: null,
    variance_notes: null,
    inspection_notes: null
  });

  const loadData = async (params: WarehouseReceiptListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_warehouse_receipts(params);
      setReceipts(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPurchaseRequests = async () => {
    try {
      const data = await get_purchase_requests({ status: 'approved' });
      setPurchaseRequests(data.items);
    } catch (err) {
      console.error('Failed to load purchase requests:', err);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadPurchaseRequests();
  }, []);

  const handleFilterChange = (key: keyof WarehouseReceiptListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' || value === 'all' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingReceipt) {
        const updated = await update_warehouse_receipt(editingReceipt.id, form);
        setReceipts(receipts.map(receipt => receipt.id === editingReceipt.id ? updated : receipt));
        setToast('Receipt updated successfully');
      } else {
        const created = await create_warehouse_receipt(form);
        setReceipts([...receipts, created]);
        setToast('Receipt created successfully');
      }
      closeModal();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (receipt: WarehouseReceiptResponse) => {
    setEditingReceipt(receipt);
    setForm({
      purchase_request_id: receipt.purchase_request_id,
      expected_date: receipt.expected_date,
      received_qty: receipt.received_qty,
      variance_notes: receipt.variance_notes,
      inspection_notes: receipt.inspection_notes
    });
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingReceipt(null);
    setForm({
      purchase_request_id: '',
      expected_date: '',
      received_qty: null,
      variance_notes: null,
      inspection_notes: null
    });
  };

  const getStatusPill = (status: string) => {
    const classes = {
      pending: 'pill pill-gray',
      received: 'pill pill-blue',
      inspected: 'pill pill-yellow',
      posted: 'pill pill-green'
    };
    return <span className={classes[status as keyof typeof classes]}>{status}</span>;
  };

  const columns: Column<WarehouseReceiptResponse>[] = [
    { key: 'receipt_number', header: 'Receipt #' },
    { key: 'request_number', header: 'Request #' },
    { key: 'sku_code', header: 'SKU Code' },
    { key: 'expected_qty', header: 'Expected Qty' },
    { key: 'expected_date', header: 'Expected Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => handleEdit(row)}>✏️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Warehouse Receipts</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Create Receipt
        </button>
      </div>

      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || 'all'}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="all">All Status</option>
          {RECEIPT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <input
          className="filter-input"
          placeholder="Purchase Request ID..."
          value={filters.purchase_request_id || ''}
          onChange={(e) => handleFilterChange('purchase_request_id', e.target.value)}
        />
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
        data={receipts}
        columns={columns}
        loading={loading}
        emptyMessage="No warehouse receipts found."
      />

      {(showCreateModal || editingReceipt) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingReceipt ? 'Edit Receipt' : 'Create Receipt'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Purchase Request *</label>
                  <select
                    className="form-select"
                    required
                    value={form.purchase_request_id}
                    onChange={(e) => setForm({...form, purchase_request_id: e.target.value})}
                  >
                    <option value="">Select request...</option>
                    {purchaseRequests.map(req => (
                      <option key={req.id} value={req.id}>
                        {req.request_number} - {req.sku_code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Date *</label>
                  <input
                    className="form-input"
                    type="date"
                    required
                    value={form.expected_date}
                    onChange={(e) => setForm({...form, expected_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Received Qty</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    value={form.received_qty || ''}
                    onChange={(e) => setForm({...form, received_qty: e.target.value ? Number(e.target.value) : null})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Variance Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.variance_notes || ''}
                    onChange={(e) => setForm({...form, variance_notes: e.target.value || null})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Inspection Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.inspection_notes || ''}
                    onChange={(e) => setForm({...form, inspection_notes: e.target.value || null})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingReceipt ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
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

export default WarehouseReceiptsPage;