import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { QuoteResponse, QuoteListParams, QUOTE_STATUS_OPTIONS, CreateQuoteRequest, UpdateQuoteRequest } from '../types';
import { get_quotes, create_quote, update_quote } from '../api-client';

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<QuoteResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<QuoteListParams>({});
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingQuote, setEditingQuote] = useState<QuoteResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateQuoteRequest>({
    request_id: '',
    company_id: '',
    unit_price: 0,
    availability: '',
    delivery_time: ''
  });
  const [updateForm, setUpdateForm] = useState<UpdateQuoteRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadQuotes = async (params: QuoteListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_quotes(params);
      setQuotes(response.items);
      setTotal(response.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotes(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (field: keyof QuoteListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value || undefined
    }));
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_quote(createForm);
      setShowCreateModal(false);
      setCreateForm({
        request_id: '',
        company_id: '',
        unit_price: 0,
        availability: '',
        delivery_time: ''
      });
      setToast('Quote created successfully');
      loadQuotes(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuote) return;
    
    setSubmitting(true);
    try {
      await update_quote(editingQuote.id, updateForm);
      setEditingQuote(null);
      setUpdateForm({});
      setToast('Quote updated successfully');
      loadQuotes(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (quote: QuoteResponse) => {
    setEditingQuote(quote);
    setUpdateForm({
      unit_price: quote.unit_price,
      availability: quote.availability,
      delivery_time: quote.delivery_time,
      status: quote.status,
      notes: quote.notes
    });
  };

  const getStatusPill = (status: string) => {
    return (
      <span className={`status-pill status-${status}`}>
        {status}
      </span>
    );
  };

  const columns: Column<QuoteResponse>[] = [
    { key: 'quote_number', header: 'Quote #' },
    { 
      key: 'request_id', 
      header: 'Request',
      render: (value) => `Req ${String(value).slice(0, 8)}...`
    },
    { 
      key: 'unit_price', 
      header: 'Unit Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { 
      key: 'total_price', 
      header: 'Total Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { key: 'availability', header: 'Availability' },
    { key: 'delivery_time', header: 'Delivery Time' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, quote) => (
        <button 
          className="btn btn-secondary"
          onClick={(e) => {
            e.stopPropagation();
            openEditModal(quote);
          }}
        >
          Edit
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quotes</h1>
        <p className="page-subtitle">Manage price quotes for parts requests</p>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="filters-grid" style={{ display: 'flex', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {QUOTE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Request ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="Filter by request ID"
                value={filters.request_id || ''}
                onChange={(e) => handleFilterChange('request_id', e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Quote
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          Error loading quotes: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Price Quotes ({total} total)</h2>
        </div>
        <DataTable
          data={quotes}
          columns={columns}
          loading={loading}
          emptyMessage="No quotes found. Create your first quote to get started."
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Quote</h2>
              <button className="close-button" onClick={() => setShowCreateModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreateQuote}>
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">Request ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.request_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, request_id: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.company_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, company_id: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit Price *</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    min="0"
                    required
                    value={createForm.unit_price}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, unit_price: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Availability *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.availability}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, availability: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Time *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.delivery_time}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, delivery_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Expires At</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.expires_at || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, expires_at: e.target.value }))}
                  />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Quote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingQuote && (
        <div className="modal-overlay" onClick={() => setEditingQuote(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Quote</h2>
              <button className="close-button" onClick={() => setEditingQuote(null)}>
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateQuote}>
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">Unit Price</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    min="0"
                    value={updateForm.unit_price || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, unit_price: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Availability</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.availability || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, availability: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Time</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.delivery_time || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, delivery_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={updateForm.status || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">Select Status</option>
                    {QUOTE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Expires At</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={updateForm.expires_at || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, expires_at: e.target.value }))}
                  />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={updateForm.notes || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingQuote(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Quote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}