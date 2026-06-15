import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';
import type { AgentType } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [agentType, setAgentType] = useState<AgentType>('auto');
  const [sending, setSending] = useState(false);
  const handleSendMessage = async () => {
    if (!message.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ initial_message: message });
      navigate(`/chat/${chat.id}`);
    } catch {
      setSending(false);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  const quickActions = [
    { text: 'Identify the next best move for your client and account', highlight: ['next best', 'move'] },
    { text: 'Surface white-space and growth opportunities', highlight: ['white-space', 'growth opportunities'] },
    { text: 'Identify next-wave reinvention opportunities in client processes', highlight: ['next-wave', 'reinvention opportunities'] }
  ];
  const renderCardText = (text: string, highlights: string[]) => {
    let result = text;
    highlights.forEach(h => {
      result = result.replace(h, `<strong>${h}</strong>`);
    });
    return <span dangerouslySetInnerHTML={{ __html: result }} />;
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, left: 832 - 230, top: 792 - 72, background: 'rgba(239,227,203,0.15)', filter: 'blur(300px)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, left: 647 - 230, top: -356, background: 'rgba(239,236,229,0.54)', filter: 'blur(300px)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, left: -214 - 230, top: 676 - 72, background: 'rgba(255,213,129,0.10)', filter: 'blur(300px)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, left: -333 - 230, top: 429 - 72, background: 'rgba(239,227,203,0.55)', filter: 'blur(300px)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, left: -351 - 230, top: 19 - 72, background: 'rgba(123,185,190,0.20)', filter: 'blur(300px)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 183, height: 183, left: 216 - 230, top: 496 - 72, background: 'rgba(239,236,229,0.54)', filter: 'blur(300px)' }} />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero" style={{ position: 'relative' }}>
          <div className="dashboard-title-row">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-link">
            <span className="dashboard-prompt-link-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-link-arrow" />
          </div>
        </div>
        <div className="dashboard-cards">
          {quickActions.map((action, i) => (
            <div key={i} className="dashboard-card" onClick={() => setMessage(action.text)} style={{ cursor: 'pointer' }}>
              <div className="dashboard-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">{renderCardText(action.text, action.highlight)}</p>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-chat-input">
          <input
            type="text"
            value={message}
            onChange={e => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything"
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14,
              fontWeight: 400,
              letterSpacing: -0.28,
              color: message ? '#1D163D' : 'rgba(29,22,61,0.5)',
              width: '100%',
              marginBottom: 'auto'
            }}
          />
          <div className="dashboard-chat-bottom">
            <div className="dashboard-chat-selectors">
              <button className="dashboard-chat-selector">
                <span className="dashboard-chat-selector-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-selector-chevron" />
              </button>
              <button className="dashboard-chat-selector">
                <span className="dashboard-chat-selector-text">{agentType === 'auto' ? 'Auto' : agentType}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-selector-chevron" />
              </button>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="dashboard-chat-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
              </button>
              <button className="dashboard-chat-submit" onClick={handleSendMessage} disabled={sending}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}