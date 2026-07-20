import { useState, useEffect } from 'react';
import { get_agents, get_agent_workload } from '../api-client';
import type { AgentResponse, WorkloadResponse } from '../types';

interface AgentWithWorkload extends AgentResponse {
  workloadDetails?: WorkloadResponse;
}

export default function WorkloadPage() {
  const [agents, setAgents] = useState<AgentWithWorkload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const agentsResponse = await get_agents({ status: 'active' });
      
      const agentsWithWorkload = await Promise.all(
        agentsResponse.data.map(async (agent) => {
          try {
            const workload = await get_agent_workload(agent.id);
            return { ...agent, workloadDetails: workload };
          } catch (err) {
            console.error(`Failed to load workload for agent ${agent.id}:`, err);
            return agent;
          }
        })
      );
      
      setAgents(agentsWithWorkload);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getWorkloadClass = (percentage: number) => {
    if (percentage <= 70) return 'workload-low';
    if (percentage <= 90) return 'workload-medium';
    return 'workload-high';
  };

  if (loading) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Agent Workload</h1>
        </div>
        <div className="page-content">
          <div className="loading">Loading workload data...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Agent Workload</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>
      
      <div className="page-content">
        {error && <div className="error">{error}</div>}
        
        <div className="grid grid-3">
          {agents.map(agent => (
            <div key={agent.id} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{agent.name}</h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {agent.team} • {agent.status.replace('_', ' ')}
                  </p>
                </div>
                <span className={`badge badge-${agent.status}`}>
                  {agent.status.replace('_', ' ')}
                </span>
              </div>
              
              <div className="card-content">
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span>Workload</span>
                    <span>{agent.workload_percentage.toFixed(1)}%</span>
                  </div>
                  <div className="workload-bar">
                    <div 
                      className={`workload-fill ${getWorkloadClass(agent.workload_percentage)}`}
                      style={{ width: `${agent.workload_percentage}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-2" style={{ gap: '1rem', fontSize: '0.875rem' }}>
                  <div>
                    <strong>Current Tickets:</strong><br />
                    {agent.current_ticket_count} / {agent.max_concurrent_tickets}
                  </div>
                  
                  {agent.workloadDetails && (
                    <div>
                      <strong>Avg Resolution:</strong><br />
                      {agent.workloadDetails.avg_resolution_time_hours 
                        ? `${agent.workloadDetails.avg_resolution_time_hours.toFixed(1)}h`
                        : 'N/A'
                      }
                    </div>
                  )}
                </div>

                {agent.workloadDetails?.tickets_by_status && (
                  <div style={{ marginTop: '1rem' }}>
                    <strong style={{ fontSize: '0.875rem' }}>Tickets by Status:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                      {Object.entries(agent.workloadDetails.tickets_by_status).map(([status, count]) => (
                        count ? (
                          <span key={status} className={`badge badge-${status}`}>
                            {status.replace('_', ' ')}: {count}
                          </span>
                        ) : null
                      ))}
                    </div>
                  </div>
                )}

                {agent.specialties.length > 0 && (
                  <div style={{ marginTop: '1rem' }}>
                    <strong style={{ fontSize: '0.875rem' }}>Specialties:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginTop: '0.5rem' }}>
                      {agent.specialties.map(specialty => (
                        <span key={specialty} className="badge badge-secondary">
                          {specialty.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {agents.length === 0 && !loading && (
          <div className="empty-state">
            <h3>No active agents found</h3>
          </div>
        )}
      </div>
    </>
  );
}