import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat } from '../api-client';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [agentDropdown, setAgentDropdown] = useState(false);
  const [modeDropdown, setModeDropdown] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('Agent');
  const [selectedMode, setSelectedMode] = useState('Auto');
  const [creating, setCreating] = useState(false);
  const handleStartChat = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const chat = await create_chat({ title: chatInput || 'New Chat' });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  };
  const handleCardClick = (prompt: string) => {
    setChatInput(prompt);
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6"></div>
        <div className="dashboard-bg-vector dashboard-bg-vector-1"></div>
        <div className="dashboard-bg-vector dashboard-bg-vector-2"></div>
        <div className="dashboard-bg-vector dashboard-bg-vector-3"></div>
        <div className="dashboard-bg-vector dashboard-bg-vector-4"></div>
      </div>
      <div className="dashboard-bubbles">
        <div className="dashboard-bubble dashboard-bubble-1"></div>
        <div className="dashboard-bubble dashboard-bubble-2"></div>
        <div className="dashboard-bubble dashboard-bubble-3"></div>
        <div className="dashboard-bubble dashboard-bubble-4"></div>
        <div className="dashboard-bubble dashboard-bubble-ring-1"></div>
        <div className="dashboard-bubble dashboard-bubble-ring-2"></div>
        <div className="dashboard-bubble dashboard-bubble-dot"></div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <span className="dashboard-hero-reinvent">Reinvent </span>
            <span className="dashboard-hero-subtitle">What's Next.</span>
            <div className="dashboard-prompt-link">
              <span className="dashboard-prompt-link-text">Prompt Library</span>
              <div className="dashboard-prompt-link-arrow"></div>
            </div>
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card" onClick={() => handleCardClick('Identify the next best move for your client and account')}>
            <div className="dashboard-card-icon">
              <svg viewBox="0 0 26 26">
                <path d="M13 2L15.5 9.5L23 12L15.5 14.5L13 22L10.5 14.5L3 12L10.5 9.5L13 2Z" />
                <path d="M20 3L21 6L24 7L21 8L20 11L19 8L16 7L19 6L20 3Z" />
                <path d="M6 18L7 20L9 21L7 22L6 24L5 22L3 21L5 20L6 18Z" />
              </svg>
            </div>
            <div className="dashboard-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </div>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Surface white-space and growth opportunities')}>
            <div className="dashboard-card-icon">
              <svg viewBox="0 0 26 26">
                <path d="M13 2L15.5 9.5L23 12L15.5 14.5L13 22L10.5 14.5L3 12L10.5 9.5L13 2Z" />
                <path d="M20 3L21 6L24 7L21 8L20 11L19 8L16 7L19 6L20 3Z" />
                <path d="M6 18L7 20L9 21L7 22L6 24L5 22L3 21L5 20L6 18Z" />
              </svg>
            </div>
            <div className="dashboard-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </div>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Identify next-wave reinvention opportunities in client processes')}>
            <div className="dashboard-card-icon">
              <svg viewBox="0 0 26 26">
                <path d="M13 2L15.5 9.5L23 12L15.5 14.5L13 22L10.5 14.5L3 12L10.5 9.5L13 2Z" />
                <path d="M20 3L21 6L24 7L21 8L20 11L19 8L16 7L19 6L20 3Z" />
                <path d="M6 18L7 20L9 21L7 22L6 24L5 22L3 21L5 20L6 18Z" />
              </svg>
            </div>
            <div className="dashboard-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </div>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active"></div>
          <div className="dashboard-dot"></div>
          <div className="dashboard-dot"></div>
        </div>
        <div className="dashboard-chat-input">
          <input
            type="text"
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            placeholder="Ask anything"
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontFamily: 'var(--font-family)',
              fontSize: '14px',
              fontWeight: 400,
              letterSpacing: '-0.28px',
              color: 'var(--color-accent)',
            }}
            onKeyDown={e => { if (e.key === 'Enter') handleStartChat(); }}
          />
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown" onClick={() => setAgentDropdown(!agentDropdown)}>
                <span className="dashboard-chat-dropdown-text">{selectedAgent}</span>
                <div className="dashboard-chat-dropdown-icon">
                  <svg viewBox="0 0 18 18"><path d="M5 7L9 11L13 7" /></svg>
                </div>
              </div>
              {agentDropdown && (
                <div style={{ position: 'absolute', bottom: 40, left: 0, background: '#fff', border: '1px solid var(--color-border)', borderRadius: 8, padding: 8, zIndex: 10 }}>
                  {['Agent', 'Assistant', 'Expert'].map(a => (
                    <div key={a} style={{ padding: '6px 12px', cursor: 'pointer' }} onClick={() => { setSelectedAgent(a); setAgentDropdown(false); }}>{a}</div>
                  ))}
                </div>
              )}
              <div className="dashboard-chat-dropdown" onClick={() => setModeDropdown(!modeDropdown)}>
                <span className="dashboard-chat-dropdown-text">{selectedMode}</span>
                <div className="dashboard-chat-dropdown-icon">
                  <svg viewBox="0 0 18 18"><path d="M5 7L9 11L13 7" /></svg>
                </div>
              </div>
              {modeDropdown && (
                <div style={{ position: 'absolute', bottom: 40, left: 92, background: '#fff', border: '1px solid var(--color-border)', borderRadius: 8, padding: 8, zIndex: 10 }}>
                  {['Auto', 'Manual', 'Guided'].map(m => (
                    <div key={m} style={{ padding: '6px 12px', cursor: 'pointer' }} onClick={() => { setSelectedMode(m); setModeDropdown(false); }}>{m}</div>
                  ))}
                </div>
              )}
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action" title="Add">
                <svg viewBox="0 0 12 12"><path d="M6 1V11M1 6H11" /></svg>
              </button>
              <button className="dashboard-chat-action" title="Voice">
                <svg viewBox="0 0 12 17"><path d="M6 1V10M6 10C4.34 10 3 8.66 3 7V4C3 2.34 4.34 1 6 1C7.66 1 9 2.34 9 4V7C9 8.66 7.66 10 6 10ZM6 10V13M3 13H9M1 7C1 9.76 3.24 12 6 12C8.76 12 11 9.76 11 7" /></svg>
              </button>
              <button className="dashboard-chat-action" onClick={handleStartChat} disabled={creating} title="Send">
                <svg viewBox="0 0 13 13"><path d="M6.5 11V2M6.5 2L2 6.5M6.5 2L11 6.5" /></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}