import { useState, useEffect } from 'react';
import { get_queues } from '../api-client';
import type { QueueResponse } from '../types';

export default function QueuesPage() {
  const [queues, setQueues] = useState<QueueResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQueues = async () => {
    try {
      setLoading(true);
      const response = await get_queues();
      setQueues(response.queues);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueues();
  }, []);

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'escalation': return 'var(--error)';
      case 'tier': return 'var(--primary)';
      case 'segment': return 'var(--success)';
      case 'category': return 'var(--warning)';
      case 'account': return 'var(--secondary)';
      default: return 'var(--text-secondary)';
    }
  };

  const formatWaitTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  if (loading) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Ticket Queues</h1>
        </div>
        <div className="page-content">
          <div className="loading">Loading queue data...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Ticket Queues</h1>
        <button className="btn btn-secondary" onClick={loadQueues}>
          Refresh
        </button>
      </div>
      
      <div className="page-content">
        {error && <div className="error">{error}</div>}
        
        <div className="grid grid-4">
          {queues.map((queue, index) => (
            <div key={index} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{queue.name}</h3>
                  <p style={{ 
                    fontSize: '0.875rem', 
                    color: getTypeColor(queue.type),
                    fontWeight: '500',
                    textTransform: 'capitalize'
                  }}>
                    {queue.type.replace('_', ' ')}
                  </p>
                </div>
              </div>
              
              <div className="card-content">
                <div className="grid grid-2" style={{ gap: '1rem' }}>
                  <div className="stat-card" style={{ padding: '1rem', textAlign: 'center' }}>
                    <div className="stat-value" style={{ fontSize: '1.5rem' }}>
                      {queue.count}
                    </div>
                    <div className="stat-label">
                      Total Tickets
                    </div>
                  </div>
                  
                  <div className="stat-card" style={{ padding: '1rem', textAlign: 'center' }}>
                    <div className="stat-value" style={{ 
                      fontSize: '1.5rem',
                      color: queue.overdue_count > 0 ? 'var(--error)' : 'var(--success)'
                    }}>
                      {queue.overdue_count}
                    </div>
                    <div className="stat-label">
                      Overdue
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    Avg Wait Time
                  </div>
                  <div style={{ fontSize: '1.125rem', fontWeight: '600', marginTop: '0.25rem' }}>
                    {formatWaitTime(queue.avg_wait_time_minutes)}
                  </div>
                </div>

                {queue.overdue_count > 0 && (
                  <div style={{ 
                    marginTop: '1rem', 
                    padding: '0.5rem',
                    background: '#fee2e2',
                    color: 'var(--error)',
                    borderRadius: 'var(--radius)',
                    textAlign: 'center',
                    fontSize: '0.875rem',
                    fontWeight: '500'
                  }}>
                    ⚠ {queue.overdue_count} overdue ticket{queue.overdue_count !== 1 ? 's' : ''}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {queues.length === 0 && !loading && (
          <div className="empty-state">
            <h3>No queues found</h3>
            <p>No ticket queues are currently available.</p>
          </div>
        )}

        <div style={{ marginTop: '2rem' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Queue Summary</h2>
            </div>
            <div className="card-content">
              <div className="grid grid-4">
                <div className="stat-card">
                  <div className="stat-value">
                    {queues.reduce((sum, q) => sum + q.count, 0)}
                  </div>
                  <div className="stat-label">Total Tickets</div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-value" style={{ color: 'var(--error)' }}>
                    {queues.reduce((sum, q) => sum + q.overdue_count, 0)}
                  </div>
                  <div className="stat-label">Total Overdue</div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-value">
                    {queues.length}
                  </div>
                  <div className="stat-label">Active Queues</div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-value">
                    {queues.length > 0 
                      ? formatWaitTime(Math.round(queues.reduce((sum, q) => sum + q.avg_wait_time_minutes, 0) / queues.length))
                      : '0m'
                    }
                  </div>
                  <div className="stat-label">Avg Wait Time</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}