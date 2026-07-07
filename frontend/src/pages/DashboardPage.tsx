import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse, ShipmentResponse } from '../types';
import { PERIOD_OPTIONS } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30d');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, [period]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const dashboardData = await get_dashboard_stats(period);
      setStats(dashboardData);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'IN_TRANSIT': return 'status-in-transit';
      case 'DELIVERED': return 'status-delivered';
      case 'CANCELLED': return 'status-cancelled';
      default: return '';
    }
  };

  const recentShipmentsColumns: Column<ShipmentResponse>[] = [
    { key: 'shipment_number', header: 'Number' },
    { key: 'origin_address', header: 'Origin' },
    { key: 'destination_address', header: 'Destination' },
    { key: 'carrier_name', header: 'Carrier' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'pickup_date', header: 'Pickup Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary" onClick={() => navigate(`/shipments/${row.id}`)}>
          View
        </button>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (!stats) {
    return <div className="empty-state">No dashboard data available</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div className="form-group">
            <label className="form-label">Period</label>
            <select 
              className="form-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {PERIOD_OPTIONS.map(option => (
                <option key={option} value={option}>
                  {option === '7d' ? 'Last 7 days' : option === '30d' ? 'Last 30 days' : 'Last 90 days'}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-secondary" onClick={() => loadStats()}>
            Refresh
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/shipments')}>
          <div className="stat-value">{stats.total_shipments}</div>
          <div className="stat-label">Total Shipments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/shipments?status=IN_TRANSIT')}>
          <div className="stat-value">{stats.active_shipments}</div>
          <div className="stat-label">Active Shipments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/shipments?status=DELIVERED')}>
          <div className="stat-value">{stats.delivered_shipments}</div>
          <div className="stat-label">Delivered Shipments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/carriers')}>
          <div className="stat-value">{stats.total_carriers}</div>
          <div className="stat-label">Total Carriers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.on_time_percentage.toFixed(1)}%</div>
          <div className="stat-label">On-Time Delivery</div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2>Recent Shipments</h2>
          <button className="btn btn-secondary" onClick={() => navigate('/shipments')}>
            View All
          </button>
        </div>
        {stats.recent_shipments.length === 0 ? (
          <div className="empty-state">No recent shipments</div>
        ) : (
          <DataTable data={stats.recent_shipments} columns={recentShipmentsColumns} />
        )}
      </div>

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Error') ? 'toast-error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}