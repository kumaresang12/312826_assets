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

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await get_transaction(id);
      setTransaction(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-IN');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const badgeClass = status === 'COMPLETED' ? 'badge-success' : 
                      status === 'PENDING' ? 'badge-warning' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  const getTransactionTypeBadge = (type: string) => {
    const badgeClass = type === 'CREDIT' ? 'badge-success' : 'badge-error';
    return <span className={`badge ${badgeClass}`}>{type}</span>;
  };

  if (loading) {
    return <div className="loading">Loading transaction details...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!transaction) {
    return <div className="error">Transaction not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transaction Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/transactions')}>
          Back
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Transaction Information</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Transaction ID</div>
              <div className="font-medium">{transaction.id}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Account ID</div>
              <div className="font-medium">{transaction.account_id}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Description</div>
              <div className="font-medium">{transaction.description}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Reference Number</div>
              <div className="font-medium">{transaction.reference_number || '-'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Category</div>
              <div className="font-medium">{transaction.category}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Amount & Status</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Transaction Type</div>
              <div>{getTransactionTypeBadge(transaction.transaction_type)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Amount</div>
              <div className="font-medium text-2xl">
                {transaction.transaction_type === 'DEBIT' ? '-' : '+'}
                {formatCurrency(transaction.amount)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Status</div>
              <div>{getStatusBadge(transaction.status)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Balance After</div>
              <div className="font-medium">
                {transaction.balance_after ? formatCurrency(transaction.balance_after) : '-'}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Transaction Date</div>
              <div className="font-medium">{formatDate(transaction.created_at)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}