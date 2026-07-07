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
  const [assigning, setAssigning] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const [ticketData, agentsData] = await Promise.all([
        get_ticket(id),
        get_agents({ status: 'available' })
      ]);
      setTicket(ticketData);
      setAgents(agentsData.agents);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !selectedAgentId) return;

    try {
      setAssigning(true);
      await assign_ticket(id, selectedAgentId);
      navigate('/tickets');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!ticket) return <div className="error">Ticket not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assign Ticket</h1>
        <p className="page-description">Assign ticket #{ticket.ticket_number} to an agent</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Ticket Details</h2>
        </div>
        <div className="card-content">
          <p><strong>Title:</strong> {ticket.title}</p>
          <p><strong>Requester:</strong> {ticket.requester_name}</p>
          <p><strong>Category:</strong> {ticket.primary_category}</p>
          <p><strong>Priority:</strong> {ticket.priority}</p>
          <p><strong>Status:</strong> {ticket.status}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Available Agents</h2>
        </div>
        <form onSubmit={handleAssign}>
          <div className="card-content">
            <div className="form-group">
              <label className="form-label">Select Agent</label>
              <select
                className="form-select"
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                required
              >
                <option value="">Choose an agent...</option>
                {agents.map(agent => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name} - {agent.team_name} (Workload: {agent.current_workload})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/tickets')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={assigning || !selectedAgentId}
            >
              {assigning ? 'Assigning...' : 'Assign Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}