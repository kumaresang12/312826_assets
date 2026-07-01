import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_transaction } from '../api-client';
import type { TransactionResponse } from '../types';
export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<TransactionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_transaction(id);
        setTransaction(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const formatCurrency = (val: number, currency: string) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR' }).format(val);
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'credit': return 'pill-green';
      case 'debit': return 'pill-red';
      case 'transfer': return 'pill-blue';
      default: return 'pill-gray';
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'pending': return 'pill-yellow';
      case 'failed': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  if (loading) {
    return (
      <div className="card">
        <div className="loading"><div className="spinner" />Loading transaction...</div>
      </div>
    );
  }
  if (error || !transaction) {
    return (
      <div className="card">
        <p style={{ color: 'var(--danger)' }}>Error: {error || 'Transaction not found'}</p>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Transaction Details</h3>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Reference Number</span>
            <span className="detail-value">{transaction.reference_number}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Transaction Date</span>
            <span className="detail-value">{formatDate(transaction.transaction_date)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Type</span>
            <span className="detail-value"><span className={`pill ${getTypePillClass(transaction.transaction_type)}`}>{transaction.transaction_type}</span></span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Amount</span>
            <span className="detail-value">{formatCurrency(transaction.amount, transaction.currency)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Currency</span>
            <span className="detail-value">{transaction.currency}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className="detail-value"><span className={`pill ${getStatusPillClass(transaction.status)}`}>{transaction.status}</span></span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Description</span>
            <span className="detail-value">{transaction.description}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Account ID</span>
            <span className="detail-value">{transaction.account_id}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Counterparty Name</span>
            <span className="detail-value">{transaction.counterparty_name || '-'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Counterparty Account</span>
            <span className="detail-value">{transaction.counterparty_account || '-'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created At</span>
            <span className="detail-value">{formatDate(transaction.created_at)}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        </div>
      </div>
    </div>
  );
}