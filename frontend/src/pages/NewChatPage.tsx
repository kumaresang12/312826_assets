import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_agents, create_chat } from '../api-client';
import type { AgentResponse, ChatCreateRequest } from '../types';

export default function NewChatPage() {
  const navigate = useNavigate();
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');

  useEffect(() => {
    const loadAgents = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await get_agents({ status: 'Published' });
        setAgents(response.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadAgents();
  }, []);

  const handleAgentSelect = (agentId: string) => {
    setSelectedAgentId(agentId === '' ? null : agentId);
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    setIsCreating(true);
    setError(null);
    try {
      const request: ChatCreateRequest = {
        agent_id: selectedAgentId,
        initial_message: messageInput.trim(),
      };
      const chat = await create_chat(request);
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
      setIsCreating(false);
    }
  };

  const handleNewChat = () => {
    setMessageInput('');
    setSelectedAgentId(null);
  };

  const handleCreateProject = () => {
    navigate('/projects');
  };

  const handleNotificationsClick = () => {
    navigate('/notifications');
  };

  const handleSearchClick = () => {
    // Search functionality placeholder
  };

  const handleThemeToggle = () => {
    // Theme toggle placeholder
  };

  return (
    <Layout
      onNewChat={handleNewChat}
      onCreateProject={handleCreateProject}
      onNotificationsClick={handleNotificationsClick}
      onSearchClick={handleSearchClick}
      onThemeToggle={handleThemeToggle}
    >
      <div className="new-chat-layout">
        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        <div className="new-chat-content">
          <div className="new-chat-header">
            <h1 className="new-chat-title">Start a New Chat</h1>
            <p className="new-chat-subtitle">Select an agent and send your first message</p>
          </div>

          <div className="agent-selector">
            <label htmlFor="agent-select" className="agent-selector-label">
              Select Agent
            </label>
            {isLoading ? (
              <div
                className="skeleton-container"
                style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
              >
                <div
                  className="skeleton-row"
                  style={{
                    height: '44px',
                    borderRadius: '8px',
                    background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'skeleton-pulse 1.5s infinite',
                  }}
                />
              </div>
            ) : (
              <select
                id="agent-select"
                className="agent-selector-dropdown"
                value={selectedAgentId || ''}
                onChange={(e) => handleAgentSelect(e.target.value)}
              >
                <option value="">Auto (No specific agent)</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name} - {agent.category || 'Custom'}
                  </option>
                ))}
              </select>
            )}
            {!isLoading && agents.length === 0 && (
              <p className="agent-selector-empty">No published agents available</p>
            )}
          </div>

          <form className="chat-input-wrapper" onSubmit={handleCreateChat}>
            <div className="chat-box">
              <div className="chat-box-top">
                <input
                  type="text"
                  className="chat-box-input"
                  placeholder="Type your message to start the conversation..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  disabled={isCreating}
                />
              </div>
              <div className="chat-box-bottom">
                <div className="chat-box-left">
                  <div className="chat-box-tag">
                    <span className="chat-box-tag-text">
                      {selectedAgentId
                        ? agents.find((a) => a.id === selectedAgentId)?.name || 'Agent'
                        : 'Auto'}
                    </span>
                  </div>
                </div>
                <div className="chat-box-right">
                  <button
                    type="submit"
                    className="chat-submit-btn"
                    disabled={isCreating || !messageInput.trim()}
                  >
                    {isCreating ? 'Creating...' : 'Send'}
                  </button>
                </div>
              </div>
            </div>
          </form>

          {selectedAgentId && (
            <div className="selected-agent-info">
              {(() => {
                const agent = agents.find((a) => a.id === selectedAgentId);
                if (!agent) return null;
                return (
                  <>
                    <h3 className="selected-agent-name">{agent.name}</h3>
                    {agent.description && (
                      <p className="selected-agent-description">{agent.description}</p>
                    )}
                    <div className="selected-agent-meta">
                      <span className="selected-agent-model">{agent.model}</span>
                      {agent.category && (
                        <span className="selected-agent-category">{agent.category}</span>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>

        <style>{`
          .new-chat-layout {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100%;
            padding: var(--space-6);
          }
          .new-chat-content {
            width: 100%;
            max-width: 600px;
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
          }
          .new-chat-header {
            text-align: center;
          }
          .new-chat-title {
            font-family: var(--font-inter);
            font-size: 2rem;
            font-weight: 300;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .new-chat-subtitle {
            font-size: 1rem;
            color: var(--color-primary);
          }
          .agent-selector {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .agent-selector-label {
            font-size: 0.875rem;
            font-weight: 500;
            color: var(--color-accent);
          }
          .agent-selector-dropdown {
            width: 100%;
            padding: var(--space-3) var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            font-size: 0.875rem;
            color: var(--color-accent);
            background: var(--color-secondary);
            cursor: pointer;
            outline: none;
          }
          .agent-selector-dropdown:focus {
            border-color: var(--color-warning);
          }
          .agent-selector-empty {
            font-size: 0.875rem;
            color: var(--color-primary);
            font-style: italic;
          }
          .chat-input-wrapper {
            width: 100%;
          }
          .chat-submit-btn {
            padding: var(--space-2) var(--space-4);
            background: linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end));
            border: none;
            border-radius: 8px;
            color: var(--color-secondary);
            font-size: 0.875rem;
            font-weight: 500;
            cursor: pointer;
            transition: opacity 0.15s;
          }
          .chat-submit-btn:hover:not(:disabled) {
            opacity: 0.9;
          }
          .chat-submit-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .selected-agent-info {
            padding: var(--space-4);
            background: var(--color-light);
            border-radius: 12px;
          }
          .selected-agent-name {
            font-size: 1rem;
            font-weight: 500;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .selected-agent-description {
            font-size: 0.875rem;
            color: var(--color-primary);
            margin-bottom: var(--space-3);
            line-height: 1.5;
          }
          .selected-agent-meta {
            display: flex;
            gap: var(--space-2);
          }
          .selected-agent-model,
          .selected-agent-category {
            padding: var(--space-1) var(--space-2);
            background: var(--color-secondary);
            border-radius: 4px;
            font-size: 0.75rem;
            color: var(--color-primary);
          }
        `}</style>
      </div>
    </Layout>
  );
}