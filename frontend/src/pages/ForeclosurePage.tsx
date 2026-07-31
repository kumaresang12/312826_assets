import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_foreclosure_quote } from '../api-client';
import type { ForeclosureQuote } from '../types';
function formatCurrency(amount: number): string { return '₹' + amount.toLocaleString('en-IN'); }
function formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('en-IN'); }
export default function ForeclosurePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [quote, setQuote] = useState<ForeclosureQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { const res = await get_foreclosure_quote(id); setQuote(res); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card"><div className="error-text">{error}</div></div>;
  if (!quote) return <div className="card"><div className="empty-state">Quote not available</div></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/loans/${id}`)}>← Back</button>
          <h1 className="page-title">Foreclosure Quote</h1>
        </div>
      </div>
      <div className="card">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: '0.5rem' }}>Total Amount Payable</p>
          <p style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--primary)' }}>{formatCurrency(quote.total_payable)}</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>Valid until {formatDate(quote.valid_until)}</p>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Outstanding Principal</span><span className="detail-value">{formatCurrency(quote.outstanding_principal)}</span></div>
          <div className="detail-item"><span className="detail-label">Accrued Interest</span><span className="detail-value">{formatCurrency(quote.accrued_interest)}</span></div>
          <div className="detail-item"><span className="detail-label">Foreclosure Charges</span><span className="detail-value">{formatCurrency(quote.foreclosure_charges)}</span></div>
        </div>
        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
          <strong>Note:</strong> This quote is valid until {formatDate(quote.valid_until)}. Please contact customer support to proceed with foreclosure.
        </div>
      </div>
    </div>
  );
}