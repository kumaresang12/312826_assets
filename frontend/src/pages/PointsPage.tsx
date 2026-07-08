import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_loyalty_points } from '../api-client';
import type { 
  LoyaltyPointsResponse, 
  LoyaltyTransactionResponse,
  LoyaltyPointsParams,
  LoyaltyTier,
  TransactionType
} from '../types';

export default function PointsPage() {
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyPointsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoyaltyPointsParams>({});

  const loadLoyaltyData = async (params: LoyaltyPointsParams = {}) => {
    try {
      setLoading(true);
      const response = await get_loyalty_points(params);
      setLoyaltyData(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoyaltyData(filters);
  }, [filters]);

  const getTierClass = (tier: LoyaltyTier) => {
    const tierMap = {
      bronze: 'status-inactive',
      silver: 'status-pending',
      gold: 'status-confirmed',
      platinum: 'status-delivered'
    };
    return tierMap[tier] || 'status-inactive';
  };

  const getTransactionTypeClass = (type: TransactionType) => {
    const typeMap = {
      earned: 'status-delivered',
      redeemed: 'status-confirmed',
      expired: 'status-cancelled'
    };
    return typeMap[type] || 'status-pending';
  };

  const columns: Column<LoyaltyTransactionResponse>[] = [
    { 
      key: 'transaction_type', 
      header: 'Type',
      render: (value) => (
        <span className={`status-pill ${getTransactionTypeClass(value as TransactionType)}`}>
          {value as string}
        </span>
      )
    },
    { 
      key: 'points', 
      header: 'Points',
      render: (value, row) => {
        const points = Number(value);
        const type = row.transaction_type;
        return (
          <span style={{ color: type === 'earned' ? 'var(--success)' : type === 'redeemed' ? 'var(--info)' : 'var(--error)' }}>
            {type === 'earned' ? '+' : '-'}{points}
          </span>
        );
      }
    },
    { key: 'description', header: 'Description' },
    { key: 'order_id', header: 'Order ID' },
    { 
      key: 'created_at', 
      header: 'Date',
      render: (value) => new Date(value as string).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loyalty Points</h1>
        <p className="page-subtitle">Customer loyalty program management</p>
      </div>

      <div className="filters">
        <div className="filters-header">
          <h3>Customer Search</h3>
        </div>
        <div className="filters-body">
          <div className="form-group">
            <label className="form-label">Customer Email</label>
            <input
              type="email"
              className="form-input"
              value={filters.customer_email || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, customer_email: e.target.value || undefined }))}
              placeholder="Enter customer email to view loyalty data"
            />
          </div>
        </div>
      </div>

      {loyaltyData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div className="card">
            <div className="card-body" style={{ textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--primary)', fontSize: '2rem' }}>
                {loyaltyData.balance}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>Total Points</p>
            </div>
          </div>
          <div className="card">
            <div className="card-body" style={{ textAlign: 'center' }}>
              <span className={`status-pill ${getTierClass(loyaltyData.tier)}`} style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
                {loyaltyData.tier}
              </span>
              <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)' }}>Current Tier</p>
            </div>
          </div>
          <div className="card">
            <div className="card-body" style={{ textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent)', fontSize: '2rem' }}>
                {loyaltyData.transactions.total}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>Total Transactions</p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Transaction History</h2>
        </div>
        <div className="card-body">
          {loading && <div className="loading">Loading loyalty data...</div>}
          {error && <div className="error">{error}</div>}
          {!loading && !error && loyaltyData && (
            <DataTable data={loyaltyData.transactions.items} columns={columns} />
          )}
          {!loading && !error && !loyaltyData && (
            <div className="empty-state">
              <h3>No Customer Selected</h3>
              <p>Enter a customer email to view their loyalty points and transaction history.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}