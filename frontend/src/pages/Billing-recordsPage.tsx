import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_billing_records, create_billing_record, update_billing_record, delete_billing_record, list_customers } from '../api-client';
import type { BillingRecordResponse, BillingRecordCreateRequest, BillingRecordUpdateRequest, BillingListParams, CustomerResponse } from '../types';
import { BILLING_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function BillingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<BillingRecordResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<BillingListParams>({
    customer_id: searchParams.get('customer_id') || undefined,
    status: (searchParams.get('status') as BillingListParams['status']) || undefined,
    date_from: '',
    date_to: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<BillingRecordResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<BillingRecordCreateRequest>({
    customer_id: '',
    billing_period_start: '',
    billing_period_end: '',
    amount: 0,
    tax_amount: 0,
    due_date: '',
    payment_method: undefined,
    notes: ''
  });
  const loadRecords = async (params: BillingListParams) => {
    setLoading(true);
    try {
      const res = await list_billing_records(params);
      setRecords(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const res = await list_customers({ page_size: 100 });
      setCustomers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadCustomers();
  }, []);
  useEffect(() => {
    loadRecords(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    try {
      await create_billing_record(form);
      showToast('Invoice created successfully', 'success');
      setShowModal(false);
      resetForm();
      loadRecords(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingRecord) return;
    try {
      const updateData: BillingRecordUpdateRequest = {
        amount: form.amount,
        tax_amount: form.tax_amount,
        due_date: form.due_date,
        payment_method: form.payment_method,
        notes: form.notes
      };
      await update_billing_record(editingRecord.id, updateData);
      showToast('Invoice updated successfully', 'success');
      setShowModal(false);
      setEditingRecord(null);
      resetForm();
      loadRecords(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await delete_billing_record(id);
      showToast('Invoice deleted successfully', 'success');
      loadRecords(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (record: BillingRecordResponse, newStatus: BillingRecordResponse['status']) => {
    try {
      await update_billing_record(record.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadRecords(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (record: BillingRecordResponse) => {
    setEditingRecord(record);
    setForm({
      customer_id: record.customer_id,
      billing_period_start: record.billing_period_start,
      billing_period_end: record.billing_period_end,
      amount: record.amount,
      tax_amount: record.tax_amount,
      due_date: record.due_date,
      payment_method: record.payment_method,
      notes: record.notes || ''
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      customer_id: '',
      billing_period_start: '',
      billing_period_end: '',
      amount: 0,
      tax_amount: 0,
      due_date: '',
      payment_method: undefined,
      notes: ''
    });
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const columns: Column<BillingRecordResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'billing_period_start', header: 'Period Start', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'total_amount', header: 'Total', render: v => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select
        className={`pill pill-${row.status}`}
        value={row.status}
        onChange={e => handleStatusChange(row, e.target.value as BillingRecordResponse['status'])}
        onClick={e => e.stopPropagation()}
        style={{ border: 'none', cursor: 'pointer', background: 'inherit' }}
      >
        {BILLING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingRecord(null); setShowModal(true); }}>
          + New Invoice
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Customer</label>
          <select
            className="filter-select"
            value={filters.customer_id || ''}
            onChange={e => setFilters(f => ({ ...f, customer_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Customers</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as BillingListParams['status'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {BILLING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_from || ''}
            onChange={e => setFilters(f => ({ ...f, date_from: e.target.value, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_to || ''}
            onChange={e => setFilters(f => ({ ...f, date_to: e.target.value, page: 1 }))}
          />
        </div>
      </div>
      <DataTable
        data={records}
        columns={columns}
        loading={loading}
        onRowClick={row => navigate(`/billing/${row.id}`)}
        emptyMessage="No billing records found"
        actions={row => (
          <div className="table-actions">
            <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </div>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {records.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingRecord ? 'Edit Invoice' : 'New Invoice'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                {!editingRecord && (
                  <div className="form-group full-width">
                    <label className="form-label">Customer <span className="required">*</span></label>
                    <select className="form-select" value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}>
                      <option value="">Select customer...</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Period Start <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.billing_period_start} onChange={e => setForm(f => ({ ...f, billing_period_start: e.target.value }))} disabled={!!editingRecord} />
                </div>
                <div className="form-group">
                  <label className="form-label">Period End <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.billing_period_end} onChange={e => setForm(f => ({ ...f, billing_period_end: e.target.value }))} disabled={!!editingRecord} />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax Amount</label>
                  <input className="form-input" type="number" step="0.01" value={form.tax_amount || 0} onChange={e => setForm(f => ({ ...f, tax_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select className="form-select" value={form.payment_method || ''} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as BillingRecordCreateRequest['payment_method'] || undefined }))}>
                    <option value="">Select...</option>
                    {PAYMENT_METHOD_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingRecord ? handleUpdate : handleCreate}>
                {editingRecord ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}