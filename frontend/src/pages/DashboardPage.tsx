import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_accounts, get_transactions } from '../api-client';
import type { AccountResponse, TransactionResponse } from '../types';

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [accountsRes, transactionsRes] = await Promise.all([
        get_accounts({ page_size: 10 }),
        get_transactions({ page_size: 5 })
      ]);
      setAccounts(accountsRes.accounts);
      setRecentTransactions(transactionsRes.transactions);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR'
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < 24) {
      return `${Math.floor(diffHours)} hours ago`;
    }
    return date.toLocaleDateString('en-IN');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'badge-success';
      case 'INACTIVE': return 'badge-gray';
      case 'FROZEN': return 'badge-error';
      case 'COMPLETED': return 'badge-success';
      case 'PENDING': return 'badge-warning';
      case 'FAILED': return 'badge-error';
      default: return 'badge-gray';
    }
  };

  const getTransactionTypeBadge = (type: string) => {
    return type === 'CREDIT' ? 'badge-success' : 'badge-error';
  };

  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const activeAccounts = accounts.filter(acc => acc.status === 'ACTIVE').length;

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-4 mb-4">
        <div className="stat-card">
          <div className="stat-title">Total Balance</div>
          <div className="stat-value currency">₹{totalBalance.toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Active Accounts</div>
          <div className="stat-value">{activeAccounts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Total Accounts</div>
          <div className="stat-value">{accounts.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Recent Transactions</div>
          <div className="stat-value">{recentTransactions.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <div className="card-header">
            <div className="flex justify-between items-center">
              <h2 className="card-title">Accounts Summary</h2>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/accounts')}>
                View All Accounts
              </button>
            </div>
          </div>
          {accounts.length === 0 ? (
            <div className="empty">
              <div className="empty-title">No accounts found</div>
            </div>
          ) : (
            <div className="space-y-3">
              {accounts.slice(0, 5).map(account => (
                <div
                  key={account.id}
                  className="flex justify-between items-center p-3 border border-gray-200 rounded cursor-pointer hover:bg-gray-50"
                  onClick={() => navigate(`/accounts/${account.id}`)}
                >
                  <div>
                    <div className="font-medium">{account.nickname || account.account_number}</div>
                    <div className="text-sm text-gray-500">{account.account_type}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium currency">
                      {formatCurrency(account.balance, account.currency)}
                    </div>
                    <span className={`badge ${getStatusBadge(account.status)}`}>
                      {account.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex justify-between items-center">
              <h2 className="card-title">Recent Transactions</h2>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/transactions')}>
                View All Transactions
              </button>
            </div>
          </div>
          {recentTransactions.length === 0 ? (
            <div className="empty">
              <div className="empty-title">No recent transactions</div>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTransactions.map(transaction => (
                <div
                  key={transaction.id}
                  className="flex justify-between items-center p-3 border border-gray-200 rounded cursor-pointer hover:bg-gray-50"
                  onClick={() => navigate(`/transactions/${transaction.id}`)}
                >
                  <div>
                    <div className="font-medium">{transaction.description}</div>
                    <div className="text-sm text-gray-500">
                      {formatDate(transaction.created_at)} • {transaction.category}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">
                      {transaction.transaction_type === 'DEBIT' ? '-' : '+'}
                      ₹{transaction.amount.toLocaleString('en-IN')}
                    </div>
                    <span className={`badge ${getTransactionTypeBadge(transaction.transaction_type)}`}>
                      {transaction.transaction_type}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center gap-4 mt-6">
        <button className="btn btn-primary" onClick={() => navigate('/transfers')}>
          New Transfer
        </button>
      </div>
    </div>
  );
}