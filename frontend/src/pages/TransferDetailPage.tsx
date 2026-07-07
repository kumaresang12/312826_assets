import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_transfer, update_transfer } from '../api-client';
import type { TransferResponse } from '../types';

export default function TransferDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [transfer, setTransfer] = useState<TransferResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await get_transfer(id);
      setTransfer(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const formatDate = (dateStr: string | null) => {
    return dateStr ? new Date(dateStr).toLocaleString('en-IN') : '-';
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR'
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const badgeClass = status === 'COMPLETED' ? 'badge-success' : 
                      status === 'PENDING' ? 'badge-warning' : 
                      status === 'FAILED' ? 'badge-error' : 'badge-gray';
    return <span className={`badge ${badgeClass}`}>{status}</span>;
  };

  const handleCancelTransfer = async () => {
    if (!transfer || transfer.status !== 'PENDING') return;

    const confirmed = window.confirm('Are you sure you want to cancel this transfer?');
    if (!confirmed) return;

    try {
      setCancelling(true);
      const updated = await update_transfer(transfer.id, { status: 'CANCELLED' });
      setTransfer(updated);
      setToast('Transfer cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) {
    return <div className="loading">Loading transfer details...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!transfer) {
    return <div className="error">Transfer not found</div>;
  }

  const canCancel = transfer.status === 'PENDING';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transfer Details</h1>
        <div className="flex gap-2">
          {canCancel && (
            <button 
              className="btn btn-danger" 
              onClick={handleCancelTransfer}
              disabled={cancelling}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Transfer'}
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate('/transfers')}>
            Back
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Transfer Information</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Transfer ID</div>
              <div className="font-medium">{transfer.id}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Transfer Number</div>
              <div className="font-medium">{transfer.transfer_number}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">From Account</div>
              <div className="font-medium">{transfer.from_account_id}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">To Account</div>
              <div className="font-medium">{transfer.to_account_id}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Description</div>
              <div className="font-medium">{transfer.description || '-'}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Amount & Status</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Amount</div>
              <div className="font-medium text-2xl">
                {formatCurrency(transfer.amount, transfer.currency)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Currency</div>
              <div className="font-medium">{transfer.currency}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Fee Amount</div>
              <div className="font-medium">
                {transfer.fee_amount ? formatCurrency(transfer.fee_amount, transfer.currency) : '-'}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Status</div>
              <div>{getStatusBadge(transfer.status)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="card-header">
          <h2 className="card-title">Timeline</h2>
        </div>
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 border border-gray-200 rounded">
            <div>
              <div className="font-medium">Transfer Created</div>
              <div className="text-sm text-gray-500">Transfer was initiated</div>
            </div>
            <div className="text-sm text-gray-500">
              {formatDate(transfer.created_at)}
            </div>
          </div>

          {transfer.processed_at && (
            <div className="flex justify-between items-center p-3 border border-gray-200 rounded">
              <div>
                <div className="font-medium">Transfer Processed</div>
                <div className="text-sm text-gray-500">
                  Transfer was {transfer.status === 'COMPLETED' ? 'completed' : transfer.status.toLowerCase()}
                </div>
              </div>
              <div className="text-sm text-gray-500">
                {formatDate(transfer.processed_at)}
              </div>
            </div>
          )}

          <div className="flex justify-between items-center p-3 border border-gray-200 rounded">
            <div>
              <div className="font-medium">Last Updated</div>
              <div className="text-sm text-gray-500">Most recent status change</div>
            </div>
            <div className="text-sm text-gray-500">
              {formatDate(transfer.updated_at)}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}