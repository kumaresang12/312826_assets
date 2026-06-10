import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat } from '../api-client';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [agentType, setAgentType] = useState<'Agent' | 'Auto'>('Agent');
  const [autoType, setAutoType] = useState<'Auto' | 'Reinvent'>('Auto');
  const handleSubmit = async () => {
    if (!inputValue.trim()) return;
    try {
      const chat = await create_chat({ title: inputValue.slice(0, 50) || 'New Chat' });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  const handleCardClick = (prompt: string) => {
    setInputValue(prompt);
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-decorative">
        <div className="dashboard-bubble-main" />
        <div className="dashboard-bubble-inner" />
        <div className="dashboard-bubble-highlight" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-title-row">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">What's Next.</span>
            <div className="dashboard-prompt-link" onClick={() => {}}>
              <span className="dashboard-prompt-link-text">Prompt Library</span>
              <img src={`${import.meta.env.BASE_URL}icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 14 }} />
            </div>
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card" onClick={() => handleCardClick('Identify the next best move for your client and account')}>
            <div className="dashboard-card-border" />
            <img src={`${import.meta.env.BASE_URL}icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </p>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Surface white-space and growth opportunities')}>
            <div className="dashboard-card-border" />
            <img src={`${import.meta.env.BASE_URL}icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </p>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Identify next-wave reinvention opportunities in client processes')}>
            <div className="dashboard-card-border" />
            <img src={`${import.meta.env.BASE_URL}icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </p>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-top">
            <input
              type="text"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: 14, color: 'var(--color-accent)' }}
            />
          </div>
          <div className="dashboard-chat-bottom">
            <div className="dashboard-chat-selects">
              <div className="dashboard-chat-select" onClick={() => setAgentType(agentType === 'Agent' ? 'Auto' : 'Agent')}>
                <span className="dashboard-chat-select-text">{agentType}</span>
                <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="chevron" />
              </div>
              <div className="dashboard-chat-select" onClick={() => setAutoType(autoType === 'Auto' ? 'Reinvent' : 'Auto')}>
                <span className="dashboard-chat-select-text">{autoType}</span>
                <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="chevron" />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action" onClick={() => {}}>
                <img src={`${import.meta.env.BASE_URL}icons/plus.svg`} alt="plus" />
              </button>
              <button className="dashboard-chat-action" onClick={() => {}}>
                <img src={`${import.meta.env.BASE_URL}icons/microphone-01.svg`} alt="mic" />
              </button>
              <button className="dashboard-chat-action" onClick={handleSubmit}>
                <img src={`${import.meta.env.BASE_URL}icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}