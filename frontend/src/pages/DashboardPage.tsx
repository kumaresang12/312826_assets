import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';
import type { AgentType } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [agentType, setAgentType] = useState<AgentType>('auto');
  const [sending, setSending] = useState(false);
  const handleSubmit = async () => {
    if (!inputValue.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ title: inputValue.slice(0, 50) });
      navigate(`/chat/${chat.id}`);
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="dashboard-hero">
        <div className="dashboard-hero-content">
          <div className="dashboard-title-row">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">WHAT'S NEXT.</span>
            <div className="dashboard-prompt-library" onClick={() => {}}>
              <span className="dashboard-prompt-library-text">Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-library-arrow" />
            </div>
          </div>
          <div className="dashboard-cards">
            <div className="dashboard-card">
              <div className="dashboard-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                <span>Identify the </span><strong>next best move</strong><span> for your client and account</span>
              </p>
            </div>
            <div className="dashboard-card">
              <div className="dashboard-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                <span>Surface </span><strong>white-space and growth opportunities</strong>
              </p>
            </div>
            <div className="dashboard-card">
              <div className="dashboard-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                <span>Identify </span><strong>next-wave reinvention opportunities</strong><span> in client processes</span>
              </p>
            </div>
          </div>
          <div className="dashboard-carousel-dots">
            <div className="dashboard-carousel-dot active" />
            <div className="dashboard-carousel-dot" />
            <div className="dashboard-carousel-dot" />
          </div>
          <div className="dashboard-chat-input">
            <input
              type="text"
              placeholder="Ask anything"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
              style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: '14px', color: 'var(--color-accent)' }}
            />
            <div className="dashboard-chat-controls">
              <div className="dashboard-chat-selectors">
                <div className="dashboard-chat-selector">
                  <span className="dashboard-chat-selector-text">Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-selector-chevron" />
                </div>
                <div className="dashboard-chat-selector">
                  <span className="dashboard-chat-selector-text">Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-selector-chevron" />
                </div>
              </div>
              <div className="dashboard-chat-actions">
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" />
                </button>
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
                </button>
                <button className="dashboard-chat-action-btn" onClick={handleSubmit} disabled={sending}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}