import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_claims_by_status, get_recent_claims } from '../api-client';
import type { DashboardStatsResponse, StatusBreakdownItem, ClaimResponse } from '../types';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [statusBreakdown, setStatusBreakdown] = useState<StatusBreakdownItem[]>([]);
  const [recentClaims, setRecentClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, statusRes, recentRes] = await Promise.all([
        get_dashboard_stats(),
        get_claims_by_status(),
        get_recent_claims(5)
      ]);
      setStats(statsRes);
      setStatusBreakdown(statusRes.items);
      setRecentClaims(recentRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="error-message">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of billing and claims performance</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-icon blue">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{stats?.total_claims.toLocaleString()}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-icon yellow">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div className="stat-label">Pending Claims</div>
          <div className="stat-value">{stats?.pending_claims.toLocaleString()}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=denied')}>
          <div className="stat-icon red">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <div className="stat-label">Denied Claims</div>
          <div className="stat-value">{stats?.denied_claims.toLocaleString()}</div>
          <div className="stat-change negative">{stats?.denial_rate.toFixed(1)}% denial rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div className="stat-label">Total Billed</div>
          <div className="stat-value">{formatCurrency(stats?.total_billed || 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon cyan">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div className="stat-label">Total Collected</div>
          <div className="stat-value">{formatCurrency(stats?.total_collected || 0)}</div>
          <div className="stat-change positive">{stats?.collection_rate.toFixed(1)}% collection rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </div>
          <div className="stat-label">Avg Days to Payment</div>
          <div className="stat-value">{stats?.average_days_to_payment.toFixed(0)} days</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Claims by Status</h3>
          </div>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Count</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {statusBreakdown.map(item => (
                  <tr key={item.status} onClick={() => navigate(`/claims?status=${item.status}`)}>
                    <td><span className={`pill ${item.status}`}>{item.status}</span></td>
                    <td>{item.count}</td>
                    <td className="currency">{formatCurrency(item.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Claims</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/claims')}>View All</button>
          </div>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Claim #</th>
                  <th>Patient</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentClaims.map(claim => (
                  <tr key={claim.id} onClick={() => navigate(`/claims/${claim.id}`)}>
                    <td>{claim.claim_number}</td>
                    <td>{claim.patient_name}</td>
                    <td className="currency">{formatCurrency(claim.billed_amount)}</td>
                    <td><span className={`pill ${claim.status}`}>{claim.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;