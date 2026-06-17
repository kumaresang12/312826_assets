import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadSummary();
  }, []);
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }
  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
          <button className="btn btn-primary" onClick={loadSummary}>Retry</button>
        </div>
      </div>
    );
  }
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>
          🔄 Refresh
        </button>
      </div>
      <h2 className="section-title">Migrations Overview</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Migrations</div>
          <div className="stat-value">{summary.total_migrations}</div>
        </div>
        <div className="stat-card info">
          <div className="stat-label">Active Migrations</div>
          <div className="stat-value">{summary.active_migrations}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Completed Migrations</div>
          <div className="stat-value">{summary.completed_migrations}</div>
        </div>
      </div>
      <h2 className="section-title">Test Executions</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Tests</div>
          <div className="stat-value">{summary.total_tests}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Tests Passed</div>
          <div className="stat-value">{summary.tests_passed}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Tests Failed</div>
          <div className="stat-value">{summary.tests_failed}</div>
        </div>
      </div>
      <h2 className="section-title">Data Validations</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Validations</div>
          <div className="stat-value">{summary.total_validations}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Validations Passed</div>
          <div className="stat-value">{summary.validations_passed}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Validations Failed</div>
          <div className="stat-value">{summary.validations_failed}</div>
        </div>
      </div>
    </div>
  );
}