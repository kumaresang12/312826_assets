import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, get_agents, assign_ticket } from '../api-client';
import type { TicketResponse, AgentResponse } from '../types';

export default function AssignPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const [ticketData, agentsData] = await Promise.all([
          get_ticket(id),
          get_agents({ status: ['AVAILABLE'] })
        ]);
        setTicket(ticketData);
        setAgents(agentsData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const handleAssign = async (agentId: string) => {
    if (!ticket) return;
    
    try {
      setAssigning(agentId);
      await assign_ticket(ticket.id, { assigned_agent_id: agentId });
      navigate('/tickets');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAssigning(null);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!ticket) return <div className="error">Ticket not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assign Ticket</h1>
        <p className="page-subtitle">#{ticket.ticket_number} - {ticket.subject}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Available Agents</h2>
        </div>
        <div className="card-content">
          {agents.length === 0 ? (
            <div className="empty-state">
              <p>No available agents found</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {agents.map(agent => (
                <div key={agent.id} className="card" style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3>{agent.name}</h3>
                      <p>Tier: {agent.tier} | Active Tickets: {agent.active_tickets}</p>
                      <p>Specialties: {agent.specialties.join(', ')}</p>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleAssign(agent.id)}
                      disabled={assigning === agent.id}
                    >
                      {assigning === agent.id ? 'Assigning...' : 'Assign'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/tickets')}>
          ← Back to Tickets
        </button>
      </div>
    </div>
  );
}