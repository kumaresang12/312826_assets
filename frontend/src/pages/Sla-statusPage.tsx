import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_sla_status } from '../api-client';
import type { SlaStatusResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function SlaStatusPage() {
  const navigate = useNavigate();
  const [slaStatus, setSlaStatus] = useState<SlaStatusResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSlaStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_sla_status();
      setSlaStatus(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSlaStatus();
  }, []);

  const columns: Column<SlaStatusResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'customer_name', header: 'Customer', render: (value) => value || 'N/A' },
    { 
      key: 'priority', 
      header: 'Priority', 
      render: (value) => <span className={`badge badge-priority-${String(value).toLowerCase()}`}>{String(value)}</span>
    },
    { 
      key: 'time_remaining_minutes', 
      header: 'Time Remaining',
      render: (value) => {
        const minutes = Number(value);
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
      }
    },
    { 
      key: 'is_breach_risk', 
      header: 'Risk Level',
      render: (value, row) => {
        const isRisk = Boolean(value);
        const minutes = Number(row.time_remaining_minutes);
        const riskLevel = minutes < 60 ? 'HIGH' : isRisk ? 'MEDIUM' : 'LOW';
        const color = riskLevel === 'HIGH' ? '#ef4444' : riskLevel === 'MEDIUM' ? '#f59e0b' : '#10b981';
        return <span style={{ color, fontWeight: 'bold' }}>{riskLevel}</span>;
      }
    }
  ];

  const handleRowClick = (sla: SlaStatusResponse) => {
    navigate(`/tickets/${sla.ticket_id}`);
  };

  if (loading) return <div className="loading">Loading SLA status...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">SLA Status</h1>
        <p className="page-subtitle">Monitor tickets at risk of SLA breach</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <button 
          className="btn btn-secondary"
          onClick={loadSlaStatus}
        >
          🔄 Refresh
        </button>
      </div>

      {slaStatus.length === 0 ? (
        <div className="empty-state">
          <p>No tickets at risk of SLA breach</p>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Tickets at Risk ({slaStatus.length})</h2>
          </div>
          <div className="card-content">
            <DataTable 
              data={slaStatus} 
              columns={columns}
              onRowClick={handleRowClick}
            />
          </div>
        </div>
      )}
    </div>
  );
}