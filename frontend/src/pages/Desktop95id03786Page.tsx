import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

export default function Desktop95id03786Page() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [agentType, setAgentType] = useState('Agent');
  const [autoMode, setAutoMode] = useState('Auto');

  const handleSubmit = async () => {
    if (!inputValue.trim()) return;
    try {
      const chat = await create_chat({ title: inputValue.slice(0, 50) || 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCardClick = (prompt: string) => {
    setInputValue(prompt);
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
      <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
      <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
      <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
      <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
      <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      <div className="dashboard-header">
        <div className="dashboard-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="dashboard-logo-icon" />
          <span className="dashboard-logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="dashboard-header-actions">
          <button className="dashboard-header-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="dashboard-header-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="dashboard-header-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </div>
      <div className="dashboard-orb">
        <div className="dashboard-orb-outer" />
        <div className="dashboard-orb-teal" />
        <div className="dashboard-orb-inner-2" />
        <div className="dashboard-orb-inner-1" />
        <div className="dashboard-orb-border" />
      </div>
      <div className="dashboard-bubbles">
        <div className="dashboard-bubble-1" />
        <div className="dashboard-bubble-2" />
        <div className="dashboard-bubble-3" />
        <div className="dashboard-bubble-4" />
        <div className="dashboard-bubble-ring-1" />
        <div className="dashboard-bubble-ring-2" />
        <div className="dashboard-bubble-dot" />
      </div>
      <div className="dashboard-small-dot" />
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title-row">
            <span className="dashboard-hero-title">Reinvent </span>
            <span className="dashboard-hero-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-library" onClick={() => navigate('/marketplace')}>
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-library-arrow" />
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card" onClick={() => handleCardClick('Identify the next best move for your client and account')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <span className="dashboard-card-text">Identify the <strong>next best move</strong> for your client and account​</span>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Surface white-space and growth opportunities')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <span className="dashboard-card-text">Surface <strong>white-space and growth opportunities</strong> </span>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Identify next-wave reinvention opportunities in client processes')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <span className="dashboard-card-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes </span>
          </div>
        </div>
        <div className="dashboard-indicators">
          <div className="dashboard-indicator active" />
          <div className="dashboard-indicator" />
          <div className="dashboard-indicator" />
        </div>
        <div className="dashboard-input-container">
          <input
            type="text"
            className="dashboard-input-placeholder"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%' }}
          />
          <div className="dashboard-input-row">
            <div className="dashboard-input-selects">
              <div className="dashboard-select">
                <span className="dashboard-select-text">{agentType}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" className="dashboard-select-icon" />
              </div>
              <div className="dashboard-select">
                <span className="dashboard-select-text">{autoMode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" className="dashboard-select-icon" />
              </div>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-input-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="add" />
              </button>
              <button className="dashboard-input-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" />
              </button>
              <button className="dashboard-input-send" onClick={handleSubmit}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <span className="dashboard-footer">© 2026 Accenture. All rights reserved.</span>
    </div>
  );
}