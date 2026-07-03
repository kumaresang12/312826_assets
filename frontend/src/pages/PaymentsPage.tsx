import React, { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_payments, get_students, create_payment } from '../api-client'
import type { Payment, PaymentCreate, PaymentsListParams, Student } from '../types'
import { PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState<PaymentsListParams>({});
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const loadData = async (params: PaymentsListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_payments(params);
      setPayments(data.items);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const data = await get_students({ page_size: 100 });
      setStudents(data.items);
    } catch (e) {
      console.error('Failed to load students:', e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadStudents();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const updateFilters = (newFilters: Partial<PaymentsListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: PaymentCreate = {
      student_id: formData.get('student_id') as string,
      amount: Number(formData.get('amount')),
      payment_type: formData.get('payment_type') as 'enrollment_deposit' | 'housing_deposit' | 'tuition' | 'fees',
      payment_method: formData.get('payment_method') as 'credit_card' | 'debit_card' | 'bank_transfer' | 'check'
    };
    
    try {
      await create_payment(data);
      setShowCreateModal(false);
      setToast('Payment processed successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const columns: Column<Payment>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (value: Payment[keyof Payment]) => getStudentName(String(value))
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value: Payment[keyof Payment]) => formatCurrency(Number(value))
    },
    { key: 'payment_type', header: 'Type' },
    { key: 'payment_method', header: 'Method', render: (value: Payment[keyof Payment]) => String(value || 'N/A') },
    {
      key: 'status',
      header: 'Status',
      render: (value: Payment[keyof Payment]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value: Payment[keyof Payment]) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'processed_at', 
      header: 'Processed',
      render: (value: Payment[keyof Payment]) => value ? new Date(String(value)).toLocaleDateString() : 'Pending'
    }
  ];

  if (loading && payments.length === 0) {
    return <div className="loading">Loading payments...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <p className="page-subtitle">Manage student payment transactions</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search by student..."
            className="input"
            value={filters.student_id || ''}
            onChange={(e) => updateFilters({ student_id: e.target.value || undefined })}
          />
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value || undefined })}
          >
            <option value="">All Status</option>
            {PAYMENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Process Payment
          </button>
        </div>

        {error && <div className="toast error">{error}</div>}

        <DataTable data={payments} columns={columns} />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}

        {payments.length === 0 && !loading && (
          <div className="empty-state">
            <p>No payments found.</p>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Process Payment</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select name="student_id" className="form-select" required>
                  <option value="">Select Student</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input 
                  type="number" 
                  name="amount" 
                  className="form-input" 
                  min="0" 
                  step="0.01" 
                  placeholder="0.00"
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Type *</label>
                <select name="payment_type" className="form-select" required>
                  <option value="">Select Type</option>
                  {PAYMENT_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method *</label>
                <select name="payment_method" className="form-select" required>
                  <option value="">Select Method</option>
                  {PAYMENT_METHOD_OPTIONS.map(m => (
                    <option key={m} value={m}>{m.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Process Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}