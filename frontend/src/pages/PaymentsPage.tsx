import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_accounts, create_payment } from '../api-client'
import type { Account, CreatePaymentRequest } from '../types'

function PaymentsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<CreatePaymentRequest>({
    from_account_id: '',
    to_account: '',
    amount: 0
  });
  const navigate = useNavigate();

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const response = await get_accounts({ status: 'active' });
        setAccounts(response.accounts);
        if (response.accounts.length > 0) {
          setForm(prev => ({ ...prev, from_account_id: response.accounts[0].id }));
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadAccounts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payment = await create_payment(form);
      navigate(`/payments/${payment.id}/confirm`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedAccount = accounts.find(acc => acc.id === form.from_account_id);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Payment</h1>
        <p className="page-subtitle">Send money to another account</p>
      </div>

      <div className="card">
        <div className="card-body">
          {error && (
            <div style={{ background: 'var(--error)', color: 'white', padding: '12px', borderRadius: 'var(--radius)', marginBottom: '24px' }}>
              {error}
            </div>
          )}

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
              <span>Loading accounts...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">From Account <span className="required">*</span></label>
                  <select 
                    className="form-input" 
                    value={form.from_account_id} 
                    onChange={(e) => setForm(prev => ({ ...prev, from_account_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Account</option>
                    {accounts.map(account => (
                      <option key={account.id} value={account.id}>
                        {account.account_number} ({account.account_type}) - ${ account.available_balance?.toFixed(2) || account.balance.toFixed(2)}
                      </option>
                    ))}
                  </select>
                  {selectedAccount && (
                    <small style={{ color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                      Available Balance: ${(selectedAccount.available_balance || selectedAccount.balance).toFixed(2)}
                    </small>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">To Account <span className="required">*</span></label>
                  <input 
                    className="form-input" 
                    value={form.to_account} 
                    onChange={(e) => setForm(prev => ({ ...prev, to_account: e.target.value }))}
                    placeholder="Enter recipient account number"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Amount <span className="required">*</span></label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0.01" 
                    max={selectedAccount ? (selectedAccount.available_balance || selectedAccount.balance) : undefined}
                    className="form-input" 
                    value={form.amount || ''} 
                    onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input 
                    className="form-input" 
                    value={form.description || ''} 
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Payment description (optional)"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-success" 
                  disabled={submitting || !form.from_account_id || !form.to_account || !form.amount}
                >
                  {submitting ? 'Processing...' : 'Submit Payment'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default PaymentsPage;