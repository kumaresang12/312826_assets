import { useEffect, useState } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_transactions, create_transaction, update_transaction, delete_transaction, get_customers } from '../api-client';
import type { 
  TransactionResponse, 
  TransactionListParams, 
  TransactionRequest,
  CustomerResponse,
  TransactionType,
  GstRate
} from '../types';
import { TRANSACTION_TYPE_OPTIONS, GST_RATE_OPTIONS } from '../types';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<TransactionResponse | null>(null);
  const [filters, setFilters] = useState<TransactionListParams>({});
  const [form, setForm] = useState<TransactionRequest>({
    invoice_number: '',
    transaction_date: '',
    customer_id: '',
    transaction_type: 'sale',
    amount: 0,
    gst_rate: 18,
    hsn_code: '',
    description: '',
    place_of_supply: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadTransactions = async (params: TransactionListParams = {}) => {
    try {
      const response = await get_transactions(params);
      setTransactions(response.data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 100 });
      setCustomers(response.data);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  useEffect(() => {
    loadTransactions(filters);
  }, [filters]);

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleFilterChange = (key: keyof TransactionListParams, value: string | GstRate[]) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleGstRateFilter = (rate: GstRate, checked: boolean) => {
    setFilters(prev => {
      const currentRates = prev.gst_rate || [];
      const newRates = checked 
        ? [...currentRates, rate]
        : currentRates.filter(r => r !== rate);
      return {
        ...prev,
        gst_rate: newRates.length > 0 ? newRates : undefined
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTransaction) {
        await update_transaction(editingTransaction.id, form);
        setToast('Transaction updated successfully');
      } else {
        await create_transaction(form);
        setToast('Transaction created successfully');
      }
      setShowModal(false);
      setEditingTransaction(null);
      loadTransactions(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (transaction: TransactionResponse) => {
    setForm({
      invoice_number: transaction.invoice_number,
      transaction_date: transaction.transaction_date,
      customer_id: transaction.customer_id,
      transaction_type: transaction.transaction_type,
      amount: transaction.amount,
      gst_rate: transaction.gst_rate,
      hsn_code: transaction.hsn_code,
      description: transaction.description || '',
      place_of_supply: transaction.place_of_supply || ''
    });
    setEditingTransaction(transaction);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) return;
    
    setDeleting(id);
    try {
      await delete_transaction(id);
      setToast('Transaction deleted successfully');
      loadTransactions(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleCreate = () => {
    setForm({
      invoice_number: '',
      transaction_date: new Date().toISOString().split('T')[0],
      customer_id: '',
      transaction_type: 'sale',
      amount: 0,
      gst_rate: 18,
      hsn_code: '',
      description: '',
      place_of_supply: ''
    });
    setEditingTransaction(null);
    setShowModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const columns: Column<TransactionResponse>[] = [
    { key: 'invoice_number', header: 'Invoice Number' },
    { 
      key: 'transaction_date', 
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString('en-GB')
    },
    { key: 'customer_name', header: 'Customer' },
    { 
      key: 'transaction_type', 
      header: 'Type',
      render: (value) => (
        <span className={`badge badge-${String(value).replace('_', '-')}`}>
          {String(value).replace('_', ' ').toUpperCase()}
        </span>
      )
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    { key: 'gst_rate', header: 'GST Rate', render: (value) => `${value}%` },
    { 
      key: 'gst_amount', 
      header: 'GST Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    { 
      key: 'total_amount', 
      header: 'Total',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading transactions...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Transactions</h1>
            <p className="page-subtitle">Manage sales, purchases, and GST transactions</p>
          </div>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add Transaction
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search transactions..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value as TransactionType)}
          >
            <option value="">All Types</option>
            {TRANSACTION_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type.replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">GST Rates</label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {GST_RATE_OPTIONS.map(rate => (
              <label key={rate} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <input
                  type="checkbox"
                  checked={filters.gst_rate?.includes(rate) || false}
                  onChange={(e) => handleGstRateFilter(rate, e.target.checked)}
                />
                {rate}%
              </label>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable data={transactions} columns={columns} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTransaction ? 'Edit Transaction' : 'Create Transaction'}
              </h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Invoice Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.invoice_number}
                    onChange={(e) => setForm(prev => ({ ...prev, invoice_number: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Transaction Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.transaction_date}
                    onChange={(e) => setForm(prev => ({ ...prev, transaction_date: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-control"
                    value={form.customer_id}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Transaction Type *</label>
                  <select
                    className="form-control"
                    value={form.transaction_type}
                    onChange={(e) => setForm(prev => ({ ...prev, transaction_type: e.target.value as TransactionType }))}
                    required
                  >
                    {TRANSACTION_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    value={form.amount}
                    onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">GST Rate *</label>
                  <select
                    className="form-control"
                    value={form.gst_rate}
                    onChange={(e) => setForm(prev => ({ ...prev, gst_rate: Number(e.target.value) as GstRate }))}
                    required
                  >
                    {GST_RATE_OPTIONS.map(rate => (
                      <option key={rate} value={rate}>{rate}%</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">HSN Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.hsn_code}
                    onChange={(e) => setForm(prev => ({ ...prev, hsn_code: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control textarea"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Place of Supply</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.place_of_supply}
                    onChange={(e) => setForm(prev => ({ ...prev, place_of_supply: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTransaction ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}